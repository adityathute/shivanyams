"""Collect queued requests outside HTTP; optionally run automatic ticks."""
import json
import time
from io import StringIO

from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import close_old_connections, transaction
from django.utils import timezone

from apps.portal.data.notification_sources import SOURCES, validate_sources
from apps.portal.models import NotificationCollectionControl
from apps.portal.notification_controls import CONTROL_PK
from apps.portal.notification_discovery import MAX_OFFSET
from apps.portal.notification_schedule import collection_lock, scheduled_enabled


def scan_one(source):
    # The existing collector re-acquires the session lock on the same connection.
    report = {"source": source.key, "status": "candidates_found", "created": 0,
              "existing": 0, "rejected": 0, "pages": 0, "error": ""}
    offset = 0
    while True:
        output = StringIO()
        try:
            call_command("collect_notifications", source=[source.key], max_sources=1,
                         offset=offset, stdout=output)
        except CommandError:
            # Existing collector emits its structured report before raising.
            pass
        try:
            rows = json.loads(output.getvalue())
            if not isinstance(rows, list) or len(rows) != 1 or rows[0]["source"] != source.key:
                raise ValueError("Unexpected collection report")
            row = rows[0]
            for key in ("created", "existing", "rejected"):
                report[key] += row[key]
            report["pages"] += 1
            report["status"] = row["status"]
            report["error"] = row.get("error", "")
            report["diagnostic"] = row.get("diagnostic", "")
            next_offset = row.get("next_offset")
        except (ValueError, KeyError, TypeError):
            report.update(status="failed", error="Invalid collector response")
            break
        if row["status"] in ("failed", "partial_failure"):
            break
        if next_offset is None:
            if row["status"] == "truncated":
                report.update(status="partial_failure", error="Continuation limit reached")
            elif row["status"] == "no_candidates" and report["pages"] > 1:
                report.update(status="partial_failure", error="Source ordering may have changed")
            break
        if type(next_offset) is not int or not offset < next_offset <= MAX_OFFSET:
            report.update(status="partial_failure", error="Invalid continuation offset")
            break
        offset = next_offset
    return report


def run_manual():
    """Claim a durable request only while holding the shared collector lock."""
    with collection_lock() as acquired:
        if not acquired:
            return False
        with transaction.atomic():
            row = NotificationCollectionControl.objects.select_for_update().filter(pk=CONTROL_PK).first()
            if row is None or row.job_status not in ("queued", "running"):
                return False
            if row.job_status == "running":
                row.job_status = "failed"
                row.finished_at = timezone.now()
                row.current_source = ""
                row.last_error = "Previous worker interrupted; retry Fetch All Data."
                row.save(update_fields=["job_status", "finished_at", "current_source", "last_error"])
                return True
            row.job_status = "running"
            row.started_at = timezone.now()
            row.total_sources = len(SOURCES)
            row.save(update_fields=["job_status", "started_at", "total_sources"])
        reports = []
        try:
            validate_sources()
            for source in SOURCES:
                NotificationCollectionControl.objects.filter(pk=CONTROL_PK).update(current_source=source.name)
                reports.append(scan_one(source))
                NotificationCollectionControl.objects.filter(pk=CONTROL_PK).update(
                    reports=reports, completed_sources=len(reports))
            uncertain = any(item["status"] != "candidates_found" for item in reports)
            NotificationCollectionControl.objects.filter(pk=CONTROL_PK).update(
                job_status="partial" if uncertain else "completed", finished_at=timezone.now(), current_source="")
        except Exception:  # noqa: BLE001 - persist failure before re-raising
            NotificationCollectionControl.objects.filter(pk=CONTROL_PK).update(
                job_status="failed", finished_at=timezone.now(), current_source="",
                last_error="Collection interrupted. Check worker logs.")
            raise
        return True


class Command(BaseCommand):
    help = "Process queued notification requests; use --watch for a supervised worker."

    def add_arguments(self, parser):
        parser.add_argument("--watch", action="store_true")
        parser.add_argument("--poll-seconds", type=int, default=5)

    def handle(self, *args, **options):
        poll = options["poll_seconds"]
        if not 1 <= poll <= 60:
            raise CommandError("Poll seconds must be between 1 and 60.")
        next_tick = 0.0
        while True:
            close_old_connections()
            ran = run_manual()
            if not ran and time.monotonic() >= next_tick:
                next_tick = time.monotonic() + 60
                if scheduled_enabled():
                    try:
                        call_command("collect_notifications", due_only=True, max_sources=5)
                    except CommandError as exc:
                        self.stderr.write(str(exc))
            if not options["watch"]:
                return
            time.sleep(poll)
