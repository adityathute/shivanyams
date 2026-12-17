"""Optional supervised low-frequency worker; never runs in public requests."""
import time

from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import close_old_connections, connection


class Command(BaseCommand):
    help = "Run achievement reconciliation once or periodically under a supervisor."

    def add_arguments(self, parser):
        parser.add_argument("--watch", action="store_true")
        parser.add_argument("--interval", type=int, default=3600)

    def handle(self, *args, **options):
        interval = options["interval"]
        if not 300 <= interval <= 86400:
            raise CommandError("Interval must be 300–86400 seconds.")
        if connection.vendor != "postgresql":
            raise CommandError("Worker requires PostgreSQL advisory locking.")
        while True:
            close_old_connections()
            acquired = False
            try:
                with connection.cursor() as cursor:
                    cursor.execute("SELECT pg_try_advisory_lock(%s)", [738192607])
                    acquired = cursor.fetchone()[0]
                if acquired:
                    call_command("rebuild_achievements", stdout=self.stdout)
            except Exception:
                self.stderr.write("Achievement reconciliation failed; check database and migration readiness.")
                if not options["watch"]:
                    raise
            finally:
                if acquired:
                    with connection.cursor() as cursor:
                        cursor.execute("SELECT pg_advisory_unlock(%s)", [738192607])
                close_old_connections()
            if not options["watch"]:
                return
            time.sleep(interval)
