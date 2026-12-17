"""Run outside web requests on a scheduler; no external credentials required."""
from django.core.management.base import BaseCommand
from django.utils import timezone

from ...achievement_calculations import contribution_measurements, website_measurements
from ...achievement_external import (
    auth_service_measurements,
    optional_search_measurements,
)
from ...achievement_services import reconcile
from ...models import PortalStaff


class Command(BaseCommand):
    help = "Reconcile retained website, team and personal achievements."

    def handle(self, *args, **options):
        now = timezone.now()
        data = website_measurements(now)
        data.update(optional_search_measurements())
        data.update(auth_service_measurements())
        reconcile("website", "", data, now)
        reconcile("team", "", contribution_measurements(now), now)
        for owner in PortalStaff.objects.filter(is_active=True).values_list("pk", flat=True).iterator():
            reconcile("personal", owner, contribution_measurements(now, owner), now)
        self.stdout.write(self.style.SUCCESS("Achievement snapshots reconciled. Auth totals require a configured signed service or authorized admin refresh."))
