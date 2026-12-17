"""Optional aggregate Google Search metrics using existing read-only SEO credentials."""
from datetime import datetime, timedelta
from urllib.parse import quote, urlsplit
from zoneinfo import ZoneInfo

from .achievement_calculations import measurement
from .seo_metrics import GSC_SCOPE, enabled, safe_origin, setting


def search_measurements():
    if not enabled("GOOGLE_SEARCH_CONSOLE_ENABLED"):
        return {}
    origin = safe_origin()
    prop = setting("GOOGLE_SEARCH_CONSOLE_PROPERTY")
    path = setting("GOOGLE_SEARCH_CONSOLE_CREDENTIALS")
    if not origin or not prop or not path:
        return {}
    host = urlsplit(origin).hostname or ""
    if prop.startswith("sc-domain:"):
        domain = prop[len("sc-domain:"):].lower()
        if not domain or not (host == domain or host.endswith("." + domain)):
            return {}
    elif prop != origin + "/":
        return {}
    from google.auth.transport.requests import AuthorizedSession
    from google.oauth2.service_account import Credentials

    end = datetime.now(ZoneInfo("America/Los_Angeles")).date() - timedelta(days=3)
    start = end - timedelta(days=29)
    endpoint = "https://www.googleapis.com/webmasters/v3/sites/" + quote(prop, safe="") + "/searchAnalytics/query"
    with AuthorizedSession(Credentials.from_service_account_file(path, scopes=[GSC_SCOPE]), refresh_timeout=4, max_refresh_attempts=0) as session:
        response = session.post(endpoint, json={
            "startDate": start.isoformat(), "endDate": end.isoformat(), "type": "web",
            "dataState": "final", "aggregationType": "byProperty", "dimensions": ["date"], "rowLimit": 30,
        }, timeout=(4, 12), max_allowed_time=20)
        if not response.ok:
            return {}
        rows = response.json().get("rows", [])
        if not isinstance(rows, list) or not rows or len(rows) > 30:
            return {}
        seen = set()
        clicks, impressions = [], []
        for row in rows:
            if not isinstance(row, dict) or not isinstance(row.get("keys"), list) or len(row["keys"]) != 1:
                return {}
            day = row["keys"][0]
            if not isinstance(day, str) or day in seen or not start.isoformat() <= day <= end.isoformat():
                return {}
            seen.add(day)
            for key, values in (("clicks", clicks), ("impressions", impressions)):
                value = row.get(key)
                if type(value) not in (int, float) or not 0 <= value <= 9223372036854775807 or int(value) != value:
                    return {}
                values.append(int(value))
        label = "Google Search Console finalized web property rows, " + start.isoformat() + " to " + end.isoformat() + " Pacific time; not lifetime totals."
        return {
            "gsc_clicks_30d": measurement(sum(clicks), label),
            "gsc_impressions_30d": measurement(sum(impressions), label),
            "gsc_clicks_day": measurement(max(clicks), label + " Maximum reported day."),
            "gsc_impressions_day": measurement(max(impressions), label + " Maximum reported day."),
        }


def optional_search_measurements():
    try:
        return search_measurements()
    except Exception:  # noqa: BLE001 - optional external integration must fail closed without leaking credentials.
        # Missing credentials, quota, malformed responses and network errors are not zero.
        return {}


def auth_service_measurements():
    """Read only signed aggregates from the configured Auth service."""
    import hashlib
    import hmac
    import json
    import time
    from urllib.parse import urlunsplit
    from urllib.request import Request

    from django.conf import settings
    from django.utils import timezone
    from django.utils.dateparse import parse_datetime

    from .authentication import urlopen

    secret = setting("ACHIEVEMENT_STATISTICS_SERVICE_SECRET")
    if len(secret) < 43:
        return {}
    base = urlsplit(settings.AUTH_ME_URL)
    suffix = "/auth/me/"
    if (base.scheme != "https" and not (base.scheme == "http" and base.hostname in ("localhost", "127.0.0.1", "auth-api", "shivanya-auth-api"))) or not base.hostname or base.username or base.password or base.query or base.fragment or not base.path.endswith(suffix):
        return {}
    stamp = str(int(time.time()))
    signature = hmac.new(secret.encode(), ("shivanyams:achievement-statistics:v1:" + stamp).encode(), hashlib.sha256).hexdigest()
    endpoint = urlunsplit((base.scheme, base.netloc, base.path[:-len(suffix)] + "/users/statistics/achievements/", "", ""))
    request = Request(endpoint, headers={"X-Achievement-Timestamp": stamp, "X-Achievement-Signature": signature, "Accept": "application/json"})
    try:
        with urlopen(request, timeout=settings.AUTH_REQUEST_TIMEOUT) as response:
            payload = json.loads(response.read(16384).decode("utf-8"))
        if not isinstance(payload, dict) or payload.get("schema_version") != 1:
            return {}
        observed = parse_datetime(payload.get("observed_at", ""))
        if observed is None or timezone.is_naive(observed) or abs((timezone.now() - observed).total_seconds()) > 120:
            return {}
        total = payload.get("total_registered_users")
        fields = {"registered_accounts": "total_registered_users", "registered_new_30d": "new_registrations",
                  "registered_verified": "verified_accounts", "registered_active": "active_accounts"}
        if type(total) is not int or not 0 <= total <= 9223372036854775807:
            return {}
        result = {}
        for key, field in fields.items():
            value = payload.get(field)
            if type(value) is not int or not 0 <= value <= total:
                return {}
            result[key] = measurement(value, "Authoritative retained Auth account aggregate from signed service endpoint.")
            result[key]["measured_at"] = observed.isoformat()
        return result
    except Exception:  # noqa: BLE001 - invalid external response must not stop local reconciliation.
        return {}
