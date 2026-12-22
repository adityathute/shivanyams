"""Approximate audience geography using the local database, never raw IP output."""
from collections import Counter
from ipaddress import ip_address

import maxminddb
from django.conf import settings
from django.db.models import Count, Q
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .advanced_statistics import GEO_LIMIT
from .models import WebsiteView
from .analytics_privacy import public_routes, safe_dimensions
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
        events = public_routes(events)
    fields_map = FIELDS
    if staff_level is not None:
        events, fields_map = safe_dimensions(events, FIELDS)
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
    for name, field in fields_map.items():
        if name in params:
            events = events.filter(**{field: params[name]})
    # Geographic filters select the bounded lookup set in SQL, rather than
    # streaming all IP/dimension combinations to Python.
    if needs_geo and any(key in params for key in GEO):
        matching = [address for address, loc in mapping.items()
                    if all(loc[key] == params[key] for key in GEO if key in params)]
        unknown_matches = all(params[key] == "Unknown" for key in GEO if key in params)
        condition = Q(ip_address__in=matching)
        if unknown_matches:
            condition |= Q(ip_address__isnull=True) | ~Q(ip_address__in=list(mapping))
        events = events.filter(condition)
    if not needs_geo or group not in GEO:
        field = fields_map[group]
        ranked = events.order_by().values(field).annotate(views=Count("pk"))
        if staff_level is not None:
            ranked = ranked.filter(views__gte=5)
        ranked = ranked.order_by("-views", field)
        total = ranked.count()
        rows = [{"key": row[field], "views": row["views"]} for row in ranked[offset:offset + limit]]
        return audience_response(rows, total, period, lower, upper, offset, limit, group, staff_level,
                                 available if needs_geo else None)
    fields = (["ip_address"] if needs_geo else []) + ([fields_map[group]] if group in FIELDS else [])
    counts = Counter()
    unknown = dict.fromkeys(GEO, "Unknown")
    for row in events.order_by().values(*fields).annotate(total=Count("pk")).iterator(chunk_size=2000):
        loc = mapping.get(row.get("ip_address"), unknown)
        if any(loc[key] != params[key] for key in GEO if key in params):
            continue
        bucket = loc[group] if group in GEO else row[fields_map[group]]
        counts[bucket] += row["total"]
    ranked = sorted(((key, count) for key, count in counts.items()
                     if staff_level is None or count >= 5), key=lambda item: (-item[1], item[0]))
    return audience_response([{"key": key, "views": count} for key, count in ranked[offset:offset + limit]],
                             len(ranked), period, lower, upper, offset, limit, group, staff_level,
                             available if needs_geo else None)


def audience_response(rows, total, period, lower, upper, offset, limit, group, staff_level, geo_available):
    response = Response({
        "source": "audience", "group": group, "period": period,
        "start": lower, "end": upper, "offset": offset, "limit": limit,
        "total_groups": total, "next_offset": offset + limit if offset + limit < total else None,
        "results": rows,
        "small_groups_suppressed": staff_level is not None,
        "geo_available": geo_available,
        "definition": "Approximate local GeoIP lookup of up to 2,000 frequent IPs; remaining views are Unknown. Device counts are recorded views, not people.",
    })
    response["Cache-Control"] = "private, no-store"
    return response
