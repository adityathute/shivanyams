"""Post engagement counts; retained interactions are not an immutable event ledger."""
from collections import Counter

from django.db.models import Count
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .analytics_window import record_window
from .models import (
    Comment,
    Post,
    PostQuestion,
    PostReaction,
    PostReport,
    PostShare,
    PostView,
    SavedPost,
)
from .statistics_records import pagination
from .statistics_scope import scoped

METRICS = {
    "views": ("Post views", PostView, "viewed_at", {}),
    "likes": ("Post likes", PostReaction, "created_at", {"reaction": "like"}),
    "dislikes": ("Post dislikes", PostReaction, "created_at", {"reaction": "dislike"}),
    "comments": ("Approved comments", Comment, "created_at", {"parent__isnull": True, "status": "approved"}),
    "replies": ("Approved replies", Comment, "created_at", {"parent__isnull": False, "status": "approved"}),
    "shares": ("Shares", PostShare, "created_at", {}),
    "saved": ("Saved posts", SavedPost, "created_at", {}),
    "questions": ("Active questions", PostQuestion, "created_at", {"status": PostQuestion.Status.ACTIVE}),
    "reports": ("Post reports", PostReport, "created_at", {}),
}
STAFF_METRICS = ("views", "likes", "dislikes", "comments", "replies", "shares", "saved")


def engagement_report(request, *, staff_level=None):
    params = request.query_params
    if staff_level is not None and staff_level < 2:
        raise PermissionDenied("Level 2 website statistics required.")
    dimensions = ("interaction", "category", "post")
    group = params.get("group", "interaction")
    allowed = {"source", "group", "period", "as_of", "offset", "limit", *dimensions}
    if group not in dimensions or set(params) - allowed or any(len(params.getlist(key)) != 1 for key in params):
        raise ValidationError({"filters": "Unsupported or repeated engagement filter."})
    metrics = STAFF_METRICS if staff_level is not None else tuple(METRICS)
    selected = params.get("interaction")
    if selected is not None and selected not in metrics:
        raise ValidationError({"interaction": "Unsupported interaction."})
    if group != "interaction" and selected is None:
        raise ValidationError({"interaction": "Select an interaction before ranking posts."})
    category = params.get("category")
    if category is not None and (not category or len(category) > 100):
        raise ValidationError({"category": "Invalid category."})
    post = params.get("post")
    if post is not None:
        try:
            post = int(post)
        except ValueError as exc:
            raise ValidationError({"post": "Invalid post ID."}) from exc
        if not 1 <= post <= 9223372036854775807:
            raise ValidationError({"post": "Invalid post ID."})
    period, lower, upper = record_window(params)
    offset, limit = pagination({"offset": params.get("offset", "0"), "limit": params.get("limit", "25")})
    if limit > 100:
        raise ValidationError({"limit": "Maximum 100 rows."})
    posts = Post.objects.all()
    if staff_level is not None:
        posts = posts.filter(status=Post.Status.PUBLISHED, is_active=True,
                             published_at__isnull=False, category__is_active=True)
    if category is not None:
        posts = posts.filter(category__slug=category)
    if post is not None:
        posts = posts.filter(pk=post)
    counts = Counter()
    for name in ((selected,) if selected else metrics):
        _, model, date_field, filters = METRICS[name]
        events = scoped(model.objects.filter(post_id__in=posts.values("pk"), **filters), lower, upper, date_field)
        if group == "interaction":
            counts[name] = events.count()
        else:
            field = "post__category__slug" if group == "category" else "post_id"
            ranked = events.order_by().values(field).annotate(total=Count("pk"))
            if staff_level is not None:
                ranked = ranked.filter(total__gte=5)
            ranked = ranked.order_by("-total", field)
            total = ranked.count()
            rows = [{"key": row[field], "views": row["total"]} for row in ranked[offset:offset + limit]]
    if group == "interaction":
        ranked = sorted(((key, count) for key, count in counts.items()
                         if staff_level is None or count >= 5), key=lambda item: (-item[1], item[0]))
        total = len(ranked)
        rows = [{"key": key, "views": count} for key, count in ranked[offset:offset + limit]]
    if group == "interaction":
        for row in rows:
            row["label"] = METRICS[row["key"]][0]
    elif group == "post":
        titles = dict(posts.filter(pk__in=[row["key"] for row in rows]).values_list("pk", "title_en"))
        for row in rows:
            row["label"] = titles.get(row["key"]) or str(row["key"])
    response = Response({
        "source": "post_engagement", "group": group, "period": period, "start": lower, "end": upper,
        "offset": offset, "limit": limit, "total_groups": total,
        "next_offset": offset + limit if offset + limit < total else None,
        "results": rows, "small_groups_suppressed": staff_level is not None,
        "definition": "Post-level retained interactions created in the period. Reactions and saves can change. Comment counts include approved comments only; reports and likes are post-level, not comment reactions. Views include recorded quick-use events.",
    })
    response["Cache-Control"] = "private, no-store"
    return response
