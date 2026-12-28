"""Admin-only all-time website event count and completed short and cached historical traffic buckets."""
from datetime import datetime, timedelta
from datetime import timezone as utc_timezone
from threading import Lock

from django.core.cache import cache
from django.db.models import Count
from django.db.models.functions import TruncMinute, TruncSecond
from django.utils import timezone
from rest_framework.response import Response

from .models import ExcludedTrafficEvent, WebsiteView
from .permissions import IsPortalAdmin
from .staff_dashboard import PrivateStaffView

CACHE_KEY = "portal:admin-live-website-views:v4"
HISTORY_CACHE_KEYS = {"1h": "portal:admin-live-history:1h:v1", "24h": "portal:admin-live-history:24h:v1"}
HISTORY_TTL = {"1h": 60, "24h": 300}
CACHE_SECONDS = 5
snapshot_lock = Lock()


def live_snapshot(now):
    # Use a common cutoff and twelve completed buckets. No identity lookups,
    # catalogue reads, audit runs, or external Auth statistics calls.
    end = datetime.fromtimestamp(int(now.timestamp()) // 5 * 5, tz=utc_timezone.utc)
    start = end - timedelta(seconds=300)
    recent_start = end - timedelta(seconds=60)
    minute_buckets = [0] * 5
    buckets = [0] * 12
    five_minute_buckets = [0] * 12
    # The lifetime counter includes the current incomplete interval, unlike the graph.
    public = WebsiteView.objects.filter(viewed_at__lt=now)
    excluded = ExcludedTrafficEvent.objects.filter(source="website", viewed_at__lt=now)
    for events in (public, excluded):
        seconds = events.filter(viewed_at__gte=start, viewed_at__lt=end).order_by().annotate(
            second=TruncSecond("viewed_at", tzinfo=utc_timezone.utc),
        ).values("second").annotate(total=Count("pk"))
        for row in seconds:
            offset = int((row["second"] - start).total_seconds())
            five_minute_buckets[offset // 25] += row["total"]
            minute = offset // 60
            if 0 <= minute < 5:
                minute_buckets[minute] += row["total"]
            index = int((row["second"] - recent_start).total_seconds()) // 5
            if 0 <= index < 12:
                buckets[index] += row["total"]
    return {"checked_at": end.isoformat(), "total_checked_at": now.isoformat(),
            "total": public.count() + excluded.count(),
            "buckets": buckets, "bucket_seconds": 5, "minute_buckets": minute_buckets,
            "five_minute_buckets": five_minute_buckets}


def history_snapshot(now, period):
    """Twelve real buckets; only completed minutes, with an explicit cutoff."""
    cadence = HISTORY_TTL[period]
    width = 300 if period == "1h" else 7200
    end = datetime.fromtimestamp(int(now.timestamp()) // cadence * cadence, tz=utc_timezone.utc)
    start = end - timedelta(seconds=12 * width)
    buckets = [0] * 12
    for events in (WebsiteView.objects.all(), ExcludedTrafficEvent.objects.filter(source="website")):
        minutes = events.filter(viewed_at__gte=start, viewed_at__lt=end).order_by().annotate(
            minute=TruncMinute("viewed_at", tzinfo=utc_timezone.utc),
        ).values("minute").annotate(total=Count("pk"))
        for row in minutes:
            index = int((row["minute"] - start).total_seconds()) // width
            buckets[index] += row["total"]
    return {"checked_at": end.isoformat(), "buckets": buckets, "bucket_seconds": width}


def cached_history(now, period):
    key = HISTORY_CACHE_KEYS[period]
    snapshot = cache.get(key)
    if snapshot is None:
        with snapshot_lock:
            snapshot = cache.get(key)
            if snapshot is None:
                snapshot = history_snapshot(now, period)
                cache.set(key, snapshot, HISTORY_TTL[period])
    return snapshot


class AdminLiveWebsiteViews(PrivateStaffView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request):
        snapshot = cache.get(CACHE_KEY)
        if snapshot is None:
            with snapshot_lock:
                snapshot = cache.get(CACHE_KEY)
                if snapshot is None:
                    snapshot = live_snapshot(timezone.now())
                    cache.set(CACHE_KEY, snapshot, CACHE_SECONDS)
        now = timezone.now()
        # Cache separately: no one-hour or one-day query on every five-second poll.
        return Response({**snapshot, "history": {
            period: cached_history(now, period) for period in HISTORY_CACHE_KEYS
        }})
