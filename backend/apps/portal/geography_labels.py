"""Shared coarse GeoIP labels. Never infer a place from a missing name."""
from ipaddress import ip_address

import maxminddb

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
        name = (country.get("names") or {}).get("en") or code.upper()
        subdivisions = record.get("subdivisions") or []
        region = subdivisions[0] if subdivisions else {}
        region_name = (region.get("names") or {}).get("en")
        region_code = region.get("iso_code")
        if not region_name:
            region_name = f"Unknown Region ({region_code})" if region_code else "Unknown Region"
        region_label = f"{region_name}, {name}"
        city = ((record.get("city") or {}).get("names") or {}).get("en")
        return {"country": name, "region": region_label,
                "city": f"{city or 'Unknown City'}, {region_label}"}
    except (ValueError, OSError, maxminddb.InvalidDatabaseError):
        return unknown
