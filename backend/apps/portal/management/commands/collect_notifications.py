# File Location: shivanyams/backend/apps/portal/management/commands/collect_notifications.py
# Repository baseline: cdd690f42453ddaf23e5e69a8c91b46f277a74e1
# Cleanup Status: Cleanup Pending
# Cleanup Info: Manual and due-only collection with persistent health and overlap protection.
"""Collect unverified candidates; never import or publish posts."""

import json

from django.core.management.base import BaseCommand, CommandError

from apps.portal.data.notification_sources import (
    GOVERNMENT_NOTIFICATION_CATEGORIES,
    SOURCES,
    validate_sources,
)
from apps.portal.models import NotificationSourceState
from apps.portal.notification_discovery import MAX_OFFSET, scan_source
from apps.portal.notification_inbox import record_candidate
from apps.portal.notification_schedule import (
    collection_lock,
    finish_attempt,
    scheduled_enabled,
    start_attempt,
)


class Command(BaseCommand):
    help = "Collect pilot notices manually or with an opt-in external scheduler."

    def add_arguments(self, parser):
        parser.add_argument("--source", choices=[source.key for source in SOURCES], action="append")
        parser.add_argument("--due-only", action="store_true")
        parser.add_argument("--government-only", action="store_true")
        parser.add_argument("--max-sources", type=int, default=5)
        parser.add_argument("--offset", type=int, default=0, help="Manual continuation within one source")

    def handle(self, *args, **options):
        if options["due_only"] and not scheduled_enabled():
            self.stdout.write("Scheduled collection is disabled.")
            return
        if not 1 <= options["max_sources"] <= 20:
            raise CommandError("Choose a source batch limit between 1 and 20.")
        if not 0 <= options["offset"] <= MAX_OFFSET:
            raise CommandError("Invalid candidate offset.")
        if options["offset"] and (options["due_only"] or len(options["source"] or []) != 1):
            raise CommandError("Continuation requires one explicit source and manual collection.")
        validate_sources()
        reports = []
        with collection_lock() as acquired:
            if not acquired:
                self.stdout.write("Another collection is running; skipped.")
                return
            sources = list(SOURCES)
            if options["due_only"]:
                states = NotificationSourceState.objects.in_bulk([source.key for source in sources])
                sources.sort(key=lambda source: (
                    bool(states.get(source.key) and states[source.key].last_attempt_at),
                    states[source.key].last_attempt_at if source.key in states else None,
                ))
            attempted = 0
            for source in sources:
                if options["government_only"] and not GOVERNMENT_NOTIFICATION_CATEGORIES.intersection(source.categories):
                    continue
                if options["source"] and source.key not in options["source"]:
                    continue
                if attempted >= options["max_sources"]:
                    break
                state = start_attempt(source, options["due_only"])
                if state is None:
                    reports.append({"source": source.key, "status": "not_due"})
                    continue
                attempted += 1
                result = scan_source(source, offset=options["offset"])
                created = existing = rejected = 0
                for candidate in result["candidates"]:
                    try:
                        if record_candidate(candidate):
                            created += 1
                        else:
                            existing += 1
                    except ValueError:
                        rejected += 1
                status = result["status"]
                if rejected and status != "failed":
                    status = "partial_failure"
                elif result["truncated"] and status == "candidates_found":
                    status = "truncated"
                report = {"source": source.key, "status": status, "created": created,
                          "existing": existing, "rejected": rejected, "error": result.get("error", ""),
                          "diagnostic": result.get("diagnostic", ""),
                          "filtered_irrelevant": result.get("filtered_irrelevant", 0),
                          "filtered_historical": result.get("filtered_historical", 0),
                          "offset": result.get("offset", options["offset"]),
                          "next_offset": result.get("next_offset")}
                finish_attempt(source, state, report)
                reports.append(report)
        self.stdout.write(json.dumps(reports, ensure_ascii=True, indent=2))
        if any(row["status"] in ("failed", "partial_failure") for row in reports):
            raise CommandError("One or more sources failed; successful candidates retained.")
