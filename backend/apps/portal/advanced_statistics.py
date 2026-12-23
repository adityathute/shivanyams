"""Additional statistics using recorded public events and optional activity samples."""

from collections import Counter, defaultdict
from datetime import timedelta
from ipaddress import ip_address
from statistics import median

import maxminddb
from django.conf import settings
from django.db.models import Avg, Count, Max, Min, Q
from django.db.models.functions import TruncDate
from django.utils import timezone

from .models import (
    ExcludedTrafficEvent,
    PortalActivity,
    Post,
    PostDate,
    PostView,
    WebsiteView,
)
from .statistics_scope import scoped
from .visitor_analytics import browser_key

CATEGORIES = ("jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools")
GEO_LIMIT = 2000


def ratio(numerator, denominator):
    return round(numerator / denominator, 2) if denominator else None


def distributions(counts, name):
    return [{name: key, "views": count} for key, count in sorted(counts.items(), key=lambda item: (-item[1], item[0]))]


def retention(now, identities):
    """Rolling 24h/7d/30d, independent of selected dashboard period."""
    recent = WebsiteView.objects.filter(viewed_at__gte=now - timedelta(days=30), viewed_at__lt=now)
    windows = [set(), set(), set()]
    days = defaultdict(set)
    cutoffs = tuple(now - timedelta(days=n) for n in (1, 7, 30))
    daily = recent.annotate(day=TruncDate("viewed_at", tzinfo=timezone.get_current_timezone())).order_by().values(
        "browser_key", "visitor__visitor_id", "auth_user_id", "day",
    ).annotate(latest=Max("viewed_at"))
    for stored, raw, auth, day, stamp in daily.values_list(
        "browser_key", "visitor__visitor_id", "auth_user_id", "day", "latest",
    ).iterator(chunk_size=2000):
        key, _ = identities.identity(identities.web_browser(stored, raw, auth), auth)
        if not key:
            continue
        for cutoff, bucket in zip(cutoffs, windows, strict=True):
            if stamp >= cutoff:
                bucket.add(key)
        days[day].add(key)
    dau, wau, mau = map(len, windows)
    # Repeat-day activity is not cohort retention: do not label it as D7 return rate.
    repeats = Counter(key for keys in days.values() for key in keys)
    return {"dau": dau, "wau": wau, "mau": mau,
            "dau_mau_percent": ratio(dau * 100, mau),
            "wau_mau_percent": ratio(wau * 100, mau),
            "repeat_day_visitors_30d": sum(count > 1 for count in repeats.values()),
            "daily_unique": [{"day": day.isoformat(), "visitors": len(keys)} for day, keys in sorted(days.items())],
            "cohorts": cohort_retention(now, identities),
            "definition": "Rolling 24 hours, 7 days and 30 days ending at the dashboard cutoff. Repeat-day visitors visited on at least two local dates within 30 days."}


def cohort_retention(now, identities):
    """Exact-day returns for first-recorded cohorts in the last 60 complete local days."""
    local_today = timezone.localtime(now).replace(hour=0, minute=0, second=0, microsecond=0)
    cohort_start = local_today - timedelta(days=60)
    calendar = WebsiteView.objects.filter(viewed_at__lt=now)
    first_seen = {}
    rows = calendar.order_by().values("browser_key", "visitor__visitor_id", "auth_user_id").annotate(first=Min("viewed_at"))
    for row in rows.iterator(chunk_size=2000):
        key, _ = identities.identity(identities.web_browser(row["browser_key"], row["visitor__visitor_id"], row["auth_user_id"]), row["auth_user_id"])
        if key:
            first_seen[key] = min(first_seen.get(key, row["first"]), row["first"])
    cohorts = {key: timezone.localtime(stamp).date() for key, stamp in first_seen.items()
               if cohort_start <= stamp < local_today}
    offsets = (1, 7, 30)
    eligible = {offset: sum(day + timedelta(days=offset) < local_today.date() for day in cohorts.values()) for offset in offsets}
    returned = {offset: set() for offset in offsets}
    recent = calendar.filter(viewed_at__gte=cohort_start, viewed_at__lt=local_today)
    daily = recent.annotate(day=TruncDate("viewed_at", tzinfo=timezone.get_current_timezone())).order_by().values_list(
        "browser_key", "visitor__visitor_id", "auth_user_id", "day",
    ).distinct()
    for stored, raw, auth, day in daily.iterator(chunk_size=2000):
        key, _ = identities.identity(identities.web_browser(stored, raw, auth), auth)
        first = cohorts.get(key)
        if first is not None:
            offset = (day - first).days
            if offset in returned:
                returned[offset].add(key)
    return [{"day": offset, "eligible": eligible[offset], "returned": len(returned[offset]),
             "percentage": ratio(len(returned[offset]) * 100, eligible[offset])} for offset in offsets]


