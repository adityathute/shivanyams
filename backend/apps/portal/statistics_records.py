"""Administrator-only record API sharing dashboard metric definitions."""

from heapq import merge
from itertools import islice

from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .admin_identity import AdminIdentityDisplayMixin
from .permissions import IsPortalAdmin
from .statistics_scope import METRICS, PERIODS, SNAPSHOTS, StatisticsScope, period_bounds, tag_rows


def record_window(params):
    period = params.get("period", "30")
    if period not in PERIODS:
        raise ValidationError({"period": "Invalid statistics period."})
    now = timezone.now()
    raw = params.get("as_of")
    if raw is not None:
        try:
            end = parse_datetime(raw)
        except (TypeError, ValueError, OverflowError):
            end = None
        if end is None or timezone.is_naive(end) or end > now:
            raise ValidationError({"as_of": "Use a timezone-aware timestamp at or before now."})
    else:
        end = now
    try:
        lower, upper = period_bounds(period, end)
    except OverflowError as exc:
        raise ValidationError({"as_of": "Timestamp outside supported range."}) from exc
    return period, lower, upper


def pagination(params):
    try:
        offset = int(params.get("offset", "0"))
        limit = int(params.get("limit", "50"))
    except (TypeError, ValueError) as exc:
        raise ValidationError({"pagination": "Invalid offset or limit."}) from exc
    if offset < 0 or not 1 <= limit <= 500:
        raise ValidationError({"pagination": "Offset must be nonnegative and limit between 1 and 500."})
    return offset, limit


# Explicit fields: never expose arbitrary model columns through the API.
POST_FIELDS = ("post_id", "post__title_en", "post__slug", "post__category__slug")
COMMENT_FIELDS = ("comment_id", "comment__parent_id", "comment__post_id", "comment__post__title_en", "comment__post__slug")
FIELDS = {
    "question": (*POST_FIELDS, "status", "user_auth_id", "author_name", "question", "answered_at"),
    "post_reaction": (*POST_FIELDS, "user_auth_id", "reaction"),
    "comment_reaction": (*COMMENT_FIELDS, "user_auth_id", "reaction"),
    "comment": (*POST_FIELDS, "parent_id", "user_auth_id", "author_name", "content", "status"),
    "share": (*POST_FIELDS, "user_auth_id", "visitor_id", "channel"),
    "saved": (*POST_FIELDS, "user_auth_id"),
    "post_report": (*POST_FIELDS, "reporter_auth_id", "reason", "details", "status"),
    "comment_report": (*COMMENT_FIELDS, "reporter_auth_id", "reason", "details", "status"),
    "subscriber": ("email", "user_auth_id", "language", "is_active", "updated_at"),
    "post": ("title_en", "slug", "category__slug", "status", "updated_at"),
}


def source_records(source, query):
    return query.order_by("-created_at", "-pk").values("id", "created_at", *FIELDS[source])


def tagged_records(source, query):
    for row in source_records(source, query).iterator(chunk_size=500):
        yield {**row, "source": source}


def metric_records(scope, metric, offset, limit):
    if metric == "tags":
        rows = tag_rows()
        return len(rows), rows[offset:offset + limit]
    if metric in ("users", "website_visitors", "post_visitors"):
        post = metric == "post_visitors"
        rows = scope.identities.rows(post=post, events=scope.views(post=post))
        if metric == "users":
            rows = [row for row in rows if row["auth_user_id"]]
        total = len(rows)
        result = []
        for row in rows[offset:offset + limit]:
            result.append({key: value for key, value in row.items() if key != "pages"})
        return total, result
    if metric in ("website_views", "post_views"):
        post = metric == "post_views"
        query = scope.views(post=post)
        total = query.count()
        events = list(query.select_related(
            "visitor", *("post__category",) if post else (),
        ).order_by("-viewed_at", "-pk")[offset:offset + limit])
        rows = scope.identities.event_rows(events, post=post)
        for row, event in zip(rows, events, strict=True):
            row["id"] = event.pk
            if post:
                row.update(post_id=event.post_id, title=event.post.title_en,
                           path=f"/{event.post.category.slug}/{event.post.slug}")
            else:
                row["path"] = event.path
        return total, rows
    sources = scope.sources(metric)
    total = sum(query.count() for _, query in sources)
    if len(sources) == 1:
        source, query = sources[0]
        rows = [{**row, "source": source} for row in source_records(source, query)[offset:offset + limit]]
    else:
        streams = [tagged_records(source, query) for source, query in sources]
        ordered = merge(*streams, key=lambda row: (row["created_at"], row["source"], row["id"]), reverse=True)
        rows = list(islice(ordered, offset, offset + limit))
    return total, rows


class AdminStatisticsRecords(AdminIdentityDisplayMixin, APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def get(self, request):
        params = request.query_params
        metric = params.get("metric")
        if metric not in METRICS:
            raise ValidationError({"metric": "Invalid statistics metric."})
        period, lower, upper = record_window(params)
        offset, limit = pagination(params)
        scope = StatisticsScope(lower, upper)
        total, rows = metric_records(scope, metric, offset, limit)
        response = Response({
            "metric": metric, "period": period, "start": lower, "end": upper,
            "snapshot": metric in SNAPSHOTS, "total": total, "offset": offset,
            "limit": limit, "next_offset": offset + limit if offset + limit < total else None,
            "results": rows,
        })
        response["Cache-Control"] = "private, no-store"
        return response
