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
    grouped = list(web.exclude(ip_address__isnull=True).order_by()
                   .values("ip_address").annotate(views=Count("pk"))
                   .order_by("-views", "ip_address")[:MAX_IP_LOOKUPS])
    missing = web.filter(ip_address__isnull=True).count()
    public = nonpublic = invalid = 0
    eligible = []
    for row in grouped:
        try:
            ip = ip_address(row["ip_address"])
        except (ValueError, TypeError):
            invalid += row["views"]
            continue
        if ip.is_global:
            public += row["views"]
            eligible.append((ip, row["views"]))
        else:
            nonpublic += row["views"]
    result.update(missing_ip_views=missing, nonpublic_ip_views=nonpublic, invalid_ip_views=invalid,
                  eligible_public_ip_views=public, unprocessed_ip_views=max(0, total - missing - public - nonpublic - invalid))
    path = settings.PORTAL_GEOIP_ANONYMOUS_PATH
    if not path:
        result["reason"] = "No Anonymous IP database configured. Use a licensed compatible MMDB; local/private addresses cannot be classified."
        return result
    counts = dict.fromkeys((name for name, _ in FLAGS), 0)
    checked = listed = 0
    try:
        with maxminddb.open_database(path) as reader:
            if reader.metadata().database_type not in ("GeoIP2-Anonymous-IP", "GeoIP2-Anonymous-Plus"):
                result["reason"] = "Configured database is not a supported Anonymous IP database."
                return result
            for ip, views in eligible:
                try:
                    record = reader.get(str(ip))
                except (ValueError, TypeError, maxminddb.InvalidDatabaseError):
                    continue
                if record is not None and not isinstance(record, dict):
                    continue
                record = record or {}
                checked += views
                flags = [name for name, key in FLAGS if record.get(key) is True]
                if record.get("is_anonymous") is True or flags:
                    listed += views
                for name in flags:
                    counts[name] += views
    except FileNotFoundError:
        result["reason"] = "Anonymous IP database file is missing. Place GeoIP2-Anonymous-IP.mmdb in the configured geoip directory."
        return result
    except (OSError, ValueError, maxminddb.InvalidDatabaseError):
        result["reason"] = "Anonymous IP database could not be opened or read."
        return result
    result.update(
        available=True, checked_views=checked, unclassified_views=total - checked,
        listed_views=listed if checked else None, not_listed_views=checked - listed if checked else None,
        categories=[{"category": name, "views": count} for name, count in counts.items()],
        reason=None if checked else "Database loaded, but no eligible public IP views were checked.",
    )
    return result