def geographic(web):
    """Approximate current database country/region lookup of existing IP snapshots."""
    countries, regions = Counter(), Counter()
    total = web.count()
    located = 0
    available = False
    # Bound expensive lookups; all remaining events are explicitly Unknown.
    groups = web.exclude(ip_address__isnull=True).order_by().values("ip_address").annotate(
        views=Count("pk"),
    ).order_by("-views", "ip_address")[:GEO_LIMIT]
    try:
        with maxminddb.open_database(settings.PORTAL_GEOIP_CITY_PATH) as reader:
            available = True
            for row in groups:
                try:
                    address = str(row["ip_address"])
                    if not ip_address(address).is_global:
                        continue
                    record = reader.get(address) or {}
                    country_record = record.get("country") or {}
                    country = country_record.get("iso_code")
                    if not isinstance(country, str) or len(country) != 2:
                        continue
                    # The local City database already includes translated place names.
                    country_name = (country_record.get("names") or {}).get("en") or country
                    subdivisions = record.get("subdivisions") or []
                    subdivision = subdivisions[0] if subdivisions else {}
                    region_code = subdivision.get("iso_code")
                    region_name = (subdivision.get("names") or {}).get("en")
                    if region_name:
                        region_label = f"{region_name}, {country_name}"
                    elif region_code:
                        region_label = f"{country_name} ({region_code}; state name unavailable)"
                    else:
                        region_label = f"{country_name} (region unknown)"
                    count = row["views"]
                    located += count
                    countries[country_name] += count
                    regions[region_label] += count
                except (ValueError, OSError, maxminddb.InvalidDatabaseError):
                    continue
    except (OSError, ValueError, maxminddb.InvalidDatabaseError):
        pass
    unknown = total - located
    if unknown:
        countries["Unknown"] = unknown
        regions["Unknown"] = unknown
    return {"available": available, "located_views": located, "unknown_views": unknown,
            "countries": distributions(countries, "country"), "regions": distributions(regions, "region"),
            "definition": "Approximate country/region names from current local GeoIP database (codes only when names are unavailable); at most 2,000 most frequent distinct IPs per report. Private, missing, unlocated and unprocessed addresses are Unknown. Counts are views, not people."}


def effective_dates(row):
    fmt = row["date_format"]
    if fmt == "range":
        first, last = row["start_date"], row["end_date"]
        return (first, last) if first and last and first <= last else (None, None)
    if fmt in ("revised", "revised_with_time"):
        return row["new_date"], row["new_date"]
    if fmt == "single":
        return row["date"], row["date"]
    return None, None


