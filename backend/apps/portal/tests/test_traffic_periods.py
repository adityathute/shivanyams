from datetime import timedelta

from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import ExcludedTrafficEvent, WebsiteView, WebsiteVisitor
from apps.portal.statistics import statistics_payload
from apps.portal.traffic_statistics import classified_traffic_details, traffic_totals
from apps.portal.visitor_analytics import account_key, browser_key


class TrafficPeriodTests(TestCase):
    def setUp(self):
        self.now = timezone.now()
        self.lower = self.now - timedelta(days=1)
        visitor = WebsiteVisitor.objects.create(visitor_id=browser_key("browser"))
        event = WebsiteView.objects.create(visitor=visitor, browser_key=visitor.visitor_id, path="/jobs")
        WebsiteView.objects.filter(pk=event.pk).update(viewed_at=self.lower)
        for stamp in (self.lower - timedelta(seconds=1), self.lower, self.now):
            event = ExcludedTrafficEvent.objects.create(
                source="website", kind="admin", identity_key=account_key("admin"),
            )
            ExcludedTrafficEvent.objects.filter(pk=event.pk).update(viewed_at=stamp)

    def test_period_bounds_and_consistency(self):
        data = traffic_totals(lower=self.lower, upper=self.now)
        self.assertEqual(data["website"]["total_views"], 2)
        self.assertEqual(data["website"]["public_views"], 1)
        self.assertEqual(data["website"]["admin_unique_visitors"], 1)
        self.assertEqual(data["combined_measurable_identities"], 2)
        self.assertEqual(statistics_payload("24h", now=self.now)["traffic"], data)

    def test_details_match_total(self):
        data = classified_traffic_details("website", "admin", lower=self.lower, upper=self.now)
        self.assertEqual(data["total"], 1)
        self.assertEqual(len(data["events"]), 1)
        self.assertEqual(data["events"][0]["identity_key"], account_key("admin"))

    def test_detail_pagination(self):
        data = classified_traffic_details("website", "admin", offset=1, limit=1)
        self.assertEqual(data["total"], 3)
        self.assertEqual(len(data["events"]), 1)

    def test_admin_api_permission_and_validation(self):
        client = APIClient()
        url = reverse("admin-website-analytics")
        self.assertIn(client.get(url, {"type": "traffic-details"}).status_code, (401, 403))
        client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        self.assertEqual(client.get(url, {"type": "traffic", "period": "invalid"}).status_code, 400)
        self.assertEqual(client.get(url, {"type": "traffic-details", "limit": 501}).status_code, 400)
        response = client.get(url, {"type": "traffic-details", "source": "website", "kind": "admin"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total"], 3)
