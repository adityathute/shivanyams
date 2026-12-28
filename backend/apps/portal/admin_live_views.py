"""Admin-only all-time website event count and completed five-second and rolling minute buckets."""
from datetime import datetime, timedelta, timezone as utc_timezone
from threading import Lock

from django.core.cache import cache
from django.db.models import Count
from django.db.models.functions import TruncSecond
from django.utils import timezone
from rest_framework.response import Response

from .models import ExcludedTrafficEvent, WebsiteView
from .permissions import IsPortalAdmin
from .staff_dashboard import PrivateStaffView

CACHE_KEY = "portal:admin-live-website-views:v2"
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
    public = WebsiteView.objects.filter(viewed_at__lt=end)
    excluded = ExcludedTrafficEvent.objects.filter(source="website", viewed_at__lt=end)
    for events in (public, excluded):
        seconds = events.filter(viewed_at__gte=start).order_by().annotate(
            second=TruncSecond("viewed_at", tzinfo=utc_timezone.utc),
        ).values("second").annotate(total=Count("pk"))
        for row in seconds:
            minute = int((row["second"] - start).total_seconds()) // 60
            if 0 <= minute < 5:
                minute_buckets[minute] += row["total"]
            index = int((row["second"] - recent_start).total_seconds()) // 5
            if 0 <= index < 12:
                buckets[index] += row["total"]
    return {"checked_at": end.isoformat(), "total": public.count() + excluded.count(),
            "buckets": buckets, "bucket_seconds": 5, "minute_buckets": minute_buckets}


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
        return Response(snapshot)
