"""Scoped staff statistics; count proposals separately from workflow events."""
from collections import Counter
from datetime import datetime, time, timedelta
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

from django.db.models import (
    Avg,
    Count,
    DurationField,
    ExpressionWrapper,
    F,
    Min,
    OuterRef,
    Q,
    Subquery,
)
from django.db.models.functions import TruncDate, TruncDay, TruncMonth
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .admin_identity import author_names, verified_author_name
from .advanced_statistics import geographic, measured_activity
from .analytics_privacy import public_routes, safe_dimensions
from .models import (
    Comment,
    PortalActivity,
    PortalStaff,
    Post,
    PostReaction,
    PostShare,
    PostView,
    SavedPost,
    StaffSubmission,
    StaffSubmissionEvent,
    WebsiteView,
)
from .staff_access import valid_identity, website_statistics_level
from .staff_dashboard import PrivateStaffView, current_staff
from .staff_management import PrivateAdminView, page_number, management_page_size
from .staff_submissions import STATUSES
from .visitor_analytics import VisitorAnalytics

REPORT_TZ = ZoneInfo("Asia/Kolkata")
PERIODS = ("today", "yesterday", "24h", "week", "month", "year", "all")
SOURCES = ("manual", "json", "zip")
EVENT_ACTIONS = ("created", "save", "submit", "approve", "request_changes", "reject", "publish", "discard", "withdraw")


