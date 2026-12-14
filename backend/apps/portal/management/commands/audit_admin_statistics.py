import json

from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction

from apps.portal.statistics_audit import audit_statistics
from apps.portal.statistics_scope import PERIODS


class Command(BaseCommand):
    help = "Audit dashboard totals, record pagination and aggregate consistency without changing data."

    def add_arguments(self, parser):
        parser.add_argument("--period", choices=tuple(PERIODS), default="30")
        parser.add_argument("--all-periods", action="store_true")
        parser.add_argument("--strict", action="store_true", help="Exit nonzero if any checks need review.")

    def handle(self, *args, **options):
        periods = tuple(PERIODS) if options["all_periods"] else (options["period"],)
        if connection.vendor != "postgresql":
            raise CommandError("The audit requires PostgreSQL for its read-only repeatable-read snapshot.")
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
            report = audit_statistics(periods)
        self.stdout.write(json.dumps(report, indent=2))
        if options["strict"] and report["review_count"]:
            raise CommandError("Statistics audit found checks requiring review.")
