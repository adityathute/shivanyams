"""Exercise the actual PostgreSQL read-only audit command."""

import json
from io import StringIO
from unittest import skipUnless

from django.core.management import call_command
from django.db import connection
from django.test import TransactionTestCase


@skipUnless(connection.vendor == "postgresql", "PostgreSQL read-only snapshot required")
class StatisticsAuditCommandTests(TransactionTestCase):
    def test_command_runs_in_read_only_snapshot(self):
        output = StringIO()
        call_command("audit_admin_statistics", period="24h", strict=True, stdout=output)
        report = json.loads(output.getvalue())
        self.assertTrue(report["read_only"])
        self.assertEqual(report["record_checks"], 20)
        self.assertEqual(report["review_count"], 0)
        self.assertEqual(report["periods"][0]["period"], "24h")
        with connection.cursor() as cursor:
            cursor.execute("SHOW transaction_read_only")
            self.assertEqual(cursor.fetchone()[0], "off")
