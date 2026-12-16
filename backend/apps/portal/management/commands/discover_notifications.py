# File Location: shivanyams/backend/apps/portal/management/commands/discover_notifications.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 0182bb48aea23aaaedddeb0e207992d1a624efb0
# Cleanup Status: Cleanup Pending
# Cleanup Info: Manual read-only discovery command; runtime verification pending. UI/SDK/CSS: 0.
"""Scan configured sources and print unverified notice candidates as JSON."""

import json
from dataclasses import asdict
from datetime import UTC, datetime

from django.core.management.base import BaseCommand, CommandError

from apps.portal.data.notification_sources import SOURCES, validate_sources
from apps.portal.notification_discovery import scan_source


class Command(BaseCommand):
    help = "Manually scan official source pages; report candidates only. No database writes."

    def add_arguments(self, parser):
        parser.add_argument("--source", choices=[source.key for source in SOURCES], action="append")

    def handle(self, *args, **options):
        validate_sources()
        selected = options["source"] or [source.key for source in SOURCES]
        reports = [scan_source(source) for source in SOURCES if source.key in selected]
        for report in reports:
            report["candidates"] = [asdict(candidate) for candidate in report["candidates"]]
        failed = sum(report["status"] == "failed" for report in reports)
        self.stdout.write(json.dumps({
            "scanned_at": datetime.now(UTC).isoformat(),
            "sources_checked": len(reports),
            "failed_sources": failed,
            "candidate_count": sum(len(report["candidates"]) for report in reports),
            "verified_posts": 0,
            "reports": reports,
        }, ensure_ascii=True, indent=2))
        if failed:
            raise CommandError(f"{failed} source(s) failed; partial report printed above.")
