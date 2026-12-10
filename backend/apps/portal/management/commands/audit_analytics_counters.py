import json

from django.core.management.base import BaseCommand
from django.db import connection, transaction

from apps.portal.counter_audit import counter_audit


class Command(BaseCommand):
    help = "Compare analytics counters without modifying any visitor or post data."

    def handle(self, *args, **options):
        # One consistent PostgreSQL snapshot, with writes forbidden by the database.
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
            report = counter_audit()
        self.stdout.write(json.dumps(report, indent=2))
