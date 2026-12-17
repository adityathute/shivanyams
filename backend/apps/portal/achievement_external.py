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
    except Exception:
        # Missing credentials, quota, malformed responses and network errors are not zero.
        return {}
