# File Location: shivanyams/backend/apps/portal/notification_schedule.py
# Repository baseline: cdd690f42453ddaf23e5e69a8c91b46f277a74e1
# Cleanup Status: Cleanup Pending
# Cleanup Info: Opt-in, externally triggered collection and PostgreSQL advisory locking.
"""Source monitoring state and non-overlapping collection."""

from contextlib import contextmanager
from datetime import timedelta

from django.db import connection
from django.utils import timezone

from apps.portal.data.notification_sources import SOURCES
from apps.portal.models import NotificationSourceState
from apps.portal.notification_controls import control_state, schedule_allowed

LOCK_KEY = 53484956414
MAX_BACKOFF_MINUTES = 1440


@contextmanager
def collection_lock():
    """Session-level PostgreSQL lock; do not hold a transaction during HTTP calls."""
    if connection.vendor != "postgresql":
        raise RuntimeError("Collection requires PostgreSQL advisory locking.")
    with connection.cursor() as cursor:
        cursor.execute("SELECT pg_try_advisory_lock(%s)", [LOCK_KEY])
        acquired = cursor.fetchone()[0]
    try:
        yield acquired
    finally:
        if acquired:
            with connection.cursor() as cursor:
                cursor.execute("SELECT pg_advisory_unlock(%s)", [LOCK_KEY])


def scheduled_enabled():
    return schedule_allowed() and control_state()["scheduled_enabled"]


def retry_minutes(interval, failures):
    return min(MAX_BACKOFF_MINUTES, interval * 2 ** min(failures, 5))


def source_status():
    states = NotificationSourceState.objects.in_bulk([source.key for source in SOURCES])
    rows = []
    for source in SOURCES:
        state = states.get(source.key)
        rows.append({
            "source_key": source.key, "name": source.name,
            "interval_minutes": source.interval_minutes,
            "status": state.status if state else "never_checked",
            "last_attempt_at": state.last_attempt_at if state else None,
            "last_success_at": state.last_success_at if state else None,
            "next_due_at": state.next_due_at if state else None,
            "consecutive_failures": state.consecutive_failures if state else 0,
            "candidate_count": state.candidate_count if state else 0,
            "last_error": state.last_error if state else "",
        })
    control = control_state()
    return {"scheduled_enabled": control["scheduled_enabled"], "sources": rows, "control": control}


def start_attempt(source, due_only):
    state, _ = NotificationSourceState.objects.get_or_create(source_key=source.key)
    now = timezone.now()
    if due_only and state.next_due_at and state.next_due_at > now:
        return None
    state.last_attempt_at = now
    state.status = "running"
    state.next_due_at = now + timedelta(minutes=source.interval_minutes)
    state.save(update_fields=["last_attempt_at", "status", "next_due_at"])
    return state


def finish_attempt(source, state, report):
    now = timezone.now()
    state.status = report["status"]
    state.candidate_count = report["created"] + report["existing"]
    state.last_error = report.get("error", "")[:100]
    if report["status"] in ("failed", "partial_failure"):
        state.consecutive_failures += 1
        interval = retry_minutes(source.interval_minutes, state.consecutive_failures)
    else:
        state.consecutive_failures = 0
        # Empty or truncated pages are not evidence of complete source coverage.
        if report["status"] == "candidates_found":
            state.last_success_at = now
        interval = source.interval_minutes
    state.next_due_at = now + timedelta(minutes=interval)
    state.save(update_fields=["status", "candidate_count", "last_error", "consecutive_failures",
                              "last_success_at", "next_due_at"])
