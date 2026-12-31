"""Private, cached dashboard traffic aggregates; no per-event payload or synthetic counts."""
from datetime import timedelta
from math import ceil
from threading import Lock
from zoneinfo import ZoneInfo

from django.core.cache import cache
from django.db.models import Case, Count, IntegerField, Min, Q, Value, When
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .models import PostView, WebsiteView
from .permissions import IsPortalAdmin
from .staff_dashboard import PrivateStaffView
from .statistics_scope import period_bounds, scoped
from .visitor_analytics import VisitorAnalytics, browser_key

PERIODS = ("today", "yesterday", "7", "30", "90", "180", "365", "all")
IST = ZoneInfo("Asia/Kolkata")
CACHE_KEY = "portal:command-traffic:v1"
CACHE_SECONDS = 300
snapshot_lock = Lock()
COUNTS = ("views", "visitors", "registered", "anonymous", "registered_views", "anonymous_views", "post_views", "post_visitors")


def blank():
    return dict.fromkeys(COUNTS, 0)


def growth(current, previous):
    return round(100 * (current - previous) / previous, 1) if previous else None


def pair_fields(post):
    return ("visitor__visitor_id", "auth_user_id") if post else ("browser_key", "visitor__visitor_id", "auth_user_id")


def resolve(identities, row, post):
    raw, auth = row["visitor__visitor_id"], row["auth_user_id"]
    browser = browser_key(raw) if post else identities.web_browser(row["browser_key"], raw, auth)
    return identities.identity(browser, auth)[0]


def add_event(values, key, count, post):
    if post:
        values["post_views"] += count
    else:
        values["views"] += count
        values["registered_views" if key.startswith("user:") else "anonymous_views"] += count


def add_identity(values, key, post):
    if post:
        values["post_visitors"] += 1
    else:
        values["visitors"] += 1
        values["registered" if key.startswith("user:") else "anonymous"] += 1


def aggregate_windows(identities, windows):
    """One grouped scan per source for many exact windows; distinct identities
    use a bitmask so repeat views and cross-browser account merges count once."""
    values = [blank() for _ in windows]
    upper = max(end for _, end in windows)
    lower = None if any(start is None for start, _ in windows) else min(start for start, _ in windows)
    for post, model in ((False, WebsiteView), (True, PostView)):
        fields = pair_fields(post)
        annotations = {}
        for i, (start, end) in enumerate(windows):
            predicate = Q(viewed_at__lt=end)
            if start is not None:
                predicate &= Q(viewed_at__gte=start)
            annotations[f"w{i}"] = Count("pk", filter=predicate)
        pairs = scoped(model.objects.all(), lower, upper, "viewed_at").order_by().values(*fields).annotate(**annotations)
        masks = {}
        for row in pairs.iterator(chunk_size=2000):
            key = resolve(identities, row, post)
            mask = 0
            for i, value in enumerate(values):
                count = row[f"w{i}"]
                if count:
                    add_event(value, key, count, post)
                    mask |= 1 << i
            if mask:
                masks[key] = masks.get(key, 0) | mask
        for key, mask in masks.items():
            while mask:
                bit = mask & -mask
                add_identity(values[bit.bit_length() - 1], key, post)
                mask ^= bit
    return values


def table_snapshot(now, identities):
    bounds = {period: period_bounds(period, now) for period in PERIODS}
    # Yesterday drilldowns resolve ownership at yesterday's exclusive midnight,
    # not using logins from today. Other current periods share the report cutoff.
    result = {}
    for periods, resolver in (
        ([p for p in PERIODS if p != "yesterday"], identities),
        (["yesterday"], VisitorAnalytics(upper=bounds["yesterday"][1])),
    ):
        windows = []
        positions = {}
        for period in periods:
            lower, upper = bounds[period]
            current = len(windows)
            windows.append((lower, upper))
            previous = None
            if lower is not None:
                previous = len(windows)
                windows.append((lower - timedelta(days=1), upper - timedelta(days=1)) if period == "today"
                               else (lower - (upper - lower), lower))
            positions[period] = (current, previous)
        values = aggregate_windows(resolver, windows)
        for period, (current, previous) in positions.items():
            lower, upper = bounds[period]
            row = values[current]
            prior = values[previous] if previous is not None else None
            result[period] = {**row, "start": lower.isoformat() if lower else None, "end": upper.isoformat(),
                              "previous": prior,
                              "growth": {key: growth(row[key], prior[key]) if prior is not None else None for key in COUNTS},
                              "views_per_visitor": round(row["views"] / row["visitors"], 2) if row["visitors"] else None}
    return {"checked_at": now.isoformat(), "periods": result}


