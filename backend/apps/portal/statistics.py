# File Location: shivanyams/backend/apps/portal/statistics.py
# References: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2), read-only.
# Repository Commit: 8b993e69c9657264ad14a587643cff1848b454ca
# Cleanup Status: Cleanup Pending
# Cleanup Info: Period statistics, current-state counters and real event counts; UI/CSS: 0. Runtime pending.
from collections import Counter
from datetime import timedelta
from urllib.parse import urlsplit

from django.db.models import Count, Min, OuterRef, Q, Subquery
from django.db.models.functions import (
    ExtractHour,
    ExtractIsoWeekDay,
    TruncDate,
    TruncMonth,
    TruncWeek,
    TruncYear,
)
from django.utils import timezone

from .bot_verification import FEEDS, MAX_AGE
from .models import (
    BotRangeSnapshot,
    Comment,
    CommentReaction,
    CommentReport,
    ContactMessage,
    ExcludedTrafficEvent,
    NewsletterSubscription,
    NewsletterSubscriptionEvent,
    OutboundLinkClick,
    Post,
    PostQuestion,
    PostReaction,
    PostReport,
    PostShare,
    PostStatusHistory,
    PostVersion,
    PostView,
    SavedPost,
    WebsiteView,
)
from .traffic_statistics import traffic_scope, traffic_totals
from .visitor_analytics import VisitorAnalytics, browser_key

PERIODS = {"24h": 1, "7": 7, "30": 30, "180": 180, "365": 365, "all": None}


def visitor_cohorts(calendar, start, identities):
    """Classify identities by first recorded website event, not account creation."""
    first_seen = {}
    rows = calendar.order_by().values(
        "browser_key", "visitor__visitor_id", "auth_user_id",
    ).annotate(first=Min("viewed_at"))
    for row in rows.iterator(chunk_size=2000):
        auth = row["auth_user_id"]
        browser = identities.web_browser(row["browser_key"], row["visitor__visitor_id"], auth)
        key, _ = identities.identity(browser, auth)
        if key:
            first_seen[key] = min(first_seen.get(key, row["first"]), row["first"])
    selected = calendar.filter(viewed_at__gte=start) if start is not None else calendar
    keys = set()
    for stored, raw, auth in selected.order_by().values_list(
        "browser_key", "visitor__visitor_id", "auth_user_id",
    ).distinct().iterator(chunk_size=2000):
        key, _ = identities.identity(identities.web_browser(stored, raw, auth), auth)
        if key:
            keys.add(key)
    new = sum(start is None or first_seen[key] >= start for key in keys)
    registered = sum(key.startswith("user:") for key in keys)
    return {
        "unique_visitors": len(keys),
        "new_visitors": new,
        "returning_visitors": len(keys) - new,
        "registered_visitors": registered,
        "anonymous_visitors": len(keys) - registered,
        "definition": "First recorded public website view per resolved identity; all-time has no previous period.",
    }


