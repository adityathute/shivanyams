"""Network aggregates are not visitor identities. Never return raw event IPs."""
from collections import Counter
from ipaddress import ip_address, ip_network

from django.db.models import Count
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .models import WebsiteView
from .statistics_records import pagination
from .analytics_window import record_window
from .statistics_scope import scoped

FIELDS = {"page": "path", "device": "device", "browser": "browser",
          "os": "operating_system", "language": "language"}


def masked_network(value):
    if not value:
        return "unknown"
    try:
        address = ip_address(value)
    except ValueError:
        return "unknown"
    if address.version == 6 and address.ipv4_mapped:
        address = address.ipv4_mapped
    return str(ip_network((address, 24 if address.version == 4 else 48), strict=False))


def network_report(request):
    params = request.query_params
    allowed = {"source", "group", "period", "as_of", "offset", "limit", "network", *FIELDS}
    if set(params) - allowed or any(len(params.getlist(key)) != 1 for key in params):
        raise ValidationError({"filters": "Unsupported or repeated network filter."})
    group = params.get("group", "network")
    selected = params.get("network")
    if group not in {"network", *FIELDS} or (group != "network" and not selected):
        raise ValidationError({"group": "Select a network before exploring its dimensions."})
    if selected and selected != "unknown":
        try:
            network = ip_network(selected, strict=True)
            if network.prefixlen != (24 if network.version == 4 else 48):
                raise ValueError("Invalid prefix")
            selected = str(network)
        except ValueError as exc:
            raise ValidationError({"network": "Invalid masked network."}) from exc
    period, lower, upper = record_window(params)
    offset, limit = pagination({"offset": params.get("offset", "0"),
                                "limit": params.get("limit", "25")})
    if limit > 100:
        raise ValidationError({"limit": "Maximum 100 rows."})
    events = scoped(WebsiteView.objects.all(), lower, upper, "viewed_at")
    for name, field in FIELDS.items():
        if name in params:
            value = params[name]
            if not value or len(value) > (1000 if name == "page" else 100):
                raise ValidationError({name: "Invalid filter."})
            events = events.filter(**{field: value})
    fields = ["ip_address"] + ([FIELDS[group]] if group != "network" else [])
    # Aggregate equal IP/dimension pairs in SQL, stream into masked buckets.
    # Portable across PostgreSQL and SQLite; no raw IPs in responses or URLs.
    counts = Counter()
    for row in events.order_by().values(*fields).annotate(total=Count("pk")).iterator(chunk_size=2000):
        key = masked_network(row["ip_address"])
        if selected and key != selected:
            continue
        bucket = key if group == "network" else row[FIELDS[group]]
        counts[bucket] += row["total"]
    ranked = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    rows = [{"key": key, "views": count} for key, count in ranked[offset:offset + limit]]
    response = Response({
        "source": "network", "group": group, "period": period,
        "start": lower, "end": upper, "offset": offset, "limit": limit,
        "total_groups": len(ranked), "results": rows,
        "next_offset": offset + limit if offset + limit < len(ranked) else None,
        "small_groups_suppressed": False,
        "definition": "Recorded website views grouped by masked IPv4 /24 or IPv6 /48 network. Networks are not unique people.",
    })
    response["Cache-Control"] = "private, no-store"
    return response
