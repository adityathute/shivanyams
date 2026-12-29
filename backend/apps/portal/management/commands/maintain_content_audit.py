"""One bounded maintenance pass, suitable for an external scheduler."""
from django.core.management.base import BaseCommand, CommandError
from django.db import connection

from apps.portal.content_index import index_post, pending_index, obsolete_index
from apps.portal.incremental_audit import pending_posts, refresh_post

LOCK = 8312041202


class Command(BaseCommand):
    help = "Reconcile published fingerprints, then refresh bounded audit evidence."

    def add_arguments(self, parser):
        parser.add_argument("--index-limit", type=int, default=25)
        parser.add_argument("--audit-limit", type=int, default=5)

    def handle(self, *args, **options):
        index_limit, audit_limit = options["index_limit"], options["audit_limit"]
        if not 1 <= index_limit <= 100 or not 1 <= audit_limit <= 20:
            raise CommandError("Index limit 1–100; audit limit 1–20.")
        if connection.vendor != "postgresql":
            raise CommandError("Scheduled maintenance requires PostgreSQL advisory locking.")
        with connection.cursor() as cursor:
            cursor.execute("SELECT pg_try_advisory_lock(%s)", [LOCK])
            acquired = cursor.fetchone()[0]
        if not acquired:
            self.stdout.write("Skipped: maintenance already running.")
            return
        try:
            obsolete = list(obsolete_index().values_list("post_id", flat=True)[:index_limit])
            for pk in obsolete:
                index_post(pk)
            changed = list(pending_index().values_list("pk", flat=True)[:index_limit - len(obsolete)])
            for pk in changed:
                index_post(pk)
            remaining = pending_index().count() + obsolete_index().count()
            processed = 0
            if not remaining:
                for post in list(pending_posts().select_related("category")[:audit_limit]):
                    refresh_post(post)
                    processed += 1
            self.stdout.write(f"Reconciled: {len(obsolete) + len(changed)}; index pending: {remaining}; audit processed: {processed}; audit pending: {pending_posts().count()}")
        finally:
            with connection.cursor() as cursor:
                cursor.execute("SELECT pg_advisory_unlock(%s)", [LOCK])
