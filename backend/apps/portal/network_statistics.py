"""Optional local IP classification; no external requests or new IP collection."""
from ipaddress import ip_address

import maxminddb
from django.conf import settings
from django.db.models import Count

MAX_IP_LOOKUPS = 2000
FLAGS = (
    ("vpn", "is_anonymous_vpn"),
    ("public_proxy", "is_public_proxy"),
    ("residential_proxy", "is_residential_proxy"),
    ("tor", "is_tor_exit_node"),
    ("hosting", "is_hosting_provider"),
)


def anonymous_network_report(web):
    total = web.count()
    result = {
        "available": False, "total_views": total, "checked_views": 0,
        "unclassified_views": total, "listed_views": None, "not_listed_views": None,
        "categories": [],
        "definition": "Optional local Anonymous IP database. Counts are recorded website views, not unique visitors. Categories can overlap. Not listed does not prove an IP is not a VPN or proxy. Private, missing and out-of-budget IPs are unclassified.",
    }
    path = settings.PORTAL_GEOIP_ANONYMOUS_PATH
    if not path:
        result["reason"] = "Configure PORTAL_GEOIP_ANONYMOUS_PATH with a compatible local Anonymous IP database."
        return result
    grouped = (web.exclude(ip_address__isnull=True).order_by()
               .values("ip_address").annotate(views=Count("pk"))
               .order_by("-views", "ip_address")[:MAX_IP_LOOKUPS])
    counts = dict.fromkeys((name for name, _ in FLAGS), 0)
    checked = listed = 0
    try:
        with maxminddb.open_database(path) as reader:
            if reader.metadata().database_type not in ("GeoIP2-Anonymous-IP", "GeoIP2-Anonymous-Plus"):
                result["reason"] = "Configured database is not a supported Anonymous IP database."
                return result
            for row in grouped:
                try:
                    ip = ip_address(row["ip_address"])
                    if not ip.is_global:
                        continue
                    record = reader.get(str(ip))
                except (ValueError, TypeError, maxminddb.InvalidDatabaseError):
                    continue
                if record is not None and not isinstance(record, dict):
                    continue
                record = record or {}
                views = row["views"]
                checked += views
                flags = [name for name, key in FLAGS if record.get(key) is True]
                if record.get("is_anonymous") is True or flags:
                    listed += views
                for name in flags:
                    counts[name] += views
    except (OSError, ValueError, maxminddb.InvalidDatabaseError):
        result["reason"] = "Anonymous IP database could not be opened or read."
        return result
    result.update(
        available=True, checked_views=checked, unclassified_views=total - checked,
        listed_views=listed, not_listed_views=checked - listed,
        categories=[{"category": name, "views": count} for name, count in counts.items()],
        reason=None,
    )
    return result
