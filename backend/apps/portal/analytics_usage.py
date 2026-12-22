"""Usage aggregates without exposing search text, tool inputs or outbound query strings."""
from collections import Counter
from urllib.parse import urlsplit

from django.db.models import Count, Q
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .models import OutboundLinkClick, PortalActivity, Post, SearchHistory, WebsiteView
from .statistics_records import pagination
from .analytics_window import record_window
from .statistics_scope import scoped

ACTIVITY = {
    "tools": ("Successful tool runs", {"kind": "tool"}),
    "guides": ("Measured guide visits", {"kind": "page", "elapsed_seconds__gt": 0, "path__startswith": "/guides/"}),
    "guide_scroll": ("Guide visits reaching 90% scroll", {"kind": "page", "elapsed_seconds__gt": 0, "path__startswith": "/guides/", "scroll_percent__gte": 90}),
    "guide_complete": ("Guide completion confirmations", {"kind": "guide_complete"}),
    "videos": ("Native video samples", {"kind": "page", "elapsed_seconds__gt": 0, "video_percent__isnull": False}),
    "youtube": ("YouTube playback samples", {"kind": "youtube_sample", "video_percent__isnull": False}),
    "scheme_click": ("Scheme external link activations", {"kind": "scheme_click"}),
}
LABELS = {key: label for key, (label, _) in ACTIVITY.items()}
LABELS.update(search_views="Search page views", search_history="Retained account search entries",
              outbound="Outbound link clicks")


def destination_host(value):
    try:
        return (urlsplit(value).hostname or "Unknown").lower()
    except ValueError:
        return "Unknown"


def usage_report(request, *, staff_level=None):
    params = request.query_params
    if staff_level is not None and staff_level < 3:
        raise PermissionDenied("Level 3 website statistics required.")
    kinds = tuple(ACTIVITY) + ("search_views", "outbound")
    if staff_level is None:
        kinds += ("search_history",)
    dimensions = ("usage_kind", "page", "tool", "destination")
    allowed = {"source", "group", "period", "as_of", "offset", "limit", "usage_kind"}
    if set(params) - allowed or any(len(params.getlist(key)) != 1 for key in params):
        raise ValidationError({"filters": "Unsupported or repeated usage filter."})
    group = params.get("group", "usage_kind")
    selected = params.get("usage_kind")
    if group not in dimensions or (selected is not None and selected not in kinds):
        raise ValidationError({"group": "Unsupported usage grouping."})
    if group != "usage_kind":
        valid = {"tool": ("tools",), "destination": ("outbound",), "page": tuple(ACTIVITY) + ("outbound", "search_views")}
        if selected not in valid[group]:
            raise ValidationError({"group": "Select a compatible usage type first."})
        if staff_level is not None and group == "destination":
            raise PermissionDenied("Destination domains require administrator access.")
    period, lower, upper = record_window(params)
    offset, limit = pagination({"offset": params.get("offset", "0"), "limit": params.get("limit", "25")})
    if limit > 100:
        raise ValidationError({"limit": "Maximum 100 rows."})
    samples = scoped(PortalActivity.objects.all(), lower, upper, "started_at")
    outbound = scoped(OutboundLinkClick.objects.all(), lower, upper, "clicked_at")
    search = scoped(WebsiteView.objects.filter(path="/search"), lower, upper, "viewed_at")
    if staff_level is not None:
        posts = Post.objects.filter(status=Post.Status.PUBLISHED, is_active=True,
                                    published_at__isnull=False, category__is_active=True)
        paths = {"/", "/search", "/jobs", "/schemes", "/exams", "/admit-cards", "/results", "/guides", "/videos", "/tools"}
        paths.update("/" + category + "/" + slug for category, slug in posts.values_list("category__slug", "slug"))
        samples = samples.filter(path__in=paths)
        outbound = outbound.filter(source_path__in=paths)
    counts = Counter()
    if group == "usage_kind":
        for kind in ((selected,) if selected else kinds):
            if kind in ACTIVITY:
                counts[kind] = samples.filter(**ACTIVITY[kind][1]).count()
            elif kind == "outbound":
                counts[kind] = outbound.count()
            elif kind == "search_views":
                counts[kind] = search.count()
            else:
                counts[kind] = scoped(SearchHistory.objects.all(), lower, upper, "updated_at").count()
    elif group == "destination":
        for target, count in outbound.order_by().values_list("target_url").annotate(total=Count("pk")).iterator(chunk_size=2000):
            counts[destination_host(target)] += count
    else:
        if selected in ACTIVITY:
            events = samples.filter(**ACTIVITY[selected][1])
            field = "tool_key" if group == "tool" else "path"
        elif selected == "outbound":
            events, field = outbound, "source_path"
        else:
            events, field = search, "path"
        counts.update(dict(events.order_by().values_list(field).annotate(total=Count("pk"))))
    ranked = sorted(((key, count) for key, count in counts.items()
                     if staff_level is None or count >= 5), key=lambda item: (-item[1], item[0]))
    rows = [{"key": key, "label": LABELS.get(key, key) if group == "usage_kind" else key, "views": count}
            for key, count in ranked[offset:offset + limit]]
    response = Response({
        "source": "usage", "group": group, "period": period, "start": lower, "end": upper,
        "offset": offset, "limit": limit, "total_groups": len(ranked),
        "next_offset": offset + limit if offset + limit < len(ranked) else None,
        "results": rows, "small_groups_suppressed": staff_level is not None,
        "definition": "Optional usage samples and recorded link clicks, not completed applications. Search page views are not search submissions; retained search entries are deduplicated per account and counted by last update, not a complete search log. Guide scroll is a proxy and completion confirmations are self-reported. Counts may overlap.",
    })
    response["Cache-Control"] = "private, no-store"
    return response
