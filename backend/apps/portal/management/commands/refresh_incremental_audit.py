from django.core.management.base import BaseCommand, CommandError

from apps.portal.incremental_audit import pending_posts, refresh_post


class Command(BaseCommand):
    help = "Recalculate missing or affected bounded audit evidence without a full catalogue scan."

    def add_arguments(self, parser):
        parser.add_argument("--limit", type=int, default=10)

    def handle(self, *args, **options):
        limit = options["limit"]
        if not 1 <= limit <= 100:
            raise CommandError("--limit must be between 1 and 100.")
        count = 0
        for post in list(pending_posts().select_related("category")[:limit]):
            refresh_post(post)
            count += 1
        self.stdout.write(f"Processed: {count}; pending: {pending_posts().count()}")
