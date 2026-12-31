# File Location: shivanyams/backend/apps/portal/seo_metrics.py
# References: existing Portal models and cached aggregate services.
# Cleanup Status: Not Reviewed; existing SEO service; invalidate saved dashboard report on success.
"""Opt-in, read-only SEO measurements. No user-supplied network destinations."""
from datetime import date, datetime, timedelta
from math import isfinite
from urllib.parse import quote, urlsplit
from zoneinfo import ZoneInfo

import requests
from decouple import config
from django.core.cache import cache
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .index_coverage_import import parse_index_coverage
from .models import SeoMeasurement
from .permissions import IsPortalAdmin

GSC_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly"
COMMAND_SEARCH_CACHE_KEY = "portal:admin-command-search:v2"
COMMAND_COVERAGE_CACHE_KEY = "portal:admin-command-coverage:v1"
COVERAGE_SERVICE = "index-coverage"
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


def coverage_property(origin):
    prop = setting("GOOGLE_SEARCH_CONSOLE_PROPERTY")
    host = urlsplit(origin).hostname if origin else None
    if not host:
        return ""
    if prop.startswith("sc-domain:"):
        domain = prop[len("sc-domain:"):].lower()
        return prop if domain and (host == domain or host.endswith("." + domain)) else ""
    return prop if prop == origin + "/" else ""


def coverage_state(origin, record=None):
    prop = coverage_property(origin)
    if not prop:
        return {"property": None, "report": None, "previous": None,
                "reason": "Configure the canonical SEO origin and matching Search Console property."}
    if record is None:
        record = SeoMeasurement.objects.filter(origin=origin, service=COVERAGE_SERVICE).first()
    latest = record.latest if record else {}
    def valid(value):
        return isinstance(value, dict) and value.get("property") == prop and value.get("source") in ("manual-gsc", "import-gsc") and value.get("scope") == "all-known-pages"
    report = latest if valid(latest) else None
    prior = record.previous if record else None
    previous = prior if report and valid(prior) and prior.get("report_date", "") < report["report_date"] else None
    return {"property": prop, "report": report, "previous": previous, "reason": ""}


def cached_coverage():
    cached = cache.get(COMMAND_COVERAGE_CACHE_KEY)
    if cached is not None:
        return cached["report"]
    report = coverage_state(safe_origin())["report"]
    cache.set(COMMAND_COVERAGE_CACHE_KEY, {"report": report}, 60)
    return report


def save_coverage(origin, data, source="manual-gsc"):
    prop = coverage_property(origin)
    if not prop:
        raise ValidationError("Configure a matching Search Console property first.")
    if not isinstance(data, dict) or set(data) != {"property", "report_date", "indexed", "not_indexed"}:
        raise ValidationError("Provide the property, report date and both exact counts.")
    if data["property"] != prop:
        raise ValidationError("Search Console property does not match the configured property.")
    try:
        report_date = date.fromisoformat(data["report_date"])
        if report_date.isoformat() != data["report_date"] or report_date > datetime.now(ZoneInfo("America/Los_Angeles")).date():
            raise ValueError
    except (ValueError, TypeError):
        raise ValidationError("Enter a valid report date, not a future date.")
    for field in ("indexed", "not_indexed"):
        if type(data[field]) is not int or not 0 <= data[field] <= 2**31 - 1:
            raise ValidationError("Counts must be nonnegative whole numbers.")
    now = timezone.now()
    with transaction.atomic():
        record, _ = SeoMeasurement.objects.select_for_update().get_or_create(origin=origin, service=COVERAGE_SERVICE)
        latest = record.latest if isinstance(record.latest, dict) else {}
        if latest.get("property") == prop and latest.get("report_date", "") > report_date.isoformat():
            raise ValidationError("An existing report has a newer date.")
        if latest.get("property") != prop:
            record.previous = {}
        elif latest.get("report_date", "") < report_date.isoformat():
            record.previous = latest
        record.latest = {"available": True, "source": source, "property": prop,
                         "scope": "all-known-pages", "report_date": report_date.isoformat(),
                         "indexed": data["indexed"], "not_indexed": data["not_indexed"],
                         "retrieved_at": now.isoformat()}
        record.attempted_at = now
        record.last_attempt = {"available": True, "reason": ""}
        record.save(update_fields=["latest", "previous", "attempted_at", "last_attempt", "updated_at"])
    cache.delete(COMMAND_COVERAGE_CACHE_KEY)
    return coverage_state(origin, record)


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
    if not origin:
        return unavailable("SEO_METRICS_SITE_URL is missing or invalid in the running backend.")
    if not property_id:
        return unavailable("GOOGLE_SEARCH_CONSOLE_PROPERTY is missing in the running backend.")
    if not path:
        return unavailable("GOOGLE_SEARCH_CONSOLE_CREDENTIALS is missing in the running backend.")
    from pathlib import Path
    try:
        if not Path(path).is_file():
            return unavailable("Search Console credential file is not accessible to the running backend.")
    except (OSError, ValueError):
        return unavailable("Search Console credential file is not accessible to the running backend.")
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
        if service == "search-pages":
            return search_page_report(session, endpoint, origin, property_id, start, end)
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