def dashboard_breakdowns(start, now, identities):
    """Recorded public website events only; post events are a separate source."""
    web = WebsiteView.objects.filter(viewed_at__lt=now)
    if start is not None:
        web = web.filter(viewed_at__gte=start)
    tz = timezone.get_current_timezone()

    def grouped(query, field):
        return query.order_by().values(field).annotate(views=Count("pk")).order_by("-views", field)

    today = timezone.localtime(now, tz).replace(hour=0, minute=0, second=0, microsecond=0)
    yesterday = today - timedelta(days=1)
    # Calendar-day cards are independent of the selected dashboard period.
    calendar = WebsiteView.objects.filter(viewed_at__lt=now)
    daily = web.annotate(day=TruncDate("viewed_at", tzinfo=tz))
    hourly = web.annotate(hour=ExtractHour("viewed_at", tzinfo=tz))
    weekdays = web.annotate(weekday=ExtractIsoWeekDay("viewed_at", tzinfo=tz))
    post = PostView.objects.filter(viewed_at__lt=now)
    if start is not None:
        post = post.filter(viewed_at__gte=start)

    def series(truncation):
        return list(web.annotate(bucket=truncation("viewed_at", tzinfo=tz))
                    .order_by().values("bucket").annotate(views=Count("pk"))
                    .order_by("bucket"))

    current_views = web.count()
    previous_views = None
    if start is not None:
        previous_views = calendar.filter(
            viewed_at__gte=start - (now - start), viewed_at__lt=start,
        ).count()
    growth = (
        round((current_views - previous_views) * 100 / previous_views, 2)
        if previous_views else None
    )
    return {
        "timezone": str(tz),
        "source": "website",
        "today_views": calendar.filter(viewed_at__gte=today).count(),
        "yesterday_views": calendar.filter(viewed_at__gte=yesterday, viewed_at__lt=today).count(),
        "daily": list(daily.order_by().values("day").annotate(views=Count("pk")).order_by("day")),
        "weekly": series(TruncWeek),
        "monthly": series(TruncMonth),
        "yearly": series(TruncYear),
        "growth": {"current_views": current_views, "previous_views": previous_views,
                   "percentage": growth},
        "visitors": visitor_cohorts(calendar, start, identities),
        "most_viewed_pages": list(grouped(web, "path")[:10]),
        "most_viewed_posts": list(post.order_by().values(
            "post_id", "post__slug", "post__title_en", "post__category__slug",
        ).annotate(views=Count("pk")).order_by("-views", "post_id")[:10]),
        "category_views": list(grouped(post, "post__category__slug")),
        "hours": list(grouped(hourly, "hour")),
        "weekdays": list(grouped(weekdays, "weekday")),
        "devices": list(grouped(web, "device")),
        "browsers": list(grouped(web, "browser")),
        "languages": list(grouped(web, "language")),
        "active_last_5_minutes": identities.event_identity_count(
            calendar.filter(viewed_at__gte=now - timedelta(minutes=5))
        ),
        "active_definition": "Distinct resolved identities with a recorded website view in the last five minutes; not live presence.",
        "unavailable": {
            "total_registered_users": "Requires authoritative Auth account totals.",
            "new_registrations": "Requires authoritative Auth registration events.",
            "bounce_rate": "Requires session tracking.",
            "average_session_duration": "Requires session tracking.",
            "average_engagement_time": "Requires engagement tracking.",
        },
    }



