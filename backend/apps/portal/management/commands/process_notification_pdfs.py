"""Explicitly invoked PDF processing; never publishes or imports posts."""

import json
import shutil
from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.db.models import F, Q
from django.utils import timezone

from apps.portal.models import ContentNotification
from apps.portal.notification_documents import MAX_BATCH, process_document
from apps.portal.notification_schedule import collection_lock


class Command(BaseCommand):
    help = "Process at most three registered official PDF notices per manual invocation."

    def add_arguments(self, parser):
        parser.add_argument("--limit", type=int, default=1)
        parser.add_argument("--id", type=int)

    def handle(self, *args, **options):
        limit = options["limit"]
        if not 1 <= limit <= MAX_BATCH:
            raise CommandError("Limit must be between 1 and 3.")
        if not all(shutil.which(name) for name in ("pdfinfo", "pdftotext")):
            raise CommandError("Install Poppler pdfinfo and pdftotext before processing.")
        with collection_lock() as acquired:
            if not acquired:
                self.stdout.write("Another collection is running; skipped.")
                return
            rows = ContentNotification.objects.filter(document_type="pdf")
            if options["id"] is not None:
                rows = rows.filter(pk=options["id"])
                if not rows.exists():
                    raise CommandError("PDF notice not found.")
            else:
                # Explicit ID requests bypass cooldown for diagnosis.
                cutoff = timezone.now() - timedelta(hours=24)
                rows = rows.exclude(
                    Q(pdf_error__startswith="HTTP Error 404:") | Q(pdf_error__startswith="HTTP Error 410:"),
                    pdf_checked_at__gt=cutoff,
                )
            ids = list(rows.order_by(F("pdf_checked_at").asc(nulls_first=True), "pk")
                       .values_list("pk", flat=True)[:limit])
            reports = [process_document(notice_id) for notice_id in ids]
        self.stdout.write(json.dumps(reports, ensure_ascii=True, indent=2))
        if any(row["status"] in ("failed", "stale", "unavailable") for row in reports):
            raise CommandError("Some PDF notices could not be processed.")
