# File Location: shivanyams/backend/apps/portal/statistics.py
# References: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2), read-only.
# Repository Commit: 8b993e69c9657264ad14a587643cff1848b454ca
# Cleanup Status: Cleanup Pending
# Cleanup Info: Period statistics, current-state counters and real event counts; UI/CSS: 0. Runtime pending.
from datetime import timedelta

from django.db.models import Count, Min, OuterRef, Q, Subquery
from django.db.models.functions import (
    ExtractHour, ExtractIsoWeekDay, TruncDate, TruncMonth, TruncWeek, TruncYear,
)
from django.utils import timezone

from .bot_verification import FEEDS, MAX_AGE
from .models import (
    BotRangeSnapshot,
    Comment,
    CommentReaction,
    CommentReport,
    ExcludedTrafficEvent,
    NewsletterSubscription,
    Post,
    PostQuestion,
    PostReaction,
    PostReport,
    PostShare,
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


def statistics_payload(period, now=None):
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
    return {
        "period": period, "start": start, "end": now, "previous_start": previous_start,
        "dashboard_v2": {
            **dashboard_breakdowns(start, now, identities),
            "content_engagement": content_engagement(start, now),
            "non_public": non_public_statistics(start, now),
        },
        "traffic": traffic_totals(identities, lower=start, upper=now),
        "previous_traffic": traffic_totals(identities, lower=previous_start, upper=start) if start else None,
        "metrics": {key: {"value": value, "previous": previous.get(key),
                          "snapshot": key in {"edited", "drafts", "review"}}
                    for key, value in current.items()},
    }
