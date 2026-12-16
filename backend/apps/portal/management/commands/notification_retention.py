"""Preview or explicitly prune old reviewed PDF evidence."""

import json

from django.core.management.base import BaseCommand

from apps.portal.notification_integrity import prune_evidence
from apps.portal.notification_schedule import collection_lock


class Command(BaseCommand):
    help = "Preview old PDF evidence cleanup; --apply clears only eligible evidence."

    def add_arguments(self, parser):
        parser.add_argument("--apply", action="store_true")

    def handle(self, *args, **options):
        with collection_lock() as acquired:
            if not acquired:
                self.stdout.write("Another collection is running; skipped.")
                return
            result = prune_evidence(apply=options["apply"])
        self.stdout.write(json.dumps(result, indent=2))
