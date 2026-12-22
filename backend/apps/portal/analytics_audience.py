"""Approximate audience geography using the local database, never raw IP output."""
from collections import Counter
from ipaddress import ip_address

import maxminddb
from django.conf import settings
from django.db.models import Count, Q
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .advanced_statistics import GEO_LIMIT
from .models import Post, WebsiteView
from .statistics_records import pagination
from .analytics_window import record_window
from .statistics_scope import scoped

FIELDS = {"device": "device", "browser": "browser", "os": "operating_system",
          "language": "language", "page": "path"}
GEO = ("country", "region", "city")


def location(reader, address):
    unknown = dict.fromkeys(GEO, "Unknown")
    if reader is None or not address:
        return unknown
    try:
        if not ip_address(address).is_global:
            return unknown
        record = reader.get(str(address)) or {}
        country = record.get("country") or {}
        code = country.get("iso_code")
        if not isinstance(code, str) or len(code) != 2:
            return unknown
        name = (country.get("names") or {}).get("en") or code
        subdivisions = record.get("subdivisions") or []
        region = subdivisions[0] if subdivisions else {}
        region_name = (region.get("names") or {}).get("en") or region.get("iso_code")
        city = ((record.get("city") or {}).get("names") or {}).get("en")
        region_label = f"{region_name}, {name}" if region_name else f"Unknown region, {name}"
        return {"country": name, "region": region_label,
                "city": f"{city}, {region_label}" if city else f"Unknown city, {region_label}"}
    except (ValueError, OSError, maxminddb.InvalidDatabaseError):
        return unknown


def audience_report(request, *, staff_level=None):
    params = request.query_params
    dimensions = set(FIELDS) | set(GEO)
    if staff_level is not None:
        if staff_level < 2:
            raise PermissionDenied("Level 2 website statistics required.")
        dimensions.discard("city")
    group = params.get("group", "device")
    if group not in dimensions:
        raise ValidationError({"group": "Unsupported audience grouping."})
    allowed = {"source", "group", "period", "as_of", "offset", "limit", *dimensions}
    if set(params) - allowed or any(len(params.getlist(key)) != 1 for key in params):
        raise ValidationError({"filters": "Unsupported or repeated audience filter."})
    for key in dimensions & set(params):
        if not params[key] or len(params[key]) > (1000 if key == "page" else 300):
            raise ValidationError({key: "Invalid audience filter."})
    period, lower, upper = record_window(params)
    offset, limit = pagination({"offset": params.get("offset", "0"), "limit": params.get("limit", "25")})
    if limit > 100:
        raise ValidationError({"limit": "Maximum 100 rows."})
    events = scoped(WebsiteView.objects.all(), lower, upper, "viewed_at")
    if staff_level is not None:
        events = events.exclude(Q(path__in=("/admin", "/staff")) |
                                Q(path__startswith="/admin/") | Q(path__startswith="/staff/"))
        if group == "page" or "page" in params:
            posts = Post.objects.filter(status=Post.Status.PUBLISHED, is_active=True,
                                        published_at__isnull=False, category__is_active=True)
            paths = {"/", "/jobs", "/schemes", "/exams", "/admit-cards", "/results", "/guides", "/videos", "/tools"}
            paths.update("/" + category + "/" + slug for category, slug in posts.values_list("category__slug", "slug"))
            events = events.filter(path__in=paths)
    # Keep the lookup universe fixed across nested filters at the same cutoff.
    needs_geo = group in GEO or any(key in params for key in GEO)
    mapping = {}
    available = False
    if needs_geo:
        ips = events.exclude(ip_address__isnull=True).order_by().values("ip_address").annotate(
            total=Count("pk")).order_by("-total", "ip_address")[:GEO_LIMIT]
        try:
            with maxminddb.open_database(settings.PORTAL_GEOIP_CITY_PATH) as reader:
                available = True
                for row in ips:
                    mapping[row["ip_address"]] = location(reader, row["ip_address"])
        except (OSError, ValueError, maxminddb.InvalidDatabaseError):
            pass
    for name, field in FIELDS.items():
        if name in params:
            events = events.filter(**{field: params[name]})
    fields = (["ip_address"] if needs_geo else []) + ([FIELDS[group]] if group in FIELDS else [])
    counts = Counter()
    unknown = dict.fromkeys(GEO, "Unknown")
    for row in events.order_by().values(*fields).annotate(total=Count("pk")).iterator(chunk_size=2000):
        loc = mapping.get(row.get("ip_address"), unknown)
        if any(loc[key] != params[key] for key in GEO if key in params):
            continue
        bucket = loc[group] if group in GEO else row[FIELDS[group]]
        counts[bucket] += row["total"]
    ranked = sorted(((key, count) for key, count in counts.items()
                     if staff_level is None or count >= 5), key=lambda item: (-item[1], item[0]))
    response = Response({
        "source": "audience", "group": group, "period": period,
        "start": lower, "end": upper, "offset": offset, "limit": limit,
        "total_groups": len(ranked), "next_offset": offset + limit if offset + limit < len(ranked) else None,
        "results": [{"key": key, "views": count} for key, count in ranked[offset:offset + limit]],
        "small_groups_suppressed": staff_level is not None,
        "geo_available": available if needs_geo else None,
        "definition": "Approximate local GeoIP lookup of up to 2,000 frequent IPs; remaining views are Unknown. Device counts are recorded views, not people.",
    })
    response["Cache-Control"] = "private, no-store"
    return response
