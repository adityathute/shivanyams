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
from .statistics_records import record_window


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


def auth_statistics(token, start=None, end=None):
    # New dedicated endpoint prevents an older Auth server silently ignoring
    # a date query and returning an incorrect all-time registration count.
    base = urlsplit(settings.AUTH_ME_URL)
    suffix = "/auth/me/"
    if (isinstance(token, str) and token and not any(char.isspace() for char in token)
            and base.scheme in ("http", "https") and base.netloc and base.path.endswith(suffix) and end):
        params = {"end": end.isoformat()}
        if start is not None:
            params["start"] = start.isoformat()
        path = base.path[:-len(suffix)] + "/users/statistics/"
        endpoint = urlunsplit((base.scheme, base.netloc, path, urlencode(params), ""))
        request = Request(endpoint, headers={"Authorization": f"Bearer {token}", "Accept": "application/json"})
        try:
            with urlopen(request, timeout=settings.AUTH_REQUEST_TIMEOUT) as response:
                payload = json.loads(response.read().decode("utf-8"))
            if (isinstance(payload, dict) and payload.get("schema_version") == 1
                    and type(payload.get("total_registered_users")) is int
                    and type(payload.get("new_registrations")) is int
                    and 0 <= payload["new_registrations"] <= payload["total_registered_users"]):
                return {"total_registered_users": payload["total_registered_users"],
                        "new_registrations": payload["new_registrations"],
                        "available": True, "reason": None,
                        "new_registrations_reason": "Existing Auth accounts created in the selected period; deleted accounts are not retained."}
        except (HTTPError, URLError, OSError, ValueError):
            pass
    page = auth_account_page(token)
    return {
        "total_registered_users": page["total"],
        "new_registrations": None,
        "available": page["available"],
        "reason": page.get("reason"),
        "new_registrations_reason": "Registration statistics require the updated Auth service and users.read permission.",
    }


def filtered_auth_account_page(token, page, limit, filters, start, end):
    """Never silently substitute an unfiltered result for a filtered request."""
    unavailable = {"available": False, "total": None, "reason": "Updated Auth account records endpoint or users.read permission required."}
    base = urlsplit(settings.AUTH_ME_URL)
    suffix = "/auth/me/"
    if (not isinstance(token, str) or not token or any(char.isspace() for char in token)
            or base.scheme not in ("http", "https") or not base.netloc or not base.path.endswith(suffix)):
        return unavailable
    params = {"page": page, "limit": limit, **filters}
    if filters["scope"] == "registrations":
        params["end"] = end.isoformat()
        if start is not None:
            params["start"] = start.isoformat()
    endpoint = urlunsplit((base.scheme, base.netloc, base.path[:-len(suffix)] + "/users/statistics/records/",
                           urlencode(params), ""))
    request = Request(endpoint, headers={"Authorization": f"Bearer {token}", "Accept": "application/json"})
    try:
        with urlopen(request, timeout=settings.AUTH_REQUEST_TIMEOUT) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except (HTTPError, URLError, OSError, ValueError):
        return unavailable
    if not isinstance(payload, dict) or payload.get("schema_version") != 1:
        return unavailable
    count, scope_total, rows = payload.get("count"), payload.get("scope_total"), payload.get("results")
    if (type(count) is not int or type(scope_total) is not int or not 0 <= count <= scope_total
            or payload.get("scope") != filters["scope"] or payload.get("page") != page or payload.get("limit") != limit
            or not isinstance(rows, list) or len(rows) > limit or not all(isinstance(row, dict) for row in rows)
            or type(payload.get("has_next")) is not bool):
        return unavailable
    fields = ("id", "email", "first_name", "last_name", "email_verified", "is_active", "date_joined", "roles")
    return {"available": True, "total": count, "scope_total": scope_total, "page": page, "limit": limit,
            "has_next": payload["has_next"], "end": end, "snapshot": filters["scope"] == "all",
            "results": [{key: row.get(key) for key in fields} for row in rows]}


class AdminAuthAccountRecords(APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def get(self, request):
        try:
            page = int(request.query_params.get("page", "1"))
            limit = int(request.query_params.get("limit", "25"))
        except (TypeError, ValueError) as exc:
            raise ValidationError({"page": "Invalid page or limit."}) from exc
        params = request.query_params
        filters = {"scope": params.get("scope", "all"), "q": params.get("q", "").strip(),
                   "sort": params.get("sort", "newest"), "active": params.get("active", ""),
                   "verified": params.get("verified", "")}
        if (not 1 <= page <= 1000000 or not 1 <= limit <= 100 or len(filters["q"]) > 200
                or filters["scope"] not in ("all", "registrations")
                or filters["sort"] not in ("newest", "oldest", "email_asc", "email_desc")
                or filters["active"] not in ("", "yes", "no") or filters["verified"] not in ("", "yes", "no")):
            raise ValidationError({"filters": "Invalid account filters."})
        _, start, end = record_window(params)
        response = Response(filtered_auth_account_page(request.auth, page, limit, filters, start, end))
        response["Cache-Control"] = "private, no-store"
        return response