def content_engagement(start, now):
    """Current content inventory and surviving interaction records in the period."""
    def scope(model, field="created_at"):
        query = model.objects.filter(**{f"{field}__lt": now})
        return query.filter(**{f"{field}__gte": start}) if start is not None else query

    def breakdown(query, *fields):
        return list(query.order_by().values(*fields).annotate(total=Count("pk"))
                    .order_by("-total", *fields))

    def top(query, post_field="post"):
        fields = (f"{post_field}_id", f"{post_field}__slug", f"{post_field}__title_en")
        return list(query.order_by().values(*fields).annotate(total=Count("pk"))
                    .order_by("-total", fields[0])[:10])

    posts = Post.objects.all()
    published = posts.filter(status=Post.Status.PUBLISHED, is_active=True)
    reactions = scope(PostReaction)
    comments = scope(Comment)
    questions = scope(PostQuestion).filter(status=PostQuestion.Status.ACTIVE)
    shares = scope(PostShare)
    saved = scope(SavedPost)
    subscribers = NewsletterSubscription.objects.all()
    return {
        "inventory": {
            "total_posts": posts.count(),
            "active_published_posts": published.count(),
            "posts_by_status": breakdown(posts, "status"),
            "posts_by_category": breakdown(posts, "category__slug"),
            "published_by_category": breakdown(published, "category__slug"),
            "created_in_period": scope(Post).count(),
            "published_in_period": scope(Post, "published_at").count(),
        },
        "interactions": {
            "post_reactions": breakdown(reactions, "reaction"),
            "comment_reactions": breakdown(scope(CommentReaction), "reaction"),
            "comment_status": breakdown(comments, "status"),
            "comments": comments.filter(parent__isnull=True).count(),
            "replies": comments.filter(parent__isnull=False).count(),
            "questions": questions.aggregate(
                total=Count("pk"),
                answered=Count("pk", filter=Q(answered_at__isnull=False)),
                unanswered=Count("pk", filter=Q(answered_at__isnull=True)),
            ),
            "shares": shares.count(),
            "share_channels": breakdown(shares, "channel"),
            "saved_posts": saved.count(),
            "post_reports": breakdown(scope(PostReport), "status"),
            "comment_reports": breakdown(scope(CommentReport), "status"),
        },
        "rankings": {
            "most_liked_posts": top(reactions.filter(reaction=PostReaction.ReactionType.LIKE)),
            "most_disliked_posts": top(reactions.filter(reaction=PostReaction.ReactionType.DISLIKE)),
            "most_commented_posts": top(comments.filter(status=Comment.Status.APPROVED, parent__isnull=True)),
            "most_shared_posts": top(shares),
            "most_saved_posts": top(saved),
            "most_questioned_posts": top(questions),
        },
        "newsletter": {
            "active_subscribers": subscribers.filter(is_active=True).count(),
            "inactive_subscribers": subscribers.filter(is_active=False).count(),
            "active_created_in_period": scope(NewsletterSubscription).filter(is_active=True).count(),
            "active_by_language": breakdown(subscribers.filter(is_active=True), "language"),
        },
        "definitions": {
            "inventory": "Current state except explicitly period-labelled fields.",
            "interactions": "Surviving records created in period; reactions and saves are mutable.",
            "audience": "Content interactions are not public traffic metrics; historical admin roles are not recorded.",
            "newsletter": "Current subscriber state, not historical subscribe or unsubscribe events.",
        },
    }



def non_public_statistics(start, now):
    """Report classified tracking events, not all HTTP crawler requests."""
    events = traffic_scope(ExcludedTrafficEvent.objects.all(), start, now)
    bots = events.filter(kind__in=("search_bot", "ai_bot", "other_bot"))
    admins = events.filter(kind="admin")
    tz = timezone.get_current_timezone()

    def breakdown(query, *fields):
        return list(query.order_by().values(*fields).annotate(views=Count("pk"))
                    .order_by("-views", *fields))

    def daily(query):
        return list(query.annotate(day=TruncDate("viewed_at", tzinfo=tz))
                    .order_by().values("day", "source", "kind")
                    .annotate(views=Count("pk")).order_by("day", "source", "kind"))

    snapshots = BotRangeSnapshot.objects.in_bulk(FEEDS.keys())
    feeds = []
    for agent in FEEDS:
        row = snapshots.get(agent)
        feeds.append({
            "agent": agent,
            "fetched_at": row.fetched_at if row else None,
            "network_count": len(row.prefixes) if row else 0,
            "status": ("missing" if row is None else
                       "stale" if now - row.fetched_at > MAX_AGE else "fresh"),
        })
    return {
        "excluded_by_source_and_kind": breakdown(events, "source", "kind"),
        "daily_excluded_traffic": daily(events),
        "bots": {
            "events_by_source_and_kind": breakdown(bots, "source", "kind"),
            "agents": breakdown(bots, "agent", "kind", "source"),
            "verification": breakdown(bots, "verification", "source"),
            "top_paths": breakdown(bots.filter(source="website").exclude(path=""), "path")[:10],
        },
        "admins": {
            "events_by_source": breakdown(admins, "source"),
            "unique_accounts_by_source": list(
                admins.exclude(identity_key="").order_by().values("source")
                .annotate(accounts=Count("identity_key", distinct=True)).order_by("source")
            ),
            "daily": daily(admins),
            "top_paths_by_source": {
                source: breakdown(admins.filter(source=source).exclude(path=""), "path")[:10]
                for source in ("website", "post", "custom_admin", "admin_panel")
            },
        },
        "unknown_by_source": breakdown(events.filter(kind="unknown"), "source"),
        "crawler_feeds": feeds,
        "definitions": {
            "events": "Website and post tracking events can describe the same page visit; do not sum as unique requests.",
            "bots": "Classification includes user-agent claims; only range_match indicates a matching official IP range.",
            "coverage": "Exclusions recorded since tracking rollout; requests without tracking calls are not counted.",
            "admins": "Local Django and external Auth accounts are separate namespaces.",
            "feeds": "Current snapshot status independent of selected period; not a live scheduler health check.",
        },
    }



