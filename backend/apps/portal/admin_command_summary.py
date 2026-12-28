# File Location: shivanyams/backend/apps/portal/admin_command_summary.py
# References: existing Portal models and aggregate snapshots (read-only SDK/Auth).
# Cleanup Status: Not Reviewed; scoped summary aggregates and caches only.
"""Small private dashboard snapshot; full analytics and manual audits stay separate."""
from datetime import timedelta
from threading import Lock
from zoneinfo import ZoneInfo

from django.conf import settings
from django.core.cache import cache
from django.db.models import Count, Q
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework.response import Response

from .admin_content_audit import REPORT_ORIGIN, REPORT_SERVICE
from .models import AchievementState, NewsletterSubscription, Post, PostView, SeoMeasurement, StaffSubmission, WebsiteView
from .permissions import IsPortalAdmin
from .public_content import public_post_filter
from .seo_metrics import COMMAND_SEARCH_CACHE_KEY, cached_coverage, number, safe_origin
from .staff_dashboard import PrivateStaffView
from .statistics_scope import edited_posts, period_bounds
from .visitor_analytics import VisitorAnalytics
from .vps_health import read_snapshot

CACHE_KEY = "portal:admin-command-summary:v5"
AUDIENCE_CACHE_KEY = "portal:admin-command-audience:v1"
SEARCH_CACHE_KEY = COMMAND_SEARCH_CACHE_KEY
CACHE_SECONDS = 60
IST = ZoneInfo("Asia/Kolkata")
snapshot_lock = Lock()


def audience_snapshot(now, identities, current):
    saved = cache.get(AUDIENCE_CACHE_KEY)
    if saved is not None:
        return saved
    lower = now - timedelta(days=7)
    previous = identities.window_identity_keys(lower - timedelta(days=7), lower)
    account = AchievementState.objects.filter(scope="website", owner="").values_list(
        "measurements__registered_accounts", flat=True,
    ).first()
    if not isinstance(account, dict) or type(account.get("value")) is not int or account["value"] < 0:
        account = None
    saved = {
        "checked_at": now.isoformat(), "visitors": len(current), "previous_visitors": len(previous),
        "returning_percent": round(100 * len(current & previous) / len(current), 1) if current else None,
        "subscribers": NewsletterSubscription.objects.filter(is_active=True).count(),
        "registered_users": account["value"] if account else None,
        "registered_checked_at": account.get("measured_at") if account else None,
    }
    cache.set(AUDIENCE_CACHE_KEY, saved, 300)
    return saved


def search_snapshot():
    cached = cache.get(SEARCH_CACHE_KEY)
    if cached is not None:
        return cached["report"]
    origin = safe_origin()
    saved = SeoMeasurement.objects.filter(origin=origin, service="search-console").values(
        "latest__available", "latest__start", "latest__end", "latest__retrieved_at", "latest__metrics",
    ).first() if origin else None
    report = None
    if saved and saved["latest__available"] is True and isinstance(saved["latest__metrics"], dict):
        metrics = saved["latest__metrics"]
        report = {key: number(metrics.get(key)) for key in ("clicks", "impressions", "ctr", "position")}
        if report["ctr"] is not None and report["ctr"] > 1:
            report["ctr"] = None
        report.update(start=saved["latest__start"], end=saved["latest__end"], checked_at=saved["latest__retrieved_at"])
    # Saved finalized report only. Never call Google from this endpoint.
    cache.set(SEARCH_CACHE_KEY, {"report": report}, 21600 if report is not None else 60)
    return report


