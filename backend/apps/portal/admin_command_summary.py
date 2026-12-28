"""Small private dashboard snapshot; full analytics and manual audits stay separate."""
from datetime import timedelta
from zoneinfo import ZoneInfo

from django.core.cache import cache
from django.db.models import Count, Q
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework.response import Response

from .admin_content_audit import REPORT_ORIGIN, REPORT_SERVICE
from .models import Post, SeoMeasurement, WebsiteView
from .permissions import IsPortalAdmin
from .public_content import public_post_filter
from .staff_dashboard import PrivateStaffView
from .statistics_scope import period_bounds
from .visitor_analytics import VisitorAnalytics

CACHE_KEY = "portal:admin-command-summary:v1"
CACHE_SECONDS = 60
IST = ZoneInfo("Asia/Kolkata")


def command_summary(now):
    # Same canonical identity resolution as Statistics V2; never count IPs,
    # raw events, post events, or excluded traffic as website visitors.
    identities = VisitorAnalytics(upper=now)
    periods = {}
    for period in ("today", "yesterday", "7", "30"):
        lower, upper = period_bounds(period, now)
        events = WebsiteView.objects.filter(viewed_at__gte=lower, viewed_at__lt=upper)
        periods[period] = {"views": events.count(), "visitors": identities.event_identity_count(events)}
    today = now.astimezone(IST).date()
    first_day = today - timedelta(days=6)
    midnight, _ = period_bounds("today", now)
    daily_counts = dict(WebsiteView.objects.filter(
        viewed_at__gte=midnight - timedelta(days=6), viewed_at__lt=now,
    ).order_by().annotate(day=TruncDate("viewed_at", tzinfo=IST)).values("day").annotate(
        views=Count("pk"),
    ).values_list("day", "views"))
    daily = [{"day": day.isoformat(), "views": daily_counts.get(day, 0)}
             for day in (first_day + timedelta(days=i) for i in range(7))]
    inventory = Post.objects.aggregate(
        total=Count("pk"), published=Count("pk", filter=public_post_filter()),
        drafts=Count("pk", filter=Q(status=Post.Status.DRAFT)),
    )
    # Fetch only the saved compact audit metadata, never execute a new audit.
    saved = SeoMeasurement.objects.filter(origin=REPORT_ORIGIN, service=REPORT_SERVICE).values(
        "latest__checked_at", "latest__audit_version", "latest__compared_published_posts", "latest__priorities",
    ).first()
    audit = None
    if saved and isinstance(saved["latest__priorities"], dict):
        audit = {"checked_at": saved["latest__checked_at"], "version": saved["latest__audit_version"],
                 "compared": saved["latest__compared_published_posts"], "priorities": saved["latest__priorities"]}
    return {
        "checked_at": now.isoformat(), "timezone": "Asia/Kolkata", "inventory": inventory,
        "periods": periods, "daily": daily, "audit": audit,
        "active_last_5_minutes": identities.event_identity_count(WebsiteView.objects.filter(
            viewed_at__gte=now - timedelta(minutes=5), viewed_at__lt=now,
        )),
    }


class AdminCommandSummary(PrivateStaffView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request):
        # Admin authorization is enforced before consulting the aggregate cache.
        # No account-specific or visitor-level data is stored or returned.
        snapshot = cache.get(CACHE_KEY)
        if snapshot is None:
            snapshot = command_summary(timezone.now())
            cache.set(CACHE_KEY, snapshot, CACHE_SECONDS)
        return Response(snapshot)
