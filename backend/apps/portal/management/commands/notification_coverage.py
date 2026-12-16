"""Read-only existing-post source mapping."""

import json

from django.core.management.base import BaseCommand

from apps.portal.notification_coverage import coverage_report


class Command(BaseCommand):
    help = "Audit source coverage for all eligible posts without fetching URLs or modifying data."

    def add_arguments(self, parser):
        parser.add_argument("--details", action="store_true")

    def handle(self, *args, **options):
        report = coverage_report()
        if not options["details"]:
            report.pop("posts")
        self.stdout.write(json.dumps(report, ensure_ascii=True, indent=2))
