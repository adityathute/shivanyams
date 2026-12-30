"""One bounded maintenance pass, suitable for an external scheduler."""
from time import monotonic

from django.core.management.base import BaseCommand, CommandError
from django.db import connection

from apps.portal.content_index import (
    CandidateSignatures,
    index_post,
    obsolete_index,
    pending_index,
)
from apps.portal.incremental_audit import pending_posts, refresh_post

LOCK = 8312041202


class Command(BaseCommand):
    help = "Reconcile published fingerprints, then refresh bounded audit evidence."

    def add_arguments(self, parser):
        parser.add_argument("--index-limit", type=int, default=25)
        parser.add_argument("--audit-limit", type=int, default=5)
        parser.add_argument("--time-budget", type=int, default=60)

    def handle(self, *args, **options):
        index_limit, audit_limit = options["index_limit"], options["audit_limit"]
        if not 1 <= index_limit <= 100 or not 1 <= audit_limit <= 20:
            raise CommandError("Index limit 1–100; audit limit 1–20.")
        budget = options["time_budget"]
        if not 5 <= budget <= 240:
            raise CommandError("Time budget must be 5–240 seconds.")
        if connection.vendor != "postgresql":
            raise CommandError("Scheduled maintenance requires PostgreSQL advisory locking.")
        with connection.cursor() as cursor:
            cursor.execute("SELECT pg_try_advisory_lock(%s)", [LOCK])
            acquired = cursor.fetchone()[0]
        if not acquired:
            self.stdout.write("Skipped: maintenance already running.")
            return
        started = monotonic()
        deadline = started + budget
        reconciled = 0
        signature_cache = CandidateSignatures()
        try:
            obsolete = list(obsolete_index().values_list("post_id", flat=True)[:index_limit])
            for pk in obsolete:
                if monotonic() >= deadline:
                    break
                index_post(pk)
                reconciled += 1
            changed = list(pending_index().values_list("pk", flat=True)[:index_limit - len(obsolete)])
            for pk in changed:
                if monotonic() >= deadline:
                    break
                index_post(pk)
                reconciled += 1
            remaining = pending_index().count() + obsolete_index().count()
            processed = 0
            if not remaining:
                for post in list(pending_posts().select_related("category")[:audit_limit]):
                    if monotonic() >= deadline:
                        break
                    refresh_post(post, signature_cache=signature_cache)
                    processed += 1
            self.stdout.write(f"Reconciled: {reconciled}; index pending: {remaining}; audit processed: {processed}; audit pending: {pending_posts().count()}; elapsed: {monotonic() - started:.2f}s")
        finally:
            with connection.cursor() as cursor:
                cursor.execute("SELECT pg_advisory_unlock(%s)", [LOCK])
