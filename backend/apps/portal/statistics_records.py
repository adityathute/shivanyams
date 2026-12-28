"""Administrator-only record API sharing dashboard metric definitions."""

from datetime import timedelta
from heapq import merge
from itertools import islice

from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .admin_identity import AdminIdentityDisplayMixin
from .permissions import IsPortalAdmin
from .statistics_record_filters import RecordFilters
from .statistics_scope import (
    METRICS,
    PERIODS,
    SNAPSHOTS,
    StatisticsScope,
    period_bounds,
    tag_rows,
)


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
        # Yesterday dashboard links carry the exclusive midnight cutoff.
        if raw is not None and period == "yesterday":
            from zoneinfo import ZoneInfo
            local = end.astimezone(ZoneInfo("Asia/Kolkata"))
            if local.hour == local.minute == local.second == local.microsecond == 0:
                return period, end - timedelta(days=1), end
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
    if not 0 <= offset <= 2147483647 or not 1 <= limit <= 500:
        raise ValidationError({"pagination": "Offset outside supported range or limit not between 1 and 500."})
    return offset, limit


# Explicit fields: never expose arbitrary model columns through the API.
POST_FIELDS = ("post_id", "post__title_en", "post__slug", "post__category__slug")
COMMENT_FIELDS = ("comment_id", "comment__parent_id", "comment__post_id", "comment__post__title_en", "comment__post__slug", "comment__post__category__slug", "comment__content")
FIELDS = {
    "question": (*POST_FIELDS, "status", "user_auth_id", "author_name", "question", "answer", "answer_visibility", "answered_at", "language"),
    "post_reaction": (*POST_FIELDS, "user_auth_id", "reaction"),
    "comment_reaction": (*COMMENT_FIELDS, "user_auth_id", "reaction"),
    "comment": (*POST_FIELDS, "parent_id", "user_auth_id", "author_name", "content", "status", "language", "is_admin_reply", "edited"),
    "share": (*POST_FIELDS, "user_auth_id", "visitor_id", "channel"),
    "saved": (*POST_FIELDS, "user_auth_id"),
    "post_report": (*POST_FIELDS, "reporter_auth_id", "reason", "details", "status"),
    "comment_report": (*COMMENT_FIELDS, "reporter_auth_id", "reason", "details", "status"),
    "subscriber": ("email", "user_auth_id", "language", "is_active", "updated_at"),
    "post": ("title_en", "slug", "category__slug", "status", "updated_at", "owner_auth_id", "published_at", "is_active"),
}


def source_records(source, query, newest=True):
    order = ("-created_at", "-pk") if newest else ("created_at", "pk")
    return query.order_by(*order).values("id", "created_at", *FIELDS[source])


def tagged_records(source, query, newest):
    for row in source_records(source, query, newest).iterator(chunk_size=500):
        yield {**row, "source": source}


def traffic_records_query(scope, metric, params):
    """Allow nested histories without dropping the parent dashboard window."""
    post = metric in ("post_views", "post_visitors")
    query = scope.views(post=post)
    visitor_scope = params.get("visitor_scope")
    if visitor_scope == "active":
        query = query.filter(viewed_at__gte=scope.upper - timedelta(minutes=5))
    elif metric == "website_views" and visitor_scope in ("registered", "anonymous"):
        registered = scope.identities.registered_website_events()
        query = query.filter(registered if visitor_scope == "registered" else ~registered)
    visitor = params.get("visitor_id")
    path = params.get("path")
    post_id = params.get("post_id")
    if visitor is not None:
        if not visitor or len(visitor) > 128:
            raise ValidationError({"visitor_id": "Invalid visitor identity."})
        query = query.filter(pk__in=scope.identities.event_query(visitor, post=post).values("pk"))
    if path is not None:
        if post or not path.startswith("/") or len(path) > 1000:
            raise ValidationError({"path": "Use a website path for website traffic."})
        query = query.filter(path=path)
    if post_id is not None:
        try:
            pk = int(post_id)
        except (TypeError, ValueError) as exc:
            raise ValidationError({"post_id": "Invalid post ID."}) from exc
        if not post or not 1 <= pk <= 9223372036854775807:
            raise ValidationError({"post_id": "Use a valid post ID for post traffic."})
        query = query.filter(post_id=pk)
    return query