def visitor_behaviour(start, now, identities):
    """Estimate browser sessions from recorded page views, not foreground activity."""
    web = traffic_scope(WebsiteView.objects.all(), start, now)
    states = {}
    entry = Counter()
    exit_pages = Counter()
    page_views = Counter()
    visitor_keys = set()
    sessions = single_page_sessions = duration_seconds = measured_sessions = 0
    missing_browser_views = 0
    timeout = timedelta(minutes=30)

    def finish(state):
        nonlocal sessions, single_page_sessions, duration_seconds, measured_sessions
        first, last, first_path, last_path, views = state
        sessions += 1
        entry[first_path] += 1
        exit_pages[last_path] += 1
        if views == 1:
            single_page_sessions += 1
        else:
            duration_seconds += (last - first).total_seconds()
            measured_sessions += 1

    rows = web.order_by("viewed_at", "pk").values_list(
        "browser_key", "visitor__visitor_id", "auth_user_id", "path", "viewed_at",
    )
    for stored, raw, auth, path, viewed_at in rows.iterator(chunk_size=2000):
        browser = identities.web_browser(stored, raw, auth)
        identity, _ = identities.identity(browser, auth)
        if identity:
            visitor_keys.add(identity)
        if not browser:
            missing_browser_views += 1
            continue
        # Keep devices separate, and do not merge two accounts sharing a browser.
        key = (browser, identity)
        page_views[path] += 1
        state = states.get(key)
        if state is None or viewed_at - state[1] >= timeout:
            if state is not None:
                finish(state)
            states[key] = (viewed_at, viewed_at, path, path, 1)
        else:
            states[key] = (state[0], viewed_at, state[2], path, state[4] + 1)
    for state in states.values():
        finish(state)

    def ratio(numerator, denominator):
        return round(numerator / denominator, 2) if denominator else None

    def ranked(counts, name):
        return [{"path": path, name: count} for path, count in
                sorted(counts.items(), key=lambda item: (-item[1], item[0]))[:10]]

    total_views = sum(page_views.values()) + missing_browser_views
    return {
        "views_per_visitor": ratio(total_views, len(visitor_keys)),
        "estimated_sessions": sessions,
        "estimated_single_view_sessions": single_page_sessions,
        "estimated_single_view_session_rate": ratio(single_page_sessions * 100, sessions),
        "estimated_mean_observed_span_seconds": ratio(duration_seconds, measured_sessions),
        "sessions_with_measurable_span": measured_sessions,
        "estimated_views_per_session": ratio(sum(page_views.values()), sessions),
        "entry_pages": ranked(entry, "entries"),
        "exit_pages": [
            {**row, "estimated_exit_rate": ratio(row["exits"] * 100, page_views[row["path"]])}
            for row in ranked(exit_pages, "exits")
        ],
        "missing_browser_views": missing_browser_views,
        "session_timeout_minutes": 30,
        "definitions": {
            "sessions": "Estimated browser and resolved identity groups, split after 30 minutes of inactivity; selected period boundaries truncate sessions.",
            "single_view_rate": "Share of estimated sessions with one recorded view; not an engagement-based bounce rate.",
            "observed_span": "Mean first-to-last view span among multi-view sessions only; excludes time after the final view.",
            "entry_exit": "First and last recorded page within estimated sessions, not confirmed arrivals or departures.",
            "coverage": "Public website events only; legacy views without browser identity excluded from sessions.",
        },
    }



