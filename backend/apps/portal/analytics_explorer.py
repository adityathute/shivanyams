"""Read-only drill-down aggregates; never expose staff visitor identities."""
from django.db.models import Case, CharField, Count, Q, Value, When
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .analytics_audience import audience_report
from .analytics_behaviour import behaviour_report
from .analytics_engagement import engagement_report
from .analytics_classified import classified_report
from .analytics_network import network_report
from .analytics_sources import source_report
from .analytics_usage import usage_report
from .analytics_workspace import workspace_report
from .models import Post, PostView, WebsiteView
from .permissions import IsPortalAdmin
from .staff_access import website_statistics_level
from .staff_dashboard import PrivateStaffView, current_staff
from .statistics_records import pagination
from .analytics_window import record_window
from .statistics_scope import scoped
from .visitor_analytics import VisitorAnalytics

DIMENSIONS = {
    "website": {"category": "route_category", "page": "path", "device": "device", "browser": "browser",
                "os": "operating_system", "language": "language"},
    "post": {"category": "post__category__slug", "post": "post_id",
             "device": "device", "language": "language", "view_type": "view_type"},
}
PUBLIC_ROOTS = ("/", "/jobs", "/schemes", "/exams", "/admit-cards",
                "/results", "/guides", "/videos", "/tools")


def explorer_response(request, *, staff_level=None):
    params = request.query_params
    source = params.get("source", "website")
    if source == "workspace":
        if staff_level is not None:
            access = current_staff(request)
            if access is None:
                raise PermissionDenied("Active staff access is required.")
            return workspace_report(request, access=access)
        return workspace_report(request)
    if source == "usage":
        return usage_report(request, staff_level=staff_level)
    if source == "post_engagement":
        return engagement_report(request, staff_level=staff_level)
    if source == "behaviour":
        return behaviour_report(request, staff_level=staff_level)
    if source == "audience":
        return audience_report(request, staff_level=staff_level)
    if source == "classified":
        return classified_report(request, staff_level=staff_level)
    if source == "sources":
        return source_report(request, staff_level=staff_level)
    if source == "network":
        if staff_level is not None:
            raise PermissionDenied("Network analytics requires administrator access.")
        return network_report(request)
    if source == "visitors":
        return visitor_summary(request, staff_level=staff_level)
    dimensions = DIMENSIONS.get(source)
    if dimensions is None:
        raise ValidationError({"source": "Unsupported source."})
    group = params.get("group", "category")
    if group not in dimensions:
        raise ValidationError({"group": "Unsupported grouping."})
    allowed = {"source", "group", "period", "as_of", "offset", "limit"}
    allowed.update(dimensions)
    if set(params) - allowed or any(len(params.getlist(key)) != 1 for key in params):
        raise ValidationError({"filters": "Unsupported or repeated filter."})
    period, lower, upper = record_window(params)
    offset, limit = pagination({"offset": params.get("offset", "0"),
                                "limit": params.get("limit", "25")})
    if limit > 100:
        raise ValidationError({"limit": "Maximum 100 rows."})
    model = WebsiteView if source == "website" else PostView
    events = scoped(model.objects.all(), lower, upper, "viewed_at")
    if staff_level is not None:
        public = Post.objects.filter(status=Post.Status.PUBLISHED, is_active=True,
                                     published_at__isnull=False, category__is_active=True)
        if source == "post":
            events = events.filter(post_id__in=public.values("pk"))
        else:
            events = events.exclude(Q(path__in=("/admin", "/staff")) |
                                    Q(path__startswith="/admin/") | Q(path__startswith="/staff/"))
            if group == "page" or "page" in params:
                if staff_level < 2:
                    raise PermissionDenied("Level 2 website statistics required.")
                paths = set(PUBLIC_ROOTS)
                paths.update("/" + category + "/" + slug for category, slug in
                             public.values_list("category__slug", "slug"))
                events = events.filter(path__in=paths)
    if source == "website" and (group == "category" or "category" in params):
        # Fixed route buckets; every recorded path belongs to exactly one.
        events = events.annotate(route_category=Case(
            When(path="/", then=Value("homepage")),
            *[When(Q(path=root) | Q(path__startswith=root + "/"), then=Value(root[1:]))
              for root in PUBLIC_ROOTS if root != "/"],
            default=Value("other"), output_field=CharField(),
        ))
    filters = {}
    for name, field in dimensions.items():
        if name not in params:
            continue
        value = params[name]
        if not value or len(value) > (1000 if name == "page" else 100):
            raise ValidationError({name: "Invalid filter."})
        if name == "post":
            try:
                value = int(value)
            except ValueError as exc:
                raise ValidationError({name: "Invalid post ID."}) from exc
            if not 1 <= value <= 9223372036854775807:
                raise ValidationError({name: "Invalid post ID."})
        filters[name] = value
        events = events.filter(**{field: value})
    field = dimensions[group]
    rows = events.order_by().values(field).annotate(views=Count("pk"))
    # Staff reports stay aggregate-only. Suppress narrow cross-filter buckets.
    if staff_level is not None:
        rows = rows.filter(views__gte=5)
    rows = rows.order_by("-views", field)
    total = rows.count()
    result = [{"key": row[field], "views": row["views"]}
              for row in rows[offset:offset + limit]]
    if source == "post" and group == "post":
        titles = dict(Post.objects.filter(pk__in=[row["key"] for row in result]).values_list("pk", "title_en"))
        for row in result:
            row["label"] = titles.get(row["key"]) or str(row["key"])
    response = Response({
        "source": source, "group": group, "period": period,
        "start": lower, "end": upper, "filters": filters,
        "total_groups": total, "offset": offset, "limit": limit,
        "next_offset": offset + limit if offset + limit < total else None,
        "results": result, "small_groups_suppressed": staff_level is not None,
        "definition": "Recorded events, not unique people or HTTP requests. Website and post sources overlap.",
    })
    response["Cache-Control"] = "private, no-store"
    return response


