"""Read-only, approximate country/region language defaults for new visitors."""
from ipaddress import ip_address

import maxminddb
from django.conf import settings
from django.utils.cache import patch_vary_headers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .client_ip import get_client_ip


def language_for_location(country, region):
    if country == "IN":
        if region == "MH":
            return "mr"
        return "hi" if region else None
    return "en" if country else None


def detect_language(address):
    if not address:
        return None
    try:
        if not ip_address(address).is_global:
            return None
        # Open for each first-visit lookup so atomic database replacements
        # are picked up without restarting the server.
        with maxminddb.open_database(settings.PORTAL_GEOIP_CITY_PATH) as reader:
            record = reader.get(address) or {}
    except (OSError, ValueError, maxminddb.InvalidDatabaseError):
        return None
    country = (record.get("country") or {}).get("iso_code")
    subdivisions = record.get("subdivisions") or []
    region = subdivisions[0].get("iso_code") if subdivisions else None
    return language_for_location(country, region)


class VisitorLanguage(APIView):
    authentication_classes = ()  # No account lookup required.
    permission_classes = (AllowAny,)

    def get(self, request):
        response = Response({"language": detect_language(get_client_ip(request))})
        response["Cache-Control"] = "private, no-store"
        # Only this anonymous lookup is shared with the hosted signup page.
        origin = request.headers.get("Origin")
        if origin == "https://auth.shivanyams.com" or (
            settings.DEBUG and origin == "http://localhost:3001"
        ):
            response["Access-Control-Allow-Origin"] = origin
        patch_vary_headers(response, ["Origin"])
        return response
