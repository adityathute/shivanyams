"""Opt-in, read-only SEO measurements. No user-supplied network destinations."""
from datetime import datetime, timedelta
from math import isfinite
from urllib.parse import quote, urlsplit
from zoneinfo import ZoneInfo

import requests
from decouple import config
from django.core.cache import cache
from rest_framework.response import Response
from rest_framework.views import APIView

from .permissions import IsPortalAdmin

GSC_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly"
CRUX_ENDPOINT = "https://chromeuxreport.googleapis.com/v1/records:queryRecord"
PSI_ENDPOINT = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed"


def setting(name):
    return config(name, default="").strip()


def enabled(name):
    return setting(name).lower() == "true"


def unavailable(reason):
    return {"available": False, "reason": reason}


def safe_origin():
    raw = setting("SEO_METRICS_SITE_URL").rstrip("/")
    try:
        parts = urlsplit(raw)
        if (parts.scheme == "https" and parts.hostname and not parts.username
                and not parts.password and not parts.path and not parts.query
                and not parts.fragment and parts.port in (None, 443)):
            return raw
    except ValueError:
        pass
    return ""


def number(value):
    if isinstance(value, bool):
        return None
    try:
        result = float(value)
        return result if isfinite(result) and result >= 0 else None
    except (TypeError, ValueError, OverflowError):
        return None


def checked_response(response):
    if not response.ok:
        return unavailable("Google API returned HTTP " + str(response.status_code) + ". Verify API access and quotas.")
    return None


def search_console(service, origin):
    if not enabled("GOOGLE_SEARCH_CONSOLE_ENABLED"):
        return unavailable("Search Console integration is disabled.")
    property_id = setting("GOOGLE_SEARCH_CONSOLE_PROPERTY")
    path = setting("GOOGLE_SEARCH_CONSOLE_CREDENTIALS")
    if not origin or not property_id or not path:
        return unavailable("Configure the site origin, Search Console property and read-only credentials.")
    if property_id.startswith("sc-domain:"):
        domain = property_id[len("sc-domain:"):].lower()
        host = urlsplit(origin).hostname or ""
        if not domain or not (host == domain or host.endswith("." + domain)):
            return unavailable("Search Console domain property does not match the configured origin.")
    elif property_id != origin + "/":
        return unavailable("Search Console URL-prefix property must match the configured HTTPS origin.")
    from google.auth.transport.requests import AuthorizedSession
    from google.oauth2.service_account import Credentials

    credentials = Credentials.from_service_account_file(path, scopes=[GSC_SCOPE])
    with AuthorizedSession(credentials, refresh_timeout=4, max_refresh_attempts=0) as session:
        if service == "inspection":
            response = session.post(
                "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
                json={"inspectionUrl": origin + "/", "siteUrl": property_id, "languageCode": "en"},
                timeout=(4, 12), max_allowed_time=20,
            )
            failure = checked_response(response)
            if failure:
                return failure
            result = response.json().get("inspectionResult", {}).get("indexStatusResult", {})
            if not result:
                return unavailable("Google returned no homepage index inspection data.")
            fields = ("verdict", "coverageState", "indexingState", "robotsTxtState", "lastCrawlTime", "googleCanonical", "userCanonical")
            return {"available": True, "url": origin + "/", "result": {key: result.get(key) for key in fields}}
        end = datetime.now(ZoneInfo("America/Los_Angeles")).date() - timedelta(days=3)
        start = end - timedelta(days=29)
        endpoint = "https://www.googleapis.com/webmasters/v3/sites/" + quote(property_id, safe="") + "/searchAnalytics/query"
        response = session.post(endpoint, json={
            "startDate": start.isoformat(), "endDate": end.isoformat(),
            "type": "web", "dataState": "final", "aggregationType": "byProperty",
        }, timeout=(4, 12), max_allowed_time=20)
        failure = checked_response(response)
        if failure:
            return failure
        rows = response.json().get("rows", [])
        if not isinstance(rows, list) or len(rows) != 1:
            return unavailable("No finalized aggregate Search Console row for the requested period.")
        metrics = {key: number(rows[0].get(key)) for key in ("clicks", "impressions", "ctr", "position")}
        return {
            "available": True, "property": property_id, "start": start.isoformat(),
            "end": end.isoformat(), "metrics": metrics,
        }


