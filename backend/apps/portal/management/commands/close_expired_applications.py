from django.core.management.base import BaseCommand

from apps.portal.application_expiry import close_expired_applications


class Command(BaseCommand):
    help = "Close published recruitment applications with confirmed expired deadlines."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true")

    def handle(self, *args, **options):
        count = close_expired_applications(dry_run=options["dry_run"])
        action = "Would close" if options["dry_run"] else "Closed"
        self.stdout.write(self.style.SUCCESS(f"{action} {count} applications."))