def category_activity(start, now, identities):
    posts = Post.objects.filter(status=Post.Status.PUBLISHED, is_active=True, published_at__lte=now)
    today = timezone.localtime(now).date()
    week = today + timedelta(days=7)
    groups = {category: {"category": category, "published": 0, "views": 0, "visitors": 0,
                         "quick_use": 0, "published_today": 0, "published_last_7_days": 0}
              for category in CATEGORIES}
    for category, published_at in posts.values_list("category__slug", "published_at").iterator(chunk_size=2000):
        if category not in groups:
            continue
        entry = groups[category]
        entry["published"] += 1
        day = timezone.localtime(published_at).date()
        entry["published_today"] += day == today
        entry["published_last_7_days"] += today - timedelta(days=6) <= day <= today
    events = scoped(PostView.objects.all(), start, now, "viewed_at")
    for row in events.order_by().values("post__category__slug").annotate(
        views=Count("pk"), quick_use=Count("pk", filter=Q(view_type="quick_use")),
    ):
        if row["post__category__slug"] in groups:
            groups[row["post__category__slug"]].update(views=row["views"], quick_use=row["quick_use"])
    visitor_keys = defaultdict(set)
    for category, raw, auth in events.order_by().values_list(
        "post__category__slug", "visitor__visitor_id", "auth_user_id",
    ).distinct().iterator(chunk_size=2000):
        visitor_keys[category].add(identities.identity(browser_key(raw), auth)[0])
    for category, keys in visitor_keys.items():
        if category in groups:
            groups[category]["visitors"] = len(keys)

    deadlines, exams, results, admit_exams = defaultdict(list), defaultdict(list), defaultdict(list), defaultdict(list)
    application_starts, admit_windows, admit_releases = defaultdict(list), defaultdict(list), defaultdict(list)
    records = PostDate.objects.filter(post__in=posts).values(
        "post_id", "post__category__slug", "date_type", "date_format", "date", "start_date", "end_date", "new_date",
    )
    for row in records.iterator(chunk_size=2000):
        first, last = effective_dates(row)
        if not first or not last:
            continue
        category, date_type, key = row["post__category__slug"], row["date_type"], row["post_id"]
        if category == "jobs" and date_type == "application_end":
            deadlines[key].append(last)
        if category == "jobs" and date_type == "application_start":
            application_starts[key].append(first)
        if category == "admit-cards" and date_type == "admit_card":
            admit_releases[key].append(first)
            if row["date_format"] == "range":
                admit_windows[key].append((first, last))
        if date_type in ("preliminary_exam", "main_exam", "other_exam", "exam_date"):
            if category == "exams":
                exams[key].append((first, last))
            elif category == "admit-cards":
                admit_exams[key].append((first, last))
        if category == "results" and date_type == "result":
            results[key].append((first, last))
    schedule = {
        "jobs_open_by_dates": sum(key in application_starts and min(application_starts[key]) <= today <= max(dates)
                                  for key, dates in deadlines.items()),
        "admit_release_today": sum(today in dates for dates in admit_releases.values()),
        "admit_download_window_today": sum(any(first <= today <= last for first, last in dates) for dates in admit_windows.values()),
        "admit_download_window_past": sum(max(last for _, last in dates) < today for dates in admit_windows.values()),
        "jobs_deadline_today": sum(max(dates) == today for dates in deadlines.values()),
        "jobs_deadline_next_7_days": sum(today < max(dates) <= week for dates in deadlines.values()),
        "jobs_closed_by_date": sum(max(dates) < today for dates in deadlines.values()),
        "exams_today": sum(any(first <= today <= last for first, last in dates) for dates in exams.values()),
        "exams_next_7_days": sum(any(first <= week and last > today for first, last in dates) for dates in exams.values()),
        "exams_past_last_recorded_date": sum(max(last for _, last in dates) < today for dates in exams.values()),
        "admit_exam_today": sum(any(first <= today <= last for first, last in dates) for dates in admit_exams.values()),
        "admit_exam_past": sum(max(last for _, last in dates) < today for dates in admit_exams.values()),
        "results_dated_today": sum(any(first <= today <= last for first, last in dates) for dates in results.values()),
        "results_dated_last_7_days": sum(any(first <= today and last >= today - timedelta(days=6) for first, last in dates) for dates in results.values()),
    }
    return {"categories": list(groups.values()), "schedule": schedule,
            "definition": "Current active published inventory, selected-period post events and distinct identities per category. Schedule counts use only explicit structured single/range/revised dates; not verification of real-world availability or completed exams."}


