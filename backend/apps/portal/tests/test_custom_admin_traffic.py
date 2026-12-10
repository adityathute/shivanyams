from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import ExcludedTrafficEvent, WebsiteView
from apps.portal.traffic_statistics import traffic_totals


class CustomAdminTrafficTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.url = reverse("track-website-view")

    def track(self, path, browser="browser"):
        return self.client.post(
            self.url, {"visitor_id": browser, "path": path},
            format="json", HTTP_USER_AGENT="Mozilla/5.0",
        )

    def test_admin_navigation_and_privacy(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        self.track("/admin/edit-post/jobs/private-draft?secret=value")
        self.track("/admin/statistics", "second-device")
        self.track("/jobs")
        rows = ExcludedTrafficEvent.objects.filter(source="custom_admin")
        self.assertEqual(rows.count(), 2)
        self.assertEqual(set(rows.values_list("path", flat=True)), {
            "/admin/edit-post", "/admin/statistics",
        })
        totals = traffic_totals()
        self.assertEqual(totals["custom_admin"]["total_views"], 2)
        self.assertEqual(totals["custom_admin"]["unique_admin_accounts"], 1)
        self.assertEqual(totals["external_admin_unique_accounts"], 1)
        self.assertEqual(totals["website"]["total_views"], 1)
        self.assertEqual(WebsiteView.objects.count(), 0)

    def test_non_admin_internal_routes_not_recorded(self):
        self.track("/admin/statistics")
        self.client.force_authenticate(user=ExternalAuthUser("member", {"roles": ["user"]}))
        self.track("/admin/statistics")
        self.track("/api/private")
        self.assertEqual(ExcludedTrafficEvent.objects.count(), 0)
        self.assertEqual(WebsiteView.objects.count(), 0)

    def test_admin_details_access(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        self.track("/admin")
        response = self.client.get(reverse("admin-website-analytics"), {
            "type": "traffic-details", "source": "custom_admin", "kind": "admin",
        })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total"], 1)