def crux(origin):
    if not enabled("GOOGLE_CRUX_ENABLED"):
        return unavailable("Chrome UX Report integration is disabled.")
    key = setting("GOOGLE_CRUX_API_KEY")
    if not origin or not key:
        return unavailable("Configure the site origin and Chrome UX Report API key.")
    names = {
        "lcp_ms": "largest_contentful_paint",
        "inp_ms": "interaction_to_next_paint",
        "cls": "cumulative_layout_shift",
        "ttfb_ms": "experimental_time_to_first_byte",
    }
    response = requests.post(
        CRUX_ENDPOINT, params={"key": key},
        json={"origin": origin, "formFactor": "PHONE", "metrics": list(names.values())},
        timeout=(4, 12), allow_redirects=False,
    )
    if response.status_code == 404:
        return unavailable("No eligible Chrome UX Report field data for this origin and device category.")
    failure = checked_response(response)
    if failure:
        return failure
    record = response.json().get("record", {})
    raw_metrics = record.get("metrics", {})
    if not raw_metrics:
        return unavailable("No field measurements returned.")
    return {
        "available": True, "origin": origin, "form_factor": "PHONE",
        "period": record.get("collectionPeriod"),
        "metrics": {label: number(raw_metrics.get(name, {}).get("percentiles", {}).get("p75")) for label, name in names.items()},
    }


def pagespeed(origin):
    if not enabled("GOOGLE_PAGESPEED_ENABLED"):
        return unavailable("PageSpeed Insights integration is disabled.")
    key = setting("GOOGLE_PAGESPEED_API_KEY")
    if not origin or not key:
        return unavailable("Configure the site origin and PageSpeed Insights API key.")
    response = requests.get(
        PSI_ENDPOINT, params={"key": key, "url": origin + "/", "strategy": "mobile", "category": ["performance", "accessibility", "seo"]},
        timeout=(4, 30), allow_redirects=False,
    )
    failure = checked_response(response)
    if failure:
        return failure
    result = response.json().get("lighthouseResult", {})
    if not result or result.get("runtimeError"):
        return unavailable("Lighthouse did not complete a valid analysis.")
    categories = result.get("categories", {})
    audits = result.get("audits", {})
    scores = {name: number(categories.get(name, {}).get("score")) for name in ("performance", "accessibility", "seo")}
    return {
        "available": True, "url": origin + "/", "strategy": "mobile",
        "fetch_time": result.get("fetchTime"),
        "scores": {name: round(value * 100) if value is not None else None for name, value in scores.items()},
        "metrics": {label: number(audits.get(name, {}).get("numericValue")) for label, name in {
            "lcp_ms": "largest-contentful-paint", "cls": "cumulative-layout-shift",
            "tbt_ms": "total-blocking-time", "speed_index_ms": "speed-index",
        }.items()},
    }


class AdminSeoMetrics(APIView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request, service):
        if service not in ("search-console", "inspection", "crux", "pagespeed"):
            return Response({"detail": "Unknown SEO metric."}, status=404)
        origin = safe_origin()
        cache_key = "portal:seo:v2:" + service + ":" + origin
        if not origin:
            payload = unavailable("Configure SEO_METRICS_SITE_URL as the canonical HTTPS origin.")
        else:
            flag = {"search-console": "GOOGLE_SEARCH_CONSOLE_ENABLED", "inspection": "GOOGLE_SEARCH_CONSOLE_ENABLED",
                    "crux": "GOOGLE_CRUX_ENABLED", "pagespeed": "GOOGLE_PAGESPEED_ENABLED"}[service]
            if not enabled(flag):
                payload = unavailable("This integration is disabled.")
            else:
                payload = cache.get(cache_key)
                if payload is None:
                    # Shared cache prevents repeated manual calls from consuming API quotas.
                    lock_key = cache_key + ":lock"
                    if not cache.add(lock_key, True, timeout=60):
                        payload = unavailable("A measurement request is already in progress.")
                    else:
                        try:
                            if service in ("search-console", "inspection"):
                                payload = search_console(service, origin)
                            elif service == "crux":
                                payload = crux(origin)
                            else:
                                payload = pagespeed(origin)
                            if payload.get("available"):
                                payload["retrieved_at"] = datetime.now(ZoneInfo("UTC")).isoformat()
                                cache.set(cache_key, payload, timeout=900)
                        except Exception:  # noqa: BLE001 - External failure must not leak keys or credential paths.
                            payload = unavailable("Google measurement unavailable. Check server configuration and API access.")
                        finally:
                            cache.delete(lock_key)
        response = Response(payload)
        response["Cache-Control"] = "private, no-store"
        return response