def month_start(stamp):
    return stamp.replace(day=1, hour=0, minute=0, second=0, microsecond=0)


def next_month(stamp):
    return stamp.replace(year=stamp.year + (stamp.month == 12), month=stamp.month % 12 + 1)


def chart_windows(period, now):
    end = now.astimezone(IST)
    lower, _ = period_bounds(period, end)
    if period in ("today", "yesterday"):
        lower = end.replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=6)
        unit = "day"
    elif period in ("7", "30"):
        unit = "day"
    elif period in ("90", "180"):
        unit = "week"
    elif period == "365":
        unit = "month"
    else:
        first = [model.objects.filter(viewed_at__lt=now).aggregate(first=Min("viewed_at"))["first"]
                 for model in (WebsiteView, PostView)]
        first = [value for value in first if value is not None]
        if not first:
            return "day", []
        lower = min(first).astimezone(IST)
        span = (end - lower).days
        unit = "day" if span <= 30 else "week" if span <= 180 else "month" if span <= 1460 else "year"
    windows = []
    cursor = lower
    stride = max(1, ceil((end.year - lower.year + 1) / 60))
    while cursor < end:
        if unit == "month":
            boundary = next_month(month_start(cursor))
        elif unit == "year":
            boundary = cursor.replace(year=cursor.year + stride, month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
        else:
            boundary = cursor + timedelta(days=7 if unit == "week" else 1)
        upper = min(boundary, end)
        windows.append((cursor, upper))
        cursor = upper
    return unit, windows


def chart_snapshot(period, now, identities):
    unit, windows = chart_windows(period, now)
    values = [blank() for _ in windows]
    if windows:
        bucket = Case(*(When(viewed_at__lt=end, then=Value(i)) for i, (_, end) in enumerate(windows)),
                      output_field=IntegerField())
        for post, model in ((False, WebsiteView), (True, PostView)):
            grouped = scoped(model.objects.all(), windows[0][0], windows[-1][1], "viewed_at").order_by().annotate(
                traffic_bucket=bucket,
            ).values("traffic_bucket", *pair_fields(post)).annotate(total=Count("pk"))
            seen = [set() for _ in windows]
            for row in grouped.iterator(chunk_size=2000):
                i = row["traffic_bucket"]
                key = resolve(identities, row, post)
                add_event(values[i], key, row["total"], post)
                if key not in seen[i]:
                    seen[i].add(key)
                    add_identity(values[i], key, post)
    selected_date = now.astimezone(IST).date() - timedelta(days=period == "yesterday")
    return {"unit": unit, "context": period in ("today", "yesterday"), "buckets": [
        {**value, "start": lower.isoformat(), "end": upper.isoformat(),
         "label": lower.strftime("%Y" if unit == "year" else "%b %y" if unit == "month" else "%d %b"),
         "highlight": period in ("today", "yesterday") and lower.date() == selected_date}
        for (lower, upper), value in zip(windows, values, strict=True)
    ]}


class AdminCommandTraffic(PrivateStaffView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request):
        params = request.query_params
        period = params.get("period", "7")
        if period not in PERIODS or set(params) - {"period"} or len(params.getlist("period")) > 1:
            raise ValidationError({"period": "Invalid traffic reporting period."})
        table = cache.get(CACHE_KEY)
        identities = None
        if table is None:
            with snapshot_lock:
                table = cache.get(CACHE_KEY)
                if table is None:
                    now = timezone.now()
                    identities = VisitorAnalytics(upper=now)
                    table = table_snapshot(now, identities)
                    cache.set(CACHE_KEY, table, CACHE_SECONDS)
        now = parse_datetime(table["checked_at"])
        chart_key = f"{CACHE_KEY}:chart:{period}:{table['checked_at']}"
        chart = cache.get(chart_key)
        if chart is None:
            with snapshot_lock:
                chart = cache.get(chart_key)
                if chart is None:
                    identities = identities or VisitorAnalytics(upper=now)
                    chart = chart_snapshot(period, now, identities)
                    cache.set(chart_key, chart, CACHE_SECONDS)
        return Response({**table, "period": period, "chart": chart})
