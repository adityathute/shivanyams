"""Read-only authoritative account totals from the existing Auth admin API."""

import json
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlsplit, urlunsplit
from urllib.request import Request

from django.conf import settings
from django.utils import timezone
from django.utils.dateparse import parse_datetime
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


def auth_staff_lookup(token, *, q="", identity="", page=1, exclude_ids=()):
    """Call the Auth eligible-account endpoint without listing or scanning users."""
    unavailable = {"available": False, "reason": "Updated Auth account lookup or users.read permission required.", "results": []}
    base = urlsplit(settings.AUTH_ME_URL)
    suffix = "/auth/me/"
    if (not isinstance(token, str) or not token or any(char.isspace() for char in token)
            or base.scheme not in ("http", "https") or not base.netloc or not base.path.endswith(suffix)):
        return unavailable
    endpoint = urlunsplit((base.scheme, base.netloc, base.path[:-len(suffix)] + "/users/staff-accounts/", "", ""))
    body = {"identity": identity} if identity else {"q": q, "page": page, "exclude_ids": list(exclude_ids)}
    request = Request(endpoint, data=json.dumps(body).encode("utf-8"), method="POST",
                      headers={"Authorization": f"Bearer {token}", "Accept": "application/json", "Content-Type": "application/json"})
    try:
        with urlopen(request, timeout=settings.AUTH_REQUEST_TIMEOUT) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except (HTTPError, URLError, OSError, ValueError):
        return unavailable
    if not isinstance(payload, dict) or payload.get("schema_version") != 1:
        return unavailable
    rows, count = payload.get("results"), payload.get("count")
    if (not isinstance(rows, list) or len(rows) > 15 or not all(isinstance(row, dict) for row in rows)
            or type(count) is not int or count < len(rows) or payload.get("page") != page
            or payload.get("limit") != 15 or type(payload.get("has_next")) is not bool
            or payload["has_next"] != (page * 15 < count)
            or (identity and (count > 1 or any(str(row.get("id")) != identity for row in rows)))):
        return unavailable
    return {"available": True, "results": rows, "count": count, "page": page, "has_next": payload["has_next"]}


def complete_legacy_accounts(page):
    """Only use a complete single-page directory; never infer missing accounts."""
    if not page.get("available") or page.get("has_next") or len(page.get("results", [])) != page["total"]:
        return None
    rows = []
    seen = set()
    for row in page["results"]:
        try:
            stamp = parse_datetime(row["date_joined"])
        except (KeyError, TypeError, ValueError, OverflowError):
            return None
        identity = row.get("id")
        if not isinstance(identity, (str, int)) or identity in seen or stamp is None or timezone.is_naive(stamp):
            return None
        seen.add(identity)
        rows.append((row, stamp))
    return rows


def auth_statistics(token, start=None, end=None):
    # New dedicated endpoint prevents an older Auth server silently ignoring
    # a date query and returning an incorrect all-time registration count.
    reason = "Auth registration endpoint is not configured."
    legacy_allowed = False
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
            reason = "Auth registration endpoint returned an invalid response."
        except HTTPError as exc:
            legacy_allowed = exc.code in (404, 405)
            reason = ("Auth registration endpoint requires an updated service." if legacy_allowed else
                      "Auth registration endpoint denied access (users.read required)." if exc.code in (401, 403)
                      else "Auth registration endpoint returned HTTP " + str(exc.code) + ".")
        except (URLError, OSError, ValueError):
            reason = "Auth registration service could not be reached or decoded."
    page = auth_account_page(token)
    legacy = complete_legacy_accounts(page) if legacy_allowed and end is not None else None
    if legacy is not None:
        return {"total_registered_users": page["total"],
                "new_registrations": sum((start is None or stamp >= start) and stamp < end for _, stamp in legacy),
                "available": True, "reason": None,
                "new_registrations_reason": "Calculated from the complete Auth account directory; deleted accounts are not retained.",
                "registration_source": "complete_legacy_directory"}
    return {
        "total_registered_users": page["total"],
        "new_registrations": None,
        "available": page["available"],
        "reason": page.get("reason"),
        "new_registrations_reason": reason,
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
    except HTTPError as exc:
        if exc.code not in (404, 405):
            return unavailable
        legacy = complete_legacy_accounts(auth_account_page(token))
        if legacy is None:
            return unavailable
        if filters["scope"] == "registrations":
            legacy = [(row, stamp) for row, stamp in legacy if (start is None or stamp >= start) and stamp < end]
        scope_total = len(legacy)
        term = filters.get("q", "").casefold()
        if term:
            legacy = [(row, stamp) for row, stamp in legacy if any(
                term in str(row.get(key) or "").casefold() for key in ("email", "first_name", "last_name"))]
        for key, field in (("active", "is_active"), ("verified", "email_verified")):
            if filters.get(key):
                legacy = [(row, stamp) for row, stamp in legacy if row.get(field) is (filters[key] == "yes")]
        sort = filters.get("sort", "newest")
        legacy.sort(key=lambda item: (str(item[0].get("email") or "").casefold() if sort.startswith("email") else item[1],
                                      str(item[0]["id"])), reverse=sort in ("newest", "email_desc"))
        offset = (page - 1) * limit
        return {"available": True, "total": len(legacy), "scope_total": scope_total, "page": page, "limit": limit,
                "has_next": offset + limit < len(legacy), "end": end, "snapshot": filters["scope"] == "all",
                "results": [row for row, _ in legacy[offset:offset + limit]]}
    except (URLError, OSError, ValueError):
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