def measured_activity(start, now, queryset=None):
    samples = scoped(PortalActivity.objects.all() if queryset is None else queryset, start, now, "started_at")
    started_pages = samples.filter(kind="page")
    pages = started_pages.filter(elapsed_seconds__gt=0)
    page_starts = started_pages.count()
    session_groups = defaultdict(list)
    count = active_seconds = scroll_total = scroll_count = guide_count = guide_end = video_count = video_total = 0
    guide_active = guide_scroll_samples = 0
    for row in pages.order_by("started_at", "pk").values(
        "browser_key", "identity_key", "started_at", "elapsed_seconds", "active_seconds", "scroll_percent",
        "video_percent", "path", "ended",
    ).iterator(chunk_size=2000):
        count += 1
        elapsed = min(row["elapsed_seconds"], max(0, int((now - row["started_at"]).total_seconds())))
        active = min(row["active_seconds"], elapsed)
        active_seconds += active
        session_groups[(row["browser_key"], row["identity_key"])].append(
            (row["started_at"], row["started_at"] + timedelta(seconds=elapsed), active, row["ended"]),
        )
        scroll = row["scroll_percent"]
        if scroll is not None:
            scroll_count += 1
            scroll_total += scroll
        if row["path"].startswith("/guides/"):
            guide_count += 1
            guide_active += active
            guide_scroll_samples += scroll is not None
            guide_end += scroll is not None and scroll >= 90
        if row["video_percent"] is not None:
            video_count += 1
            video_total += row["video_percent"]
    sessions = completed = short = span = 0

    def finish(state):
        nonlocal sessions, completed, short, span
        first, last, views, active, all_ended = state
        sessions += 1
        span += (last - first).total_seconds()
        if all_ended and now - last >= timedelta(minutes=30):
            completed += 1
            short += views == 1 and active < 10

    for rows in session_groups.values():
        state = None
        for first, last, active, ended in rows:
            if state is None or first - state[1] >= timedelta(minutes=30):
                if state is not None:
                    finish(state)
                state = (first, last, 1, active, ended)
            else:
                state = (state[0], max(last, state[1]), state[2] + 1, state[3] + active, state[4] and ended)
        if state is not None:
            finish(state)
    # Top recorded content-level samples, rather than inventing completion events.
    guide_paths = list(pages.filter(path__startswith="/guides/").order_by().values("path").annotate(
        samples=Count("pk"), reached_90=Count("pk", filter=Q(scroll_percent__gte=90)),
    ).order_by("-samples", "path")[:20])
    video_paths = list(pages.filter(video_percent__isnull=False).order_by().values("path").annotate(
        samples=Count("pk"), average_watched=Avg("video_percent"),
    ).order_by("-samples", "path")[:20])
    for row in video_paths:
        row["average_watched"] = round(row["average_watched"], 2)
    scheme_paths = list(samples.filter(kind="scheme_click").order_by().values("path").annotate(
        clicks=Count("pk"),
    ).order_by("-clicks", "path")[:20])
    completed_guides = samples.filter(kind="guide_complete")
    embedded = samples.filter(kind="youtube_sample", video_percent__isnull=False)
    embedded_paths = list(embedded.order_by().values("path").annotate(
        samples=Count("pk"), average_watched=Avg("video_percent"),
    ).order_by("-samples", "path")[:20])
    for row in embedded_paths:
        row["average_watched"] = round(row["average_watched"], 2)
    guide_completion_paths = list(completed_guides.order_by().values("path").annotate(
        confirmations=Count("pk"),
    ).order_by("-confirmations", "path")[:20])
    embedded_average = embedded.aggregate(average=Avg("video_percent"))["average"]
    tools = list(samples.filter(kind="tool").order_by().values("tool_key").annotate(total=Count("pk")).order_by("-total", "tool_key"))
    return {"page_samples_received": page_starts, "page_samples_without_duration": page_starts - count,
            "measured_page_visits": count, "foreground_seconds": active_seconds,
            "average_engagement_seconds": ratio(active_seconds, count),
            "measured_sessions": sessions, "average_observed_session_seconds": ratio(span, sessions),
            "ended_sample_sessions": completed, "short_single_page_percent": ratio(short * 100, completed),
            "scroll_samples": scroll_count, "average_scroll_percent": ratio(scroll_total, scroll_count),
            "guide_samples": guide_count, "guide_scroll_samples": guide_scroll_samples, "guide_scroll_90_count": guide_end,
            "guide_average_engagement_seconds": ratio(guide_active, guide_count),
            "guide_scroll_90_percent": ratio(guide_end * 100, guide_scroll_samples),
            "video_samples": video_count, "average_native_video_watched_percent": ratio(video_total, video_count),
            "tool_runs": sum(row["total"] for row in tools), "tools": tools,
            "scheme_external_clicks": samples.filter(kind="scheme_click").count(),
            "guide_paths": guide_paths, "video_paths": video_paths, "scheme_paths": scheme_paths,
            "guide_completion_confirmations": completed_guides.count(), "guide_completion_paths": guide_completion_paths,
            "youtube_samples": embedded.count(), "youtube_average_coverage": round(embedded_average, 2) if embedded_average is not None else None,
            "youtube_paths": embedded_paths,
            "definition": "Optional client-reported measurements only, not all traffic. Foreground active time pauses after inactivity. Observed sessions group browser and account samples with 30-minute gaps; incomplete/period-truncated sessions are not an exact session ledger. Short single-page rate is measured only among ended sample sessions idle for at least 30 minutes, not a site-wide bounce rate. Guide scroll is a proxy; explicit mark-as-read confirmations are self-reported. Native playback uses HTML5 played ranges. YouTube coverage estimates foreground playback intervals via the player API; other embedded providers are not measured. Tool runs are successful output actions; scheme clicks are external link activations, not applications."}


