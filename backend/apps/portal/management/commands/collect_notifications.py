# File Location: shivanyams/backend/apps/portal/management/commands/collect_notifications.py
# Repository baseline: 6fff28ccd64380e827b3b17901a3d06ae88d77ad
# Cleanup Status: Cleanup Pending
# Cleanup Info: Explicit private inbox collection, no publication or scheduler.
"""Manually collect candidate links into the private admin inbox."""

import json

from django.core.management.base import BaseCommand, CommandError

from apps.portal.data.notification_sources import SOURCES, validate_sources
from apps.portal.notification_discovery import scan_source
from apps.portal.notification_inbox import record_candidate


class Command(BaseCommand):
    help = "Explicitly scan pilot sources and store candidates in the private notification inbox."

    def add_arguments(self, parser):
        parser.add_argument("--source", choices=[source.key for source in SOURCES], action="append")

    def handle(self, *args, **options):
        validate_sources()
        reports = []
        for source in SOURCES:
            if options["source"] and source.key not in options["source"]:
                continue
            result = scan_source(source)
            created = existing = rejected = 0
            for candidate in result["candidates"]:
                try:
                    if record_candidate(candidate):
                        created += 1
                    else:
                        existing += 1
                except ValueError:
                    rejected += 1
            reports.append({"source": source.key, "status": result["status"],
                            "created": created, "existing": existing, "rejected": rejected})
        self.stdout.write(json.dumps(reports, ensure_ascii=True, indent=2))
        if any(row["status"] == "failed" for row in reports):
            raise CommandError("One or more sources failed; successful candidates retained.")
