# File Location: shivanyams/backend/apps/portal/statistics.py
# References: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2), read-only.
# Repository Commit: 8b993e69c9657264ad14a587643cff1848b454ca
# Cleanup Status: Cleanup Pending
# Cleanup Info: Period statistics, current-state counters and real event counts; UI/CSS: 0. Runtime pending.
from datetime import timedelta

from django.db.models import Count, OuterRef, Subquery
from django.utils import timezone

from .models import (
    Comment,
    CommentReaction,
    CommentReport,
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
from .traffic_statistics import traffic_totals
from .visitor_analytics import VisitorAnalytics, browser_key

PERIODS = {"24h": 1, "7": 7, "30": 30, "180": 180, "365": 365, "all": None}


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
        "traffic": traffic_totals(identities, lower=start, upper=now),
        "previous_traffic": traffic_totals(identities, lower=previous_start, upper=start) if start else None,
        "metrics": {key: {"value": value, "previous": previous.get(key),
                          "snapshot": key in {"edited", "drafts", "review"}}
                    for key, value in current.items()},
    }
