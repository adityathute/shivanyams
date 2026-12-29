from django.core.management.base import BaseCommand, CommandError
from django.db.models import F, Q

from apps.portal.content_index import index_post, published
from apps.portal.duplicate_content import AUDIT_VERSION


class Command(BaseCommand):
    help = "Index missing or changed published content in bounded batches."

    def add_arguments(self, parser):
        parser.add_argument("--limit", type=int, default=100)
        parser.add_argument("--post-id", type=int)

    def handle(self, *args, **options):
        limit = options["limit"]
        if not 1 <= limit <= 1000:
            raise CommandError("--limit must be between 1 and 1000.")
        if options["post_id"]:
            self.stdout.write(f"Updated: {int(index_post(options['post_id']))}")
            return
        candidates = published().filter(
            Q(contentindexrevision__isnull=True) |
            ~Q(contentindexrevision__revision=F("updated_at")) |
            ~Q(contentindexrevision__audit_version=AUDIT_VERSION)
        ).order_by("pk").values_list("pk", flat=True)[:limit]
        count = sum(index_post(pk) for pk in list(candidates))
        self.stdout.write(f"Updated: {count}")
