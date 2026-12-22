"""Recorded traffic classification, not a census of HTTP requests."""
from collections import Counter

from django.db.models import Count, Q
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .models import ExcludedTrafficEvent, PostView, WebsiteView
from .statistics_records import pagination
from .analytics_window import record_window
from .statistics_scope import scoped

SCOPES = ("website", "post", "custom_admin", "custom_staff", "admin_panel")
BOT_KINDS = ("search_bot", "ai_bot", "other_bot")
KINDS = ("public", "admin", "staff", *BOT_KINDS, "unknown")
FIELDS = {"event_scope": "source", "traffic_kind": "kind", "agent": "agent",
          "verification": "verification", "page": "path"}
LABELS = {"website": "Website tracking", "post": "Post tracking",
          "custom_admin": "Admin workspace", "custom_staff": "Staff workspace",
          "admin_panel": "Django admin", "public": "Public views",
          "search_bot": "Search crawlers", "ai_bot": "AI crawlers",
          "other_bot": "Other bots", "unknown": "Unknown classification",
          "admin": "Administrator", "staff": "Staff"}


def classified_report(request, *, staff_level=None):
    params = request.query_params
    dimensions = set(FIELDS)
    if staff_level is not None:
        if staff_level < 2:
            raise PermissionDenied("Level 2 website statistics required.")
        # Do not expose workspace routes, identities or arbitrary agent strings.
        dimensions = {"event_scope", "traffic_kind", "verification"}
    group = params.get("group", "event_scope")
    if group not in dimensions:
        raise ValidationError({"group": "Unsupported traffic grouping."})
    allowed = {"source", "group", "period", "as_of", "offset", "limit", *dimensions}
    if set(params) - allowed or any(len(params.getlist(key)) != 1 for key in params):
        raise ValidationError({"filters": "Unsupported or repeated traffic filter."})
    scope = params.get("event_scope")
    kind = params.get("traffic_kind")
    scopes = ("website",) if staff_level is not None else SCOPES
    if scope is not None and scope not in scopes:
        raise ValidationError({"event_scope": "Unsupported event scope."})
    if kind is not None and kind not in KINDS:
        raise ValidationError({"traffic_kind": "Unsupported traffic classification."})
    if staff_level is not None and kind is not None and kind not in ("public", *BOT_KINDS):
        raise PermissionDenied("Restricted traffic classification.")
    if group != "event_scope" and not scope:
        raise ValidationError({"event_scope": "Select an event scope first."})
    for name in dimensions & set(params):
        if not params[name] or len(params[name]) > (1000 if name == "page" else 100):
            raise ValidationError({name: "Invalid traffic filter."})
    period, lower, upper = record_window(params)
    offset, limit = pagination({"offset": params.get("offset", "0"), "limit": params.get("limit", "25")})
    if limit > 100:
        raise ValidationError({"limit": "Maximum 100 rows."})
    events = scoped(ExcludedTrafficEvent.objects.filter(source__in=scopes), lower, upper, "viewed_at")
    if staff_level is not None:
        events = events.filter(kind__in=BOT_KINDS)
    for name, field in FIELDS.items():
        if name in params:
            events = events.filter(**{field: params[name]})
    field = FIELDS[group]
    counts = Counter(dict(events.order_by().values_list(field).annotate(total=Count("pk"))))
    # Add public events only when the dimensions have a comparable definition.
    # Website and post tracking are independent and may overlap.
    if kind in (None, "public") and group in ("event_scope", "traffic_kind", "page") and not any(
        name in params for name in ("agent", "verification")
    ):
        for name, model in (("website", WebsiteView), ("post", PostView)):
            if name not in scopes or (scope and scope != name):
                continue
            public = scoped(model.objects.all(), lower, upper, "viewed_at")
            if staff_level is not None and name == "website":
                public = public.exclude(Q(path__in=("/admin", "/staff")) |
                                        Q(path__startswith="/admin/") | Q(path__startswith="/staff/"))
            if "page" in params or group == "page":
                if name != "website":
                    continue
                if "page" in params:
                    public = public.filter(path=params["page"])
            if group == "page":
                counts.update(dict(public.order_by().values_list("path").annotate(total=Count("pk"))))
            else:
                counts[name if group == "event_scope" else "public"] += public.count()
    ranked = sorted(((key, count) for key, count in counts.items()
                     if staff_level is None or count >= 5), key=lambda item: (-item[1], item[0]))
    response = Response({
        "source": "classified", "group": group, "period": period,
        "start": lower, "end": upper, "offset": offset, "limit": limit,
        "total_groups": len(ranked), "next_offset": offset + limit if offset + limit < len(ranked) else None,
        "results": [{"key": key, "label": LABELS.get(key, key or "Not recorded"), "views": count}
                    for key, count in ranked[offset:offset + limit]],
        "small_groups_suppressed": staff_level is not None,
        "definition": "Recorded public and classified events. Website and post sources overlap. Only range_match denotes an official crawler IP range match.",
    })
    response["Cache-Control"] = "private, no-store"
    return response
