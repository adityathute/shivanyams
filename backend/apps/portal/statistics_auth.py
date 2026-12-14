"""Read-only authoritative account totals from the existing Auth admin API."""

import json
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlsplit, urlunsplit
from urllib.request import Request

from django.conf import settings
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .authentication import urlopen
from .permissions import IsPortalAdmin


def auth_account_page(token, page=1):
    """Forward only the verified admin's bearer token to the configured Auth origin."""
    if not isinstance(token, str) or not token or any(char.isspace() for char in token):
        return {"available": False, "reason": "Verified Auth access token required.", "total": None}
    base = urlsplit(settings.AUTH_ME_URL)
    suffix = "/auth/me/"
    if base.scheme not in ("http", "https") or not base.netloc or not base.path.endswith(suffix):
        return {"available": False, "reason": "Auth account endpoint is not configured.", "total": None}
    path = base.path[:-len(suffix)] + "/users/"
    endpoint = urlunsplit((base.scheme, base.netloc, path, urlencode({"page": page}), ""))
    request = Request(endpoint, headers={"Authorization": f"Bearer {token}", "Accept": "application/json"})
    try:
        with urlopen(request, timeout=settings.AUTH_REQUEST_TIMEOUT) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        reason = "Auth users.read permission is required." if exc.code in (401, 403) else "Auth account list unavailable."
        return {"available": False, "reason": reason, "total": None}
    except (URLError, OSError, ValueError):
        return {"available": False, "reason": "Auth account list unavailable.", "total": None}
    if not isinstance(payload, dict):
        return {"available": False, "reason": "Invalid Auth account response.", "total": None}
    count, results = payload.get("count"), payload.get("results")
    if type(count) is not int or count < 0 or not isinstance(results, list) or not all(isinstance(row, dict) for row in results):
        return {"available": False, "reason": "Invalid Auth account response.", "total": None}
    fields = ("id", "email", "first_name", "last_name", "email_verified", "is_active", "date_joined", "roles")
    return {
        "available": True, "total": count, "page": page, "has_next": bool(payload.get("next")),
        "results": [{key: row.get(key) for key in fields} for row in results],
    }


def auth_statistics(token):
    page = auth_account_page(token)
    return {
        "total_registered_users": page["total"],
        "new_registrations": None,
        "available": page["available"],
        "reason": page.get("reason"),
        "new_registrations_reason": "Auth account list has no server-side registration date filter.",
    }


class AdminAuthAccountRecords(APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def get(self, request):
        try:
            page = int(request.query_params.get("page", "1"))
        except (TypeError, ValueError) as exc:
            raise ValidationError({"page": "Invalid page."}) from exc
        if page < 1:
            raise ValidationError({"page": "Page must be positive."})
        response = Response(auth_account_page(request.auth, page))
        response["Cache-Control"] = "private, no-store"
        return response