def search_page_report(session, endpoint, origin, property_id, start, end):
    """Bounded page-level report for two equal, non-overlapping finalized periods."""
    previous_start = start - timedelta(days=30)
    previous_end = start - timedelta(days=1)
    limit = 1000

    def fetch_period(lower, upper):
        response = session.post(endpoint, json={
            "startDate": lower.isoformat(), "endDate": upper.isoformat(),
            "type": "web", "dataState": "final", "dimensions": ["page"],
            "aggregationType": "auto", "rowLimit": limit,
            "dimensionFilterGroups": [{"filters": [{
                "dimension": "page", "operator": "contains", "expression": origin + "/",
            }]}],
        }, timeout=(4, 10), max_allowed_time=15)
        failure = checked_response(response)
        if failure:
            return failure
        rows = response.json().get("rows", [])
        if not isinstance(rows, list) or len(rows) > limit:
            return unavailable("Google returned an invalid page report.")
        result = {}
        for row in rows:
            if not isinstance(row, dict):
                return unavailable("Google returned an invalid page row.")
            keys = row.get("keys")
            if not isinstance(keys, list) or len(keys) != 1 or not isinstance(keys[0], str):
                return unavailable("Google returned an invalid page dimension.")
            url = keys[0]
            if not url.startswith(origin + "/") or len(url) > 2000:
                continue
            if url in result:
                return unavailable("Google returned duplicate page rows.")
            metrics = {key: number(row.get(key)) for key in ("clicks", "impressions", "ctr", "position")}
            if any(value is None for value in metrics.values()) or metrics["ctr"] > 1:
                return unavailable("Google returned invalid page metrics.")
            result[url] = metrics
        return {"available": True, "rows": result, "limit_reached": len(rows) == limit}

    current = fetch_period(start, end)
    if not current["available"]:
        return current
    previous = fetch_period(previous_start, previous_end)
    if not previous["available"]:
        return previous
    urls = set(current["rows"]) | set(previous["rows"])
    rows = [{"url": url, "current": current["rows"].get(url), "previous": previous["rows"].get(url)}
            for url in sorted(urls)]
    rows.sort(key=lambda row: (-(row["current"] or {}).get("clicks", 0),
                               -(row["current"] or {}).get("impressions", 0), row["url"]))
    return {
        "available": True, "property": property_id, "start": start.isoformat(), "end": end.isoformat(),
        "previous_start": previous_start.isoformat(), "previous_end": previous_end.isoformat(),
        "rows": rows, "row_limit": limit,
        "limit_reached": current["limit_reached"] or previous["limit_reached"],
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
        return {**unavailable("No eligible Chrome UX Report field data for this origin and device category."), "no_field_data": True}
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


def pagespeed(origin, strategy="mobile"):
    if not enabled("GOOGLE_PAGESPEED_ENABLED"):
        return unavailable("PageSpeed Insights integration is disabled.")
    key = setting("GOOGLE_PAGESPEED_API_KEY")
    if not origin or not key:
        return unavailable("Configure the site origin and PageSpeed Insights API key.")
    response = requests.get(
        PSI_ENDPOINT, params={"key": key, "url": origin + "/", "strategy": strategy, "category": ["performance", "accessibility", "seo"]},
        timeout=(4, 90), allow_redirects=False,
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
        "available": True, "url": origin + "/", "strategy": strategy,
        "fetch_time": result.get("fetchTime"),
        "scores": {name: round(value * 100) if value is not None else None for name, value in scores.items()},
        "metrics": {label: number(audits.get(name, {}).get("numericValue")) for label, name in {
            "lcp_ms": "largest-contentful-paint", "cls": "cumulative-layout-shift",
            "tbt_ms": "total-blocking-time", "speed_index_ms": "speed-index",
        }.items()},
    }


SERVICES = {
    "search-console": "GOOGLE_SEARCH_CONSOLE_ENABLED",
    "search-pages": "GOOGLE_SEARCH_CONSOLE_ENABLED",
    "inspection": "GOOGLE_SEARCH_CONSOLE_ENABLED",
    "crux": "GOOGLE_CRUX_ENABLED",
    "pagespeed": "GOOGLE_PAGESPEED_ENABLED",
    "pagespeed-desktop": "GOOGLE_PAGESPEED_ENABLED",
}
DAILY = timedelta(hours=24)
MANUAL_INTERVAL = timedelta(minutes=15)


def measurement_state(origin, service, record=None):
    if record is None:
        record = SeoMeasurement.objects.filter(origin=origin, service=service).first()
    configured = bool(origin and enabled(SERVICES[service]))
    latest = record.latest if record else {}
    attempt = record.last_attempt if record else {}
    attempted_at = record.attempted_at if record else None
    next_refresh = attempted_at + DAILY if attempted_at else None
    due = configured and (next_refresh is None or timezone.now() >= next_refresh)
    if not origin:
        reason = "Configure SEO_METRICS_SITE_URL as the canonical HTTPS origin."
    elif not configured:
        reason = "This integration is disabled."
    else:
        reason = attempt.get("reason", "")
    return {
        "available": bool(latest.get("available")),
        "report": latest or None,
        "previous": record.previous or None if record else None,
        "last_attempt": attempt or None,
        "attempted_at": attempted_at,
        "next_refresh": next_refresh if configured else None,
        "due": due,
        "configured": configured,
        "reason": reason,
        "refreshing": bool(origin and cache.get("portal:seo:v3:lock:" + service + ":" + origin)),
    }


def refresh_measurement(origin, service, manual=False):
    state = measurement_state(origin, service)
    if not state["configured"]:
        return state
    lock_key = "portal:seo:v3:lock:" + service + ":" + origin
    if not cache.add(lock_key, True, timeout=180):
        return measurement_state(origin, service)
    try:
        record, _ = SeoMeasurement.objects.get_or_create(origin=origin, service=service)
        now = timezone.now()
        interval = MANUAL_INTERVAL if manual and record.latest else timedelta(seconds=30) if manual else DAILY
        if record.attempted_at and now - record.attempted_at < interval:
            return measurement_state(origin, service, record)
        try:
            if service in ("search-console", "search-pages", "inspection"):
                payload = search_console(service, origin)
            elif service == "crux":
                payload = crux(origin)
            else:
                payload = pagespeed(origin, "desktop" if service == "pagespeed-desktop" else "mobile")
        except requests.exceptions.Timeout:
            payload = unavailable("Google measurement timed out. Previous report is retained.")
        except Exception:  # noqa: BLE001 - Never expose credential paths or API keys.
            payload = unavailable("Google measurement unavailable. Check server configuration and API access.")
        record.attempted_at = timezone.now()
        record.last_attempt = {"available": bool(payload.get("available")), "reason": payload.get("reason", ""),
                               "no_field_data": bool(payload.get("no_field_data"))}
        if payload.get("available"):
            payload["retrieved_at"] = record.attempted_at.isoformat()
            record.previous = record.latest
            record.latest = payload
        record.save(update_fields=["latest", "previous", "last_attempt", "attempted_at", "updated_at"])
        if service == "search-console" and payload.get("available"):
            cache.delete(COMMAND_SEARCH_CACHE_KEY)
    finally:
        cache.delete(lock_key)
    return measurement_state(origin, service, record)


class AdminSeoMetrics(APIView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request, service):
        origin = safe_origin()
        if service == "summary":
            records = {item.service: item for item in SeoMeasurement.objects.filter(origin=origin)}
            payload = {name: measurement_state(origin, name, records.get(name)) for name in SERVICES}
            payload[COVERAGE_SERVICE] = coverage_state(origin, records.get(COVERAGE_SERVICE))
        elif service == COVERAGE_SERVICE:
            payload = coverage_state(origin)
        elif service in SERVICES:
            payload = measurement_state(origin, service)
        else:
            return Response({"detail": "Unknown SEO metric."}, status=404)
        response = Response(payload)
        response["Cache-Control"] = "private, no-store"
        return response

    def post(self, request, service):
        if service in ("index-coverage-preview", "index-coverage-import"):
            import csv
            import zipfile
            origin = safe_origin()
            prop = coverage_property(origin)
            upload = request.FILES.get("report")
            if not prop or upload is None:
                raise ValidationError("Configure the property and choose a report file.")
            try:
                values = parse_index_coverage(upload)
            except ValueError as exc:
                raise ValidationError(str(exc) if type(exc) is ValueError else "Invalid report date or encoding.")
            except (TypeError, AttributeError, KeyError, OSError, RuntimeError, NotImplementedError, csv.Error, zipfile.BadZipFile, SyntaxError):
                raise ValidationError("Invalid report. Export an English All known pages ZIP, Chart.csv or Excel within 20 MB.")
            if service == "index-coverage-preview":
                result = {"property": prop, **values}
            else:
                if request.data.get("confirmed") != "true" or request.data.get("property") != prop:
                    raise ValidationError("Confirm the report property and All known pages scope.")
                result = save_coverage(origin, {"property": prop, **values}, source="import-gsc")
            response = Response(result)
            response["Cache-Control"] = "private, no-store"
            return response
        if service == COVERAGE_SERVICE:
            response = Response(save_coverage(safe_origin(), request.data))
            response["Cache-Control"] = "private, no-store"
            return response
        if service not in SERVICES:
            return Response({"detail": "Unknown SEO metric."}, status=404)
        if not isinstance(request.data, dict) or set(request.data) - {"manual"} or not isinstance(request.data.get("manual", False), bool):
            return Response({"detail": "Invalid refresh request."}, status=400)
        if service == "search-pages" and not request.data.get("manual", False):
            return Response({"detail": "Page reports require explicit manual refresh."}, status=400)
        response = Response(refresh_measurement(safe_origin(), service, request.data.get("manual", False)))
        response["Cache-Control"] = "private, no-store"
        return response
