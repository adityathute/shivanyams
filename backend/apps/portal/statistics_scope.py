"""Shared definitions for dashboard metrics and their paginated records."""

from datetime import timedelta
from zoneinfo import ZoneInfo

from django.db.models import OuterRef, Subquery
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
from .visitor_analytics import VisitorAnalytics

PERIODS = {"today": None, "yesterday": None, "24h": 1, "7": 7, "30": 30, "90": 90, "180": 180, "365": 365, "all": None}
SNAPSHOTS = frozenset({"edited", "drafts", "review", "tags", "subscribers"})
METRICS = (
    "users", "website_views", "website_visitors", "questions",
    "post_views", "post_visitors", "edited", "drafts", "review",
    "likes", "dislikes", "comments", "replies", "tags", "shares",
    "saved", "reports", "subscribers",
)


def period_bounds(period, end=None):
    end = end or timezone.now()
    if period in ("today", "yesterday"):
        midnight = end.astimezone(ZoneInfo("Asia/Kolkata")).replace(hour=0, minute=0, second=0, microsecond=0)
        return (midnight, end) if period == "today" else (midnight - timedelta(days=1), midnight)
    days = PERIODS[period]
    return (end - timedelta(days=days) if days else None), end


def scoped(query, lower, upper, field="created_at"):
    query = query.filter(**{f"{field}__lt": upper})
    return query.filter(**{f"{field}__gte": lower}) if lower is not None else query


def tag_rows():
    """Current normalized tag inventory; count each tag once per post."""
    rows = {}
    for keywords in Post.objects.values_list("meta_keywords", flat=True).iterator(chunk_size=2000):
        if not isinstance(keywords, list):
            continue
        seen = set()
        for raw in keywords:
            if not isinstance(raw, str) or not raw.strip():
                continue
            label = raw.strip()
            key = label.casefold()
            if key not in seen:
                row = rows.setdefault(key, {"name": label, "count": 0})
                row["count"] += 1
                seen.add(key)
    return sorted(rows.values(), key=lambda row: (-row["count"], row["name"].casefold()))


def edited_posts():
    published = PostVersion.objects.filter(
        post_id=OuterRef("pk"), is_published=True,
    ).order_by("-version_number").values("version_number")[:1]
    return Post.objects.filter(
        status=Post.Status.PUBLISHED,
        versions__is_published=False,
        versions__version_number__gt=Subquery(published),
    ).distinct()


class StatisticsScope:
    """A single half-open event window, plus explicitly current snapshots."""

    def __init__(self, lower, upper, identities=None):
        self.lower = lower
        self.upper = upper
        self.identities = identities if identities is not None else VisitorAnalytics(upper=upper)

    def query(self, model, field="created_at"):
        return scoped(model.objects.all(), self.lower, self.upper, field)

    def views(self, post=False):
        return self.query(PostView if post else WebsiteView, "viewed_at")

    def sources(self, metric):
        """Named querysets for a metric whose records have one row per item."""
        if metric == "questions":
            return [("question", self.query(PostQuestion).filter(status=PostQuestion.Status.ACTIVE))]
        if metric in ("likes", "dislikes"):
            reaction = PostReaction.ReactionType.LIKE if metric == "likes" else PostReaction.ReactionType.DISLIKE
            return [
                ("post_reaction", self.query(PostReaction).filter(reaction=reaction)),
                ("comment_reaction", self.query(CommentReaction).filter(reaction=reaction)),
            ]
        if metric in ("comments", "replies"):
            return [("comment", self.query(Comment).filter(parent__isnull=metric == "comments"))]
        if metric == "shares":
            return [("share", self.query(PostShare))]
        if metric == "saved":
            return [("saved", self.query(SavedPost))]
        if metric == "reports":
            return [("post_report", self.query(PostReport)), ("comment_report", self.query(CommentReport))]
        if metric == "subscribers":
            return [("subscriber", NewsletterSubscription.objects.filter(is_active=True))]
        if metric == "edited":
            return [("post", edited_posts())]
        if metric in ("drafts", "review"):
            status = Post.Status.DRAFT if metric == "drafts" else Post.Status.PENDING_REVIEW
            return [("post", Post.objects.filter(status=status))]
        raise ValueError("Unknown record metric.")

    def count(self, metric):
        if metric == "tags":
            return len(tag_rows())
        if metric in ("website_views", "post_views"):
            return self.views(post=metric == "post_views").count()
        if metric in ("users", "website_visitors", "post_visitors"):
            post = metric == "post_visitors"
            keys = self.identities.event_identity_keys(self.views(post=post), post=post)
            # Portal users here are observed resolved registered visitors, not
            # the complete Auth account directory, exposed separately.
            return sum(key.startswith("user:") for key in keys) if metric == "users" else len(keys)
        return sum(query.count() for _, query in self.sources(metric))

    def counts(self, include_snapshots=True, *, identity_keys=None):
        # Reuse each source's distinct identities for both visitor cards.
        if identity_keys is None:
            identity_keys = {post: self.identities.window_identity_keys(self.lower, self.upper, post=post)
                             for post in (False, True)}
        web_keys, post_keys = identity_keys[False], identity_keys[True]
        result = {
            "users": sum(key.startswith("user:") for key in web_keys),
            "website_visitors": len(web_keys),
            "post_visitors": len(post_keys),
            "website_views": self.views().count(),
            "post_views": self.views(post=True).count(),
        }
        for metric in METRICS:
            if metric not in result and (include_snapshots or metric not in SNAPSHOTS):
                result[metric] = self.count(metric)
        return result