def additional_reports(start, now):
    """Aggregate reports without exposing raw referrer URLs or personal records."""
    web = traffic_scope(WebsiteView.objects.all(), start, now)
    post = traffic_scope(PostView.objects.all(), start, now)

    def scope(model, field="created_at"):
        query = model.objects.filter(**{f"{field}__lt": now})
        return query.filter(**{f"{field}__gte": start}) if start is not None else query

    def breakdown(query, *fields):
        return list(query.order_by().values(*fields).annotate(total=Count("pk"))
                    .order_by("-total", *fields))

    def hostname(url):
        if not url:
            return ""
        try:
            parsed = urlsplit(url)
            return (parsed.hostname or "").lower().rstrip(".") if parsed.scheme in ("http", "https") else ""
        except ValueError:
            return ""

    referrers = Counter()
    sources = Counter()
    for url, count in web.order_by().values("referrer_url").annotate(
        total=Count("pk"),
    ).values_list("referrer_url", "total").iterator(chunk_size=2000):
        host = hostname(url)
        if not url:
            sources["no_referrer"] += count
        elif not host:
            sources["unknown"] += count
        elif host == "shivanyams.com" or host.endswith(".shivanyams.com"):
            sources["internal"] += count
        else:
            sources["external"] += count
            referrers[host] += count

    newsletter_events = scope(NewsletterSubscriptionEvent)
    subscription_counts = newsletter_events.aggregate(
        subscriptions=Count("pk", filter=Q(event_type="subscribed")),
        unsubscriptions=Count("pk", filter=Q(event_type="unsubscribed")),
    )
    clicks = scope(OutboundLinkClick, "clicked_at")
    click_domains = Counter()
    for url, count in clicks.order_by().values("target_url").annotate(
        total=Count("pk"),
    ).values_list("target_url", "total").iterator(chunk_size=2000):
        click_domains[hostname(url) or "unknown"] += count

    def ranked(counter):
        return [{"domain": domain, "total": count} for domain, count in
                sorted(counter.items(), key=lambda item: (-item[1], item[0]))[:10]]

    return {
        "referrals": {
            "website_views_by_referrer_type": dict(sources),
            "top_external_referrer_domains": ranked(referrers),
        },
        "post_traffic": {
            "view_types": breakdown(post, "view_type"),
            "devices": breakdown(post, "device"),
            "languages": breakdown(post, "language"),
            "quick_use_by_post": list(post.filter(view_type=PostView.ViewType.QUICK_USE)
                .order_by().values("post_id", "post__slug", "post__title_en")
                .annotate(total=Count("pk")).order_by("-total", "post_id")[:10]),
        },
        "newsletter_events": {
            **subscription_counts,
            "net_subscription_events": subscription_counts["subscriptions"] - subscription_counts["unsubscriptions"],
        },
        "content_workflow": breakdown(scope(PostStatusHistory), "previous_status", "new_status"),
        "contact_submissions": breakdown(scope(ContactMessage), "submission_type", "status"),
        "outbound_links": {
            "recorded_clicks": clicks.count(),
            "top_target_domains": ranked(click_domains),
            "public_only": False,
        },
        "definitions": {
            "referrals": "Recorded page referrers, not session acquisition; no referrer does not prove direct traffic.",
            "outbound_links": "Raw recorded click events; historical admin and bot roles unavailable.",
            "newsletter": "Recorded subscription transitions, not unique people or current subscriber count.",
            "contact_submissions": "Current status of submissions created in the selected period.",
        },
    }