def anomaly_report(now):
    """Transparent heuristic against seven complete calendar days, not fraud detection."""
    today = timezone.localtime(now).replace(hour=0, minute=0, second=0, microsecond=0)
    yesterday = today - timedelta(days=1)
    start = today - timedelta(days=8)
    tz = timezone.get_current_timezone()
    web = WebsiteView.objects.filter(viewed_at__gte=start, viewed_at__lt=today)
    counts = {row["day"]: row["total"] for row in web.annotate(day=TruncDate("viewed_at", tzinfo=tz))
              .order_by().values("day").annotate(total=Count("pk"))}
    baseline = median([counts.get((start + timedelta(days=day)).date(), 0) for day in range(7)])
    last = counts.get(yesterday.date(), 0)
    alerts = []
    if 0 < baseline < 10 and last == 0:
        alerts.append({"code": "no_public_views", "severity": "info", "message": "No public views were recorded yesterday despite a positive recent median. Low volume: check tracking or normal traffic variation; this is not a confirmed outage."})
    if baseline >= 10 and last >= baseline * 3:
        alerts.append({"code": "traffic_spike", "severity": "review", "message": "Yesterday's public views were at least 3× the prior seven-day median."})
    if baseline >= 10 and last <= baseline * 0.25:
        alerts.append({"code": "traffic_drop", "severity": "review", "message": "Yesterday's public views were at most 25% of the prior seven-day median."})
    excluded = ExcludedTrafficEvent.objects.filter(viewed_at__gte=yesterday, viewed_at__lt=today, source="website")
    bot = excluded.filter(kind__in=("search_bot", "ai_bot", "other_bot")).count()
    admin = excluded.filter(kind="admin").count()
    unknown = excluded.filter(kind="unknown").count()
    denominator = last + bot + admin + unknown
    if bot >= 20 and denominator and bot / denominator >= 0.5:
        alerts.append({"code": "bot_share", "severity": "review", "message": "At least half of yesterday's classified website tracking events were bot events."})
    if unknown >= 20 and denominator and unknown / denominator >= 0.25:
        alerts.append({"code": "unknown_share", "severity": "review", "message": "At least 25% of yesterday's classified website tracking events were unknown."})
    if admin >= 20 and denominator and admin / denominator >= 0.5:
        alerts.append({"code": "admin_share", "severity": "review", "message": "At least half of yesterday's classified website events were admin events; excluded from public totals."})
    today_views = WebsiteView.objects.filter(viewed_at__gte=today, viewed_at__lt=now).count()
    daily = [{"day": (start + timedelta(days=i)).date().isoformat(),
              "views": counts.get((start + timedelta(days=i)).date(), 0)} for i in range(8)]
    return {"alerts": alerts, "yesterday_views": last, "baseline_daily_median": baseline,
            "today_views": today_views, "daily_baseline": daily,
            "baseline_nonzero_days": sum(row["views"] > 0 for row in daily[:-1]),
            "yesterday_bot_events": bot, "yesterday_admin_events": admin, "yesterday_unknown_events": unknown,
            "definition": "Heuristic alerts for yesterday versus seven preceding complete days. Minimum sample thresholds avoid small-volume noise. No alert does not prove absence of abuse. IP classification coverage is reported separately."}


def advanced_statistics(start, now, identities):
    from apps.portal.network_statistics import anonymous_network_report
    web = scoped(WebsiteView.objects.all(), start, now, "viewed_at")
    operating_systems = list(web.order_by().values("operating_system").annotate(views=Count("pk")).order_by("-views", "operating_system"))
    return {"retention": retention(now, identities), "geography": geographic(web),
            "operating_systems": operating_systems, "category_activity": category_activity(start, now, identities),
            "activity": measured_activity(start, now), "anomalies": anomaly_report(now),
            "anonymous_networks": anonymous_network_report(web)}
