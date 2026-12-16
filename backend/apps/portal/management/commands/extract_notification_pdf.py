# File Location: shivanyams/backend/apps/portal/management/commands/extract_notification_pdf.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: f06de449331710de887980db798797bf7902a8a8
# Cleanup Status: Cleanup Pending
# Cleanup Info: Explicit local extraction command; no writes to database. UI/SDK/CSS: 0.
"""Print unverified PDF evidence as JSON."""

import json

from django.core.management.base import BaseCommand, CommandError

from apps.portal.notification_pdf import ExtractionError, extract_pdf


class Command(BaseCommand):
    help = "Extract evidence from a local PDF using installed Poppler tools; no publication."

    def add_arguments(self, parser):
        parser.add_argument("pdf")

    def handle(self, *args, **options):
        try:
            report = extract_pdf(options["pdf"])
        except (ExtractionError, OSError) as exc:
            raise CommandError(str(exc)) from exc
        self.stdout.write(json.dumps(report, ensure_ascii=True, indent=2))
