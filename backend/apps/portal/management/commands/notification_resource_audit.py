"""Read-only notification storage and runtime prerequisite report."""

import json
import shutil

from decouple import config
from django.core.management.base import BaseCommand
from django.db import connection
from django.db.models import Count

from apps.portal.models import ContentNotification


class Command(BaseCommand):
    help = "Report notification storage and configured prerequisites without network calls."

    def handle(self, *args, **options):
        rows = ContentNotification.objects.all()
        report = {
            "notifications": rows.count(),
            "status_counts": dict(rows.order_by().values_list("status").annotate(total=Count("pk"))),
            "pdf_notices": rows.filter(document_type="pdf").count(),
            "stored_evidence_records": rows.exclude(pdf_evidence={}).count(),
            "pdf_errors": rows.exclude(pdf_error="").count(),
            "poppler_available": all(shutil.which(name) for name in ("pdfinfo", "pdftotext")),
            "ai_enabled": config("CONTENT_NOTIFICATION_AI_ENABLED", default=False, cast=bool),
            "ai_key_configured": bool(config("OPENAI_API_KEY", default="")),
            "ai_model_configured": bool(config("CONTENT_NOTIFICATION_AI_MODEL", default="")),
            "notification_table_bytes": None,
            "evidence_logical_bytes": None,
            "network_calls": False,
        }
        if connection.vendor == "postgresql":
            table = connection.ops.quote_name(ContentNotification._meta.db_table)
            with connection.cursor() as cursor:
                cursor.execute("SELECT pg_total_relation_size(%s::regclass)", [table])
                report["notification_table_bytes"] = cursor.fetchone()[0]
                cursor.execute(
                    "SELECT COALESCE(SUM(octet_length(pdf_evidence::text)), 0) FROM " + table,
                )
                report["evidence_logical_bytes"] = cursor.fetchone()[0]
        self.stdout.write(json.dumps(report, indent=2))