def metric_records(scope, metric, offset, limit, params):
    filters = RecordFilters(metric, params)
    visitor_scope = params.get("visitor_scope")
    if visitor_scope is not None and not (
        (metric == "website_visitors" and visitor_scope in ("anonymous", "active"))
        or (metric == "website_views" and visitor_scope in ("active", "registered", "anonymous"))
    ):
        raise ValidationError({"visitor_scope": "Invalid visitor scope for this metric."})
    if metric == "tags":
        if filters.tag:
            return filters.tag_posts(offset, limit)
        rows = tag_rows()
        scope_total = len(rows)
        rows = filters.tag_rows(rows)
        return len(rows), rows[offset:offset + limit], scope_total
    if metric in ("users", "website_visitors", "post_visitors"):
        post = metric == "post_visitors"
        rows = scope.identities.rows(post=post, events=traffic_records_query(scope, metric, params))
        if metric == "users":
            rows = [row for row in rows if row["auth_user_id"]]
        elif visitor_scope == "anonymous":
            rows = [row for row in rows if not row["auth_user_id"]]
        scope_total = len(rows)
        rows = filters.visitor_rows(rows)
        total = len(rows)
        result = []
        for row in rows[offset:offset + limit]:
            result.append({key: value for key, value in row.items() if key != "pages"})
        return total, result, scope_total
    if metric in ("website_views", "post_views"):
        post = metric == "post_views"
        query = traffic_records_query(scope, metric, params)
        scope_total = query.count()
        query = filters.view_query(query, post)
        total = query.count() if filters.narrowed else scope_total
        relations = ("visitor", "post__category") if post else ("visitor",)
        order = ("-viewed_at", "-pk") if filters.sort == "newest" else ("viewed_at", "pk")
        events = list(query.select_related(*relations).order_by(*order)[offset:offset + limit])
        rows = scope.identities.event_rows(events, post=post)
        for row, event in zip(rows, events, strict=True):
            row["id"] = event.pk
            if post:
                row.update(post_id=event.post_id, title=event.post.title_en,
                           path=f"/{event.post.category.slug}/{event.post.slug}")
            else:
                row["path"] = event.path
        return total, rows, scope_total
    sources = [(source, filters.nested_source(source, query)) for source, query in scope.sources(metric)]
    scope_total = sum(query.count() for _, query in sources)
    sources = [(source, filters.source_query(source, query)) for source, query in sources]
    total = sum(query.count() for _, query in sources) if filters.narrowed else scope_total
    newest = filters.sort == "newest"
    if len(sources) == 1:
        source, query = sources[0]
        rows = [{**row, "source": source} for row in source_records(source, query, newest)[offset:offset + limit]]
    else:
        streams = [tagged_records(source, query, newest) for source, query in sources]
        ordered = merge(*streams, key=lambda row: (row["created_at"], row["source"], row["id"]), reverse=newest)
        rows = list(islice(ordered, offset, offset + limit))
    for row in rows:
        if row.get("user_auth_id") and "author_name" not in row:
            row["user_name"] = ""
        if row.get("reporter_auth_id"):
            row["reporter_name"] = ""
    return total, rows, scope_total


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
        total, rows, scope_total = metric_records(scope, metric, offset, limit, params)
        response = Response({
            "metric": metric, "period": period, "start": lower, "end": upper,
            "snapshot": metric in SNAPSHOTS, "total": total, "scope_total": scope_total, "offset": offset,
            "limit": limit, "next_offset": offset + limit if offset + limit < total else None,
            "filters": {key: params[key] for key in ("visitor_id", "path", "post_id", "visitor_scope", "comment_id", "tag",
                                                          "q", "sort", "device", "language", "visitor_type", "view_type",
                                                          "category", "answered", "target", "status", "channel") if key in params},
            "results": rows,
        })
        response["Cache-Control"] = "private, no-store"
        return response