def visitor_summary(request, *, staff_level=None):
    """Resolved website identities, not authentication-at-event counts."""
    params = request.query_params
    allowed = {"source", "group", "period", "as_of", "offset", "limit"}
    if set(params) - allowed or any(len(params.getlist(key)) != 1 for key in params):
        raise ValidationError({"filters": "Unsupported or repeated visitor filter."})
    if params.get("group", "visitor_type") != "visitor_type":
        raise ValidationError({"group": "Unsupported visitor grouping."})
    period, lower, upper = record_window(params)
    offset, limit = pagination({"offset": params.get("offset", "0"),
                                "limit": params.get("limit", "25")})
    if limit > 100:
        raise ValidationError({"limit": "Maximum 100 rows."})
    events = scoped(WebsiteView.objects.all(), lower, upper, "viewed_at")
    if staff_level is not None:
        events = events.exclude(Q(path__in=("/admin", "/staff")) |
                                Q(path__startswith="/admin/") | Q(path__startswith="/staff/"))
    identities = VisitorAnalytics(upper=upper)
    keys = identities.event_identity_keys(events)
    registered = sum(key.startswith("user:") for key in keys)
    rows = [
        {"key": "registered", "label": "Registered visitors", "views": registered},
        {"key": "anonymous", "label": "Anonymous visitors", "views": len(keys) - registered},
    ]
    if staff_level is not None:
        rows = [row for row in rows if row["views"] >= 5]
    response = Response({
        "source": "visitors", "group": "visitor_type", "period": period,
        "start": lower, "end": upper, "filters": {}, "offset": offset, "limit": limit,
        "total_groups": len(rows), "next_offset": offset + limit if offset + limit < len(rows) else None,
        "results": rows[offset:offset + limit],
        "small_groups_suppressed": staff_level is not None,
        "definition": "Distinct resolved website identities in the selected period, not unique people or total registered accounts.",
    })
    response["Cache-Control"] = "private, no-store"
    return response


class AdminAnalyticsExplorer(APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012

    def get(self, request):
        return explorer_response(request)


class StaffAnalyticsExplorer(PrivateStaffView):
    def get(self, request):
        access = current_staff(request)
        level = website_statistics_level(access[1]) if access else 0
        if not level:
            raise PermissionDenied("Website statistics permission is required.")
        return explorer_response(request, staff_level=level)
