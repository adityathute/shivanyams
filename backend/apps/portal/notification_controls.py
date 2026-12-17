"""Admin controls and durable manual collection request."""
from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.portal.models import NotificationCollectionControl

CONTROL_PK = 1
ACTIVE = ("queued", "running")


def schedule_allowed():
    return bool(getattr(settings, "CONTENT_NOTIFICATION_SCHEDULE_ENABLED", False))


def control_state():
    row = NotificationCollectionControl.objects.filter(pk=CONTROL_PK).first()
    enabled = bool(row and row.automatic_enabled)
    return {
        "automatic_enabled": enabled,
        "schedule_allowed": schedule_allowed(),
        "scheduled_enabled": enabled and schedule_allowed(),
        "job_status": row.job_status if row else "idle",
        "requested_at": row.requested_at if row else None,
        "started_at": row.started_at if row else None,
        "finished_at": row.finished_at if row else None,
        "total_sources": row.total_sources if row else 0,
        "completed_sources": row.completed_sources if row else 0,
        "current_source": row.current_source if row else "",
        "reports": row.reports if row else [],
        "last_error": row.last_error if row else "",
    }


@transaction.atomic
def set_automatic(enabled):
    row, _ = NotificationCollectionControl.objects.get_or_create(pk=CONTROL_PK)
    row = NotificationCollectionControl.objects.select_for_update().get(pk=row.pk)
    row.automatic_enabled = enabled
    row.save(update_fields=["automatic_enabled"])


@transaction.atomic
def enqueue_manual():
    row, _ = NotificationCollectionControl.objects.get_or_create(pk=CONTROL_PK)
    row = NotificationCollectionControl.objects.select_for_update().get(pk=row.pk)
    if row.job_status in ACTIVE:
        return False
    row.job_status = "queued"
    row.requested_at = timezone.now()
    row.started_at = row.finished_at = None
    row.total_sources = row.completed_sources = 0
    row.current_source = row.last_error = ""
    row.reports = []
    row.save(update_fields=["job_status", "requested_at", "started_at", "finished_at",
                            "total_sources", "completed_sources", "current_source", "last_error", "reports"])
    return True
