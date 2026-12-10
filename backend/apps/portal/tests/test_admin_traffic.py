from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import ExcludedTrafficEvent, WebsiteView
from apps.portal.traffic_statistics import traffic_totals


class AdminTrafficTests(TestCase):
    def test_django_admin_page_only(self):
        user = get_user_model().objects.create_superuser(
            username="local-admin", password="test-password",
        )
        self.client.force_login(user)
        response = self.client.get(reverse("admin:index"))
        self.assertEqual(response.status_code, 200)
        self.client.get(reverse("admin:index") + "?secret=not-stored")
        self.client.head(reverse("admin:index"))
        self.client.logout()
        self.client.get(reverse("admin:login"))
        rows = ExcludedTrafficEvent.objects.filter(source="admin_panel")
        self.assertEqual(rows.count(), 2)
        self.assertEqual(set(rows.values_list("path", flat=True)), {"admin:index"})
        self.assertEqual(traffic_totals()["admin_panel"], {
            "total_views": 2, "unique_local_admin_accounts": 1,
        })
        self.assertEqual(WebsiteView.objects.count(), 0)

    def test_external_admin_multiple_devices_and_logout(self):
        client = APIClient()
        url = reverse("track-website-view")
        client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        for browser in ("device-a", "device-b"):
            response = client.post(
                url, {"visitor_id": browser, "path": "/jobs"},
                format="json", HTTP_USER_AGENT="Mozilla/5.0",
            )
            self.assertFalse(response.data["tracked"])
        client.force_authenticate(user=None)
        response = client.post(
            url, {"visitor_id": "device-a", "path": "/jobs", "roles": ["admin"]},
            format="json", HTTP_USER_AGENT="Mozilla/5.0",
        )
        self.assertTrue(response.data["tracked"])
        web = traffic_totals()["website"]
        self.assertEqual(web["total_views"], 3)
        self.assertEqual(web["admin_unique_visitors"], 1)
        self.assertEqual(web["public_unique_visitors"], 1)

    def test_staff_and_superuser_classified_on_public_routes(self):
        client = APIClient()
        url = reverse("track-website-view")
        for flag in ("is_staff", "is_superuser"):
            user = ExternalAuthUser(flag, {})
            setattr(user, flag, True)
            client.force_authenticate(user=user)
            response = client.post(
                url, {"visitor_id": flag, "path": "/jobs"},
                format="json", HTTP_USER_AGENT="Mozilla/5.0",
            )
            self.assertFalse(response.data["tracked"])
        self.assertEqual(ExcludedTrafficEvent.objects.filter(kind="admin").count(), 2)
        self.assertEqual(WebsiteView.objects.count(), 0)