def command_summary(now):
    # Same canonical identity resolution as Statistics V2; never count IPs,
    # raw events, post events, or excluded traffic as website visitors.
    identities = VisitorAnalytics(upper=now)
    periods = {}
    week_keys = set()
    for period in ("today", "yesterday", "7", "30"):
        lower, upper = period_bounds(period, now)
        events = WebsiteView.objects.filter(viewed_at__gte=lower, viewed_at__lt=upper)
        keys = identities.event_identity_keys(events)
        periods[period] = {"views": events.count(), "visitors": len(keys)}
        if period == "7":
            week_keys = keys
    today = now.astimezone(IST).date()
    first_day = today - timedelta(days=6)
    midnight, _ = period_bounds("today", now)
    yesterday_start = midnight - timedelta(days=1)
    yesterday_same = WebsiteView.objects.filter(
        viewed_at__gte=yesterday_start, viewed_at__lt=now - timedelta(days=1),
    )
    yesterday_same_time = {"views": yesterday_same.count(), "visitors": identities.event_identity_count(yesterday_same)}
    daily_counts = dict(WebsiteView.objects.filter(
        viewed_at__gte=midnight - timedelta(days=6), viewed_at__lt=now,
    ).order_by().annotate(day=TruncDate("viewed_at", tzinfo=IST)).values("day").annotate(
        views=Count("pk"),
    ).values_list("day", "views"))
    daily = [{"day": day.isoformat(), "views": daily_counts.get(day, 0)}
             for day in (first_day + timedelta(days=i) for i in range(7))]
    inventory = Post.objects.aggregate(
        total=Count("pk"), published=Count("pk", filter=public_post_filter()),
        drafts=Count("pk", filter=Q(status__in=(Post.Status.DRAFT, Post.Status.CHANGES_REQUESTED))),
        pending=Count("pk", filter=Q(status=Post.Status.PENDING_REVIEW)),
    )
    staff = StaffSubmission.objects.exclude(events__action="discard")
    staff_counts = staff.aggregate(
        drafts=Count("pk", filter=Q(status__in=("draft", "changes_requested"), target_post_id__isnull=True)),
        pending=Count("pk", filter=Q(status="pending_review")),
    )
    inventory["drafts"] += staff_counts["drafts"]
    inventory["pending"] += staff_counts["pending"]
    proposed = staff.filter(status__in=("draft", "changes_requested", "pending_review", "approved"),
                            target_post_id__isnull=False).values("target_post_id")
    inventory["edited"] = Post.objects.filter(public_post_filter()).filter(
        Q(pk__in=edited_posts().values("pk")) | Q(pk__in=proposed),
    ).count()
    # Fetch only the saved compact audit metadata, never execute a new audit.
    saved = SeoMeasurement.objects.filter(origin=REPORT_ORIGIN, service=REPORT_SERVICE).values(
        "latest__checked_at", "latest__audit_version", "latest__compared_published_posts", "latest__priorities",
    ).first()
    audit = None
    if saved and isinstance(saved["latest__priorities"], dict):
        audit = {"checked_at": saved["latest__checked_at"], "version": saved["latest__audit_version"],
                 "compared": saved["latest__compared_published_posts"], "priorities": saved["latest__priorities"]}
    return {
        "checked_at": now.isoformat(), "timezone": "Asia/Kolkata", "inventory": inventory,
        "periods": periods, "daily": daily, "audit": audit,
        "yesterday_same_time": yesterday_same_time,
        "post_views_today": PostView.objects.filter(viewed_at__gte=midnight, viewed_at__lt=now).count(),
        "audience": audience_snapshot(now, identities, week_keys),
        "google_search": search_snapshot(),
        "google_coverage": cached_coverage(),
        "vps_health": read_snapshot(settings.PORTAL_VPS_HEALTH_FILE, now),
        "active_last_5_minutes": identities.event_identity_count(WebsiteView.objects.filter(
            viewed_at__gte=now - timedelta(minutes=5), viewed_at__lt=now,
        )),
    }


class AdminCommandSummary(PrivateStaffView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request):
        # Admin authorization is enforced before consulting the aggregate cache.
        # No account-specific or visitor-level data is stored or returned.
        snapshot = cache.get(CACHE_KEY)
        if snapshot is None:
            with snapshot_lock:
                snapshot = cache.get(CACHE_KEY)
                if snapshot is None:
                    snapshot = command_summary(timezone.now())
                    cache.set(CACHE_KEY, snapshot, CACHE_SECONDS)
        return Response(snapshot)