def statistics_payload(period, now=None, *, include_v2=False):
    now = now or timezone.now()
    days = PERIODS[period]
    start = now - timedelta(days=days) if days else None
    previous_start = start - timedelta(days=days) if days else None
    identities = VisitorAnalytics()

    def collect(lower, upper):
        def scope(model, field="created_at"):
            qs = model.objects.filter(**{f"{field}__lt": upper})
            return qs.filter(**{f"{field}__gte": lower}) if lower else qs

        web = scope(WebsiteView, "viewed_at")
        post = scope(PostView, "viewed_at")
        web_pairs = web.order_by().values_list("browser_key", "visitor__visitor_id", "auth_user_id").distinct()
        post_pairs = post.order_by().values_list("visitor__visitor_id", "auth_user_id").distinct()
        web_ids = {identities.identity(identities.web_browser(key, raw, auth), auth)[0] for key, raw, auth in web_pairs}
        post_ids = {identities.identity(browser_key(raw), auth)[0] for raw, auth in post_pairs}
        reactions = {
            row["reaction"]: row["total"]
            for row in scope(PostReaction).order_by().values("reaction").annotate(total=Count("pk"))
        }
        for row in scope(CommentReaction).order_by().values("reaction").annotate(total=Count("pk")):
            reactions[row["reaction"]] = reactions.get(row["reaction"], 0) + row["total"]
        tags = set()
        for keywords in scope(Post).values_list("meta_keywords", flat=True).iterator():
            if isinstance(keywords, list):
                tags.update(tag.strip().casefold() for tag in keywords if isinstance(tag, str) and tag.strip())
        return {
            "users": web.exclude(auth_user_id="").order_by().values("auth_user_id").distinct().count(),
            "website_views": web.count(),
            "website_visitors": len(web_ids),
            "questions": scope(PostQuestion).count(),
            "post_views": post.count(),
            "post_visitors": len(post_ids),
            "likes": reactions.get("like", 0),
            "dislikes": reactions.get("dislike", 0),
            "comments": scope(Comment).filter(parent__isnull=True).count(),
            "replies": scope(Comment).filter(parent__isnull=False).count(),
            "tags": len(tags),
            "shares": scope(PostShare).count(),
            "saved": scope(SavedPost).count(),
            "reports": scope(PostReport).count() + scope(CommentReport).count(),
            "subscribers": scope(NewsletterSubscription).filter(is_active=True).count(),
        }

    current = collect(start, now)
    previous = collect(previous_start, start) if start else {}
    published_version = PostVersion.objects.filter(post_id=OuterRef("pk"), is_published=True).order_by("-version_number").values("version_number")[:1]
    current.update(
        edited=Post.objects.filter(status=Post.Status.PUBLISHED, versions__is_published=False,
                                   versions__version_number__gt=Subquery(published_version)).values("pk").distinct().count(),
        drafts=Post.objects.filter(status=Post.Status.DRAFT).count(),
        review=Post.objects.filter(status=Post.Status.PENDING_REVIEW).count(),
    )
    payload = {
        "period": period, "start": start, "end": now, "previous_start": previous_start,
        "traffic": traffic_totals(identities, lower=start, upper=now),
        "previous_traffic": traffic_totals(identities, lower=previous_start, upper=start) if start else None,
        "metrics": {key: {"value": value, "previous": previous.get(key),
                          "snapshot": key in {"edited", "drafts", "review"}}
                    for key, value in current.items()},
    }
    if include_v2:
        payload["dashboard_v2"] = {
            "schema_version": 2,
            **dashboard_breakdowns(start, now, identities),
            "content_engagement": content_engagement(start, now),
            "non_public": non_public_statistics(start, now),
            "visitor_behaviour": visitor_behaviour(start, now, identities),
            "reports": additional_reports(start, now),
            "data_quality": {
                "public_traffic": "Recorded public-classified events; historical traffic may include unclassified admin or bot activity.",
                "identity": "Resolved browser and account identities, not verified individual people.",
                "period": "Start inclusive, end exclusive; trends include partial calendar buckets.",
                "session_metrics": "Estimated from recorded page views, not actual engagement.",
            },
        }
    return payload