def month_start(day, months_ago=0):
    month = day.year * 12 + day.month - 1 - months_ago
    return day.replace(year=month // 12, month=month % 12 + 1, day=1)


def period_bounds(period, now):
    if period not in PERIODS:
        raise ValidationError({"period": "Invalid reporting period."})
    day = now.astimezone(REPORT_TZ).date()
    if period == "24h":
        return now - timedelta(hours=24), now
    if period == "yesterday":
        midnight = datetime.combine(day, time.min, REPORT_TZ)
        return midnight - timedelta(days=1), midnight
    first = {
        "today": day,
        "week": day - timedelta(days=day.weekday()),
        "month": day.replace(day=1),
        "year": day.replace(month=1, day=1),
        "all": None,
    }[period]
    return datetime.combine(first, time.min, REPORT_TZ) if first else None, now


def date_filter(start, end, field="created_at"):
    condition = Q(**{field + "__lte": end})
    if start is not None:
        condition &= Q(**{field + "__gte": start})
    return condition


def review_cycles(events):
    # A pending-review decision immediately follows the submit event's revision.
    # Returning an already approved proposal is not a second completed review.
    submit = StaffSubmissionEvent.objects.filter(
        submission_id=OuterRef("submission_id"), revision=OuterRef("prior_revision"), action="submit",
    ).order_by("-pk").values("created_at")[:1]
    decisions = events.filter(action__in=("approve", "request_changes", "reject")).annotate(
        prior_revision=F("revision") - 1,
    ).annotate(submitted_at=Subquery(submit)).filter(
        submitted_at__isnull=False, created_at__gte=F("submitted_at"),
    )
    totals = decisions.aggregate(
        reviewed=Count("pk"),
        approved=Count("pk", filter=Q(action="approve")),
        returned=Count("pk", filter=Q(action="request_changes")),
        rejected=Count("pk", filter=Q(action="reject")),
        duration=Avg(ExpressionWrapper(F("created_at") - F("submitted_at"), output_field=DurationField())),
    )
    duration = totals.pop("duration")
    totals["average_hours"] = round(duration.total_seconds() / 3600, 2) if duration is not None else None
    totals["approval_rate"] = round(totals["approved"] * 100 / totals["reviewed"], 1) if totals["reviewed"] else None
    return totals


def timeline(submissions, events, period, start, end):
    day = end.astimezone(REPORT_TZ).date()
    monthly = period in ("year", "all")
    first = start.astimezone(REPORT_TZ).date() if start else month_start(day, 11)
    lower = datetime.combine(first, time.min, REPORT_TZ)
    trunc = TruncMonth if monthly else TruncDay
    created = submissions.filter(date_filter(lower, end)).order_by().annotate(
        bucket=trunc("created_at", tzinfo=REPORT_TZ),
    ).values("bucket").annotate(total=Count("pk"))
    movements = events.filter(date_filter(lower, end), action__in=("submit", "publish")).order_by().annotate(
        bucket=trunc("created_at", tzinfo=REPORT_TZ),
    ).values("bucket", "action").annotate(total=Count("pk"))
    rows = {}
    cursor = first
    while cursor <= day:
        key = cursor.isoformat()
        rows[key] = {"date": key, "created": 0, "submitted": 0, "published": 0}
        cursor = month_start(cursor, -1) if monthly else cursor + timedelta(days=1)
    for item in created:
        key = item["bucket"].date().isoformat()
        if key in rows:
            rows[key]["created"] = item["total"]
    for item in movements:
        key = item["bucket"].date().isoformat()
        if key in rows:
            rows[key]["submitted" if item["action"] == "submit" else "published"] = item["total"]
    return {"granularity": "month" if monthly else "day", "recent_only": period == "all", "rows": list(rows.values())}


def report(request, queryset, *, admin, identity=None):
    allowed = {"period", "page", "page_size"}
    if admin:
        allowed |= {"auth_user_id", "contributors_page", "contributors_page_size"}
    if set(request.query_params) - allowed:
        raise ValidationError({"filters": "Unsupported statistics filter."})
    period = request.query_params.get("period", "month")
    start, end = period_bounds(period, timezone.now())
    page = page_number(request.query_params.get("page", "1"))
    size = management_page_size(request)
    bounds = date_filter(start, end)
    # Preserve historical audit activity, but exclude discarded drafts from inventory and status totals.
    events = StaffSubmissionEvent.objects.filter(submission_id__in=queryset.values("pk"))
    queryset = queryset.exclude(events__action="discard")
    cohort = queryset.filter(bounds)
    period_events = events.filter(bounds)
    totals = cohort.aggregate(
        created=Count("pk"),
        new=Count("pk", filter=Q(target_post_id__isnull=True)),
        revisions=Count("pk", filter=Q(target_post_id__isnull=False)),
        manual=Count("pk", filter=Q(source="manual")),
        json=Count("pk", filter=Q(source="json")),
        zip=Count("pk", filter=Q(source="zip")),
        unknown=Count("pk", filter=~Q(source__in=SOURCES)),
    )
    current = dict(queryset.order_by().values("status").annotate(total=Count("pk")).values_list("status", "total"))
    cohort_states = dict(cohort.order_by().values("status").annotate(total=Count("pk")).values_list("status", "total"))
    movements = dict(period_events.order_by().values("action").annotate(total=Count("pk")).values_list("action", "total"))
    totals.update(period_events.aggregate(
        unique_submitted=Count("submission_id", distinct=True, filter=Q(action="submit")),
        published_new=Count("submission_id", distinct=True, filter=Q(action="publish", submission__target_post_id__isnull=True)),
        published_revisions=Count("submission_id", distinct=True, filter=Q(action="publish", submission__target_post_id__isnull=False)),
    ))
    categories = list(cohort.order_by("category_slug").values("category_slug").annotate(
        total=Count("pk"), new=Count("pk", filter=Q(target_post_id__isnull=True)),
        revisions=Count("pk", filter=Q(target_post_id__isnull=False)),
        published=Count("pk", filter=Q(status="published")),
    ))
    history = list(period_events.order_by("-created_at", "-pk").values(
        "id", "submission_id", "submission__title", "submission__category_slug",
        "submission__author_auth_id", "action", "revision", "created_at", "actor_auth_id",
    )[(page - 1) * size:page * size])
    if not admin:
        for event in history:
            event.pop("actor_auth_id")
            event.pop("submission__author_auth_id")
    result = {
        "period": period, "timezone": "Asia/Kolkata", "start": start, "end": end,
        "totals": totals, "current_status": {key: current.get(key, 0) for key in STATUSES},
        "cohort_status": {key: cohort_states.get(key, 0) for key in STATUSES},
        "movements": {key: movements.get(key, 0) for key in EVENT_ACTIONS},
        "review": review_cycles(period_events), "categories": categories,
        "timeline": timeline(queryset, events, period, start, end),
        "activity": {"page": page, "page_size": size, "total": period_events.count(), "rows": history},
    }
    if admin:
        result["identity"] = identity
        if identity is None:
            contributor_page = page_number(request.query_params.get("contributors_page", "1"))
            contributor_size = management_page_size(request, key="contributors_page_size")
            # Keep authors with historical submissions even if their registry row is gone.
            grouped = queryset.order_by("author_auth_id").values("author_auth_id").annotate(
                total=Count("pk"),
                created=Count("pk", filter=bounds),
                published=Count("pk", filter=bounds & Q(status="published")),
            )
            rows = list(grouped[(contributor_page - 1) * contributor_size:contributor_page * contributor_size])
            profiles = PortalStaff.objects.in_bulk([row["author_auth_id"] for row in rows])
            for row in rows:
                profile = profiles.get(row["author_auth_id"])
                row["configuration"] = ("configured_active" if profile.is_active else "inactive") if profile else "historical"
            result["contributors"] = {"page": contributor_page, "page_size": contributor_size, "total": grouped.count(), "rows": rows}
        # Resolve only the accounts appearing on these authorized report pages.
        # The existing resolver batches verified Auth snapshots and staff profiles.
        account_ids = {event[key] for event in history
                       for key in ("actor_auth_id", "submission__author_auth_id") if event[key]}
        account_ids.update(row["author_auth_id"] for row in result.get("contributors", {}).get("rows", []))
        if identity is not None:
            account_ids.add(identity)
        fallbacks = dict.fromkeys(account_ids, "Unknown Account")
        current_id = str(request.user.id)
        if current_id in fallbacks:
            fallbacks[current_id] = verified_author_name(request.user, "Unknown Account")
        names = author_names(fallbacks)
        for event in history:
            event["creator_name"] = names.get(event["submission__author_auth_id"], "Unknown Account")
            event["actor_name"] = names.get(event["actor_auth_id"], "Unknown Account")
        if identity is not None:
            result["display_name"] = names.get(identity, "Unknown Account")
        for row in result.get("contributors", {}).get("rows", []):
            row["display_name"] = names.get(row["author_auth_id"], "Unknown Account")
    return Response(result)


class AdminStaffStatistics(PrivateAdminView):
    def get(self, request):
        identity = request.query_params.get("auth_user_id")
        queryset = StaffSubmission.objects.all()
        if identity is not None:
            if not valid_identity(identity):
                raise ValidationError({"auth_user_id": "Invalid staff identity."})
            queryset = queryset.filter(author_auth_id=identity)
        return report(request, queryset, admin=True, identity=identity)


class StaffStatistics(PrivateStaffView):
    def get(self, request):
        access = current_staff(request)
        if access is None:
            raise PermissionDenied("Active staff access is required.")
        staff, _, categories = access
        queryset = StaffSubmission.objects.filter(author_auth_id=staff.auth_user_id, category_slug__in=categories)
        return report(request, queryset, admin=False)

class StaffWebsiteStatistics(PrivateStaffView):
    """Explicitly granted, site-wide aggregate statistics; never visitor records."""

    def get(self, request):
        access = current_staff(request)
        if access is None or not website_statistics_level(access[1]):
            raise PermissionDenied("Website statistics permission is required.")
        if set(request.query_params) - {"period"} or any(len(request.query_params.getlist(key)) != 1 for key in request.query_params):
            raise ValidationError({"filters": "Unsupported or repeated website statistics filter."})
        period = request.query_params.get("period", "month")
        start, end = period_bounds(period, timezone.now())
        views = public_routes(WebsiteView.objects.filter(date_filter(start, end, "viewed_at"), viewed_at__lt=end))
        identities = VisitorAnalytics(upper=end)
        selected_keys = identities.event_identity_keys(views)
        traffic = {"views": views.count(), "visitor_identities": len(selected_keys)}
        public = Post.objects.filter(status=Post.Status.PUBLISHED, is_active=True,
                                     published_at__isnull=False, category__is_active=True)
        categories = list(public.order_by("category__slug").values("category__slug").annotate(total=Count("pk")))
        # Build an explicit aggregate-only response; never reuse the admin payload.
        post_views = PostView.objects.filter(
            date_filter(start, end, "viewed_at"), post_id__in=public.values("pk"),
        )
        def grouped(query, field):
            return list(query.order_by().values(field).annotate(views=Count("pk")).order_by("-views", field))

        def safe_audience(field):
            safe, mapping = safe_dimensions(views, {field: field})
            return [{field: row[mapping[field]], "views": row["views"]}
                    for row in grouped(safe, mapping[field])]

        # Fixed source buckets, never disclose URLs, query parameters or domains.
        sources = Counter()
        for url, count in views.order_by().values("referrer_url").annotate(
            total=Count("pk"),
        ).values_list("referrer_url", "total").iterator(chunk_size=2000):
            try:
                host = (urlsplit(url).hostname or "").lower()
            except ValueError:
                host = ""
            source = ("No referrer" if not url else "Unknown" if not host else
                      "Internal" if host == "shivanyams.com" or host.endswith(".shivanyams.com") else "External")
            sources[source] += count

        # Reuse local GeoIP lookup. Suppress small location buckets rather than
        # expose narrow geographic groups. No IPs or lookup details leave this API.
        geo = geographic(views)
        def safe_locations(rows, field):
            counts = Counter()
            for row in rows:
                name = row[field] if row["views"] >= 5 else "Other / unknown"
                counts[name] += row["views"]
            return [{field: name, "views": count} for name, count in sorted(counts.items(), key=lambda pair: (-pair[1], pair[0]))]

        monthly = period in ("year", "all")
        bucket = TruncMonth("viewed_at", tzinfo=REPORT_TZ) if monthly else TruncDate("viewed_at", tzinfo=REPORT_TZ)
        series = list(views.order_by().annotate(bucket=bucket).values("bucket").annotate(views=Count("pk")).order_by("bucket"))
        level = website_statistics_level(access[1])
        standard = {}
        if level >= 2:
            previous = None
            if start is not None:
                previous_views = public_routes(WebsiteView.objects.filter(
                    viewed_at__gte=start - (end - start), viewed_at__lt=start,
                ))
                previous = {"views": previous_views.count(), "visitor_identities": identities.event_identity_count(previous_views)}
            engagement = {}
            category_engagement = {}
            for name, model, extra in (
                ("likes", PostReaction, {"reaction": "like"}),
                ("dislikes", PostReaction, {"reaction": "dislike"}),
                ("comments", Comment, {"status": "approved"}),
                ("shares", PostShare, {}),
                ("saves", SavedPost, {}),
            ):
                events = model.objects.filter(date_filter(start, end), post_id__in=public.values("pk"), **extra)
                engagement[name] = events.count()
                for row in events.order_by().values("post__category__slug").annotate(total=Count("pk")):
                    category_engagement.setdefault(row["post__category__slug"], {})[name] = row["total"]
            public_paths = {"/" + category + "/" + slug for category, slug in public.values_list("category__slug", "slug")}
            public_paths.update({"/", "/jobs", "/schemes", "/exams", "/admit-cards", "/results", "/guides", "/videos", "/tools"})
            pages = views.filter(path__in=public_paths).order_by().values("path").annotate(views=Count("pk")).filter(views__gte=5).order_by("-views", "path")[:50]
            providers = Counter()
            for url, count in views.order_by().values("referrer_url").annotate(total=Count("pk")).values_list("referrer_url", "total").iterator(chunk_size=2000):
                try:
                    host = (urlsplit(url).hostname or "").lower()
                except ValueError:
                    host = ""
                label = "No referrer" if not url else "Unknown" if not host else "Other external"
                for domain, provider in (("shivanyams.com", "Internal"), ("google.com", "Google"), ("google.co.in", "Google"), ("bing.com", "Bing"), ("facebook.com", "Facebook"), ("instagram.com", "Instagram"), ("youtube.com", "YouTube"), ("whatsapp.com", "WhatsApp"), ("t.co", "X"), ("telegram.org", "Telegram")):
                    if host == domain or host.endswith("." + domain):
                        label = provider
                        break
                providers[label] += count
            standard = {"previous": previous, "engagement": engagement, "category_engagement": category_engagement,
                        "popular_pages": list(pages), "detailed_sources": [{"source": name, "views": count} for name, count in providers.most_common()]}
        advanced = {}
        if level >= 3:
            recent = public_routes(WebsiteView.objects.filter(viewed_at__lt=end))
            windows = {str(days): identities.event_identity_count(recent.filter(viewed_at__gte=end-timedelta(days=days))) for days in (1, 7, 30)}
            activity = measured_activity(start, end, PortalActivity.objects.filter(path__in=public_paths))
            # Explicit allowlist: never expose activity paths, tool keys or identities.
            activity = {key: activity[key] for key in ("measured_page_visits", "measured_sessions", "foreground_seconds", "average_engagement_seconds", "average_observed_session_seconds", "ended_sample_sessions", "short_single_page_percent", "scroll_samples", "average_scroll_percent", "definition", "tool_runs", "guide_samples", "guide_completion_confirmations", "video_samples", "youtube_samples", "scheme_external_clicks")}
            today = end.astimezone(REPORT_TZ).replace(hour=0, minute=0, second=0, microsecond=0)
            cohort_start = today - timedelta(days=60)
            first_seen = {}
            for stored, raw, auth, stamp in recent.order_by().values(
                "browser_key", "visitor__visitor_id", "auth_user_id",
            ).annotate(first=Min("viewed_at")).values_list(
                "browser_key", "visitor__visitor_id", "auth_user_id", "first",
            ).iterator(chunk_size=2000):
                key, _ = identities.identity(identities.web_browser(stored, raw, auth), auth)
                if key:
                    first_seen[key] = min(first_seen.get(key, stamp), stamp)
            cohorts = {key: stamp.astimezone(REPORT_TZ).date() for key, stamp in first_seen.items()
                       if cohort_start <= stamp < today}
            offsets = (1, 7, 30)
            returned = {offset: set() for offset in offsets}
            for stored, raw, auth, day in recent.filter(viewed_at__gte=cohort_start, viewed_at__lt=today).annotate(day=TruncDate("viewed_at", tzinfo=REPORT_TZ)).order_by().values_list("browser_key", "visitor__visitor_id", "auth_user_id", "day").distinct().iterator(chunk_size=2000):
                key, _ = identities.identity(identities.web_browser(stored, raw, auth), auth)
                if key in cohorts:
                    offset = (day - cohorts[key]).days
                    if offset in returned:
                        returned[offset].add(key)
            retention = []
            for offset in offsets:
                eligible = sum(day + timedelta(days=offset) < today.date() for day in cohorts.values())
                retention.append({"day": offset, "eligible": eligible, "returned": len(returned[offset]), "percentage": round(100 * len(returned[offset]) / eligible, 2) if eligible else None})
            baseline_start = today - timedelta(days=8)
            daily = dict(recent.filter(viewed_at__gte=baseline_start, viewed_at__lt=today).annotate(day=TruncDate("viewed_at", tzinfo=REPORT_TZ)).order_by().values("day").annotate(total=Count("pk")).values_list("day", "total"))
            baseline = sorted(daily.get((baseline_start + timedelta(days=i)).date(), 0) for i in range(7))[3]
            yesterday = daily.get((today - timedelta(days=1)).date(), 0)
            alert = "Traffic spike" if baseline >= 10 and yesterday >= baseline * 3 else "Traffic drop" if baseline >= 10 and yesterday <= baseline * 0.25 else "No threshold alert"
            advanced = {"windows": windows, "activity": activity, "retention": retention,
                        "anonymous_visitors": sum(not key.startswith("user:") for key in selected_keys),
                        "quality": {"geolocated_views": geo["located_views"], "unknown_location_views": geo["unknown_views"], "recorded_views": traffic["views"]},
                        "anomaly": {"baseline": baseline, "yesterday": yesterday, "alert": alert},
                        "registered_users": None, "new_registrations": None, "newsletter_subscribers": None,
                        "registered_visitors": sum(key.startswith("user:") for key in selected_keys),
                        "recent_visitors": identities.event_identity_count(recent.filter(viewed_at__gte=end-timedelta(minutes=5)))}
        return Response({
            "period": period, "timezone": "Asia/Kolkata", "start": start, "end": end,
            **({"advanced": advanced} if level >= 3 else {}),
            **({"standard": standard} if level >= 2 else {}),
            "statistics_level": website_statistics_level(access[1]),
            **traffic, "published_posts": public.count(), "categories": categories,
            "timeline": {"granularity": "month" if monthly else "day", "rows": series},
            "category_views": grouped(post_views, "post__category__slug"),
            "most_viewed_posts": list(post_views.order_by().values(
                "post_id", "post__title_en", "post__category__slug",
            ).annotate(views=Count("pk")).order_by("-views", "post_id")[:50 if level >= 2 else 10]),
            "devices": safe_audience("device"),
            "browsers": safe_audience("browser"),
            "languages": safe_audience("language"),
            "operating_systems": safe_audience("operating_system"),
            "sources": [{"source": name, "views": count} for name, count in sorted(sources.items())],
            "geography": {"available": geo["available"],
                          "countries": safe_locations(geo["countries"], "country"),
                          "regions": safe_locations(geo["regions"], "region")},
        })
