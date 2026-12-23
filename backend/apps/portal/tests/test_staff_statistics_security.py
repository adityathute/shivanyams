"""Exercise real staff grants and administrator boundaries without mocks."""
from datetime import timedelta

from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import PortalStaff, WebsiteView, WebsiteVisitor


class StaffStatisticsSecurityTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.verified = {"roles": ["user"], "email_verified": True, "is_deletion_scheduled": False}
        self.staff = PortalStaff.objects.create(
            auth_user_id="stats-staff", display_name="Statistics Staff", role="custom",
            is_active=True, permissions=["statistics.website"], categories=[],
        )
        self.client.force_authenticate(user=ExternalAuthUser("stats-staff", self.verified))
        visitor = WebsiteVisitor.objects.create(visitor_id="stats-security-visitor")
        for _ in range(6):
            WebsiteView.objects.create(visitor=visitor, path="/jobs", browser="Private historical text",
                                       operating_system="HarmonyOS", device="mobile", language="en")
            WebsiteView.objects.create(visitor=visitor, path="/private/secret", browser="Chrome")
        WebsiteView.objects.all().update(viewed_at=timezone.now()-timedelta(minutes=1))

    def grant(self, permission):
        self.staff.permissions = [permission] if permission else []
        self.staff.save(update_fields=["permissions"])

    def test_real_levels_and_private_admin_routes(self):
        for level, permission in enumerate(("statistics.website", "statistics.website.standard",
                                            "statistics.website.advanced"), 1):
            self.grant(permission)
            with self.subTest(level=level):
                response = self.client.get(reverse("staff-website-statistics"), {"period": "all"})
                self.assertEqual(response.status_code, 200, response.data)
                self.assertEqual(response.data["statistics_level"], level)
                self.assertEqual(response.data["views"], 6)
                self.assertEqual(response.data["browsers"], [{"browser": "Unknown", "views": 6}])
                self.assertEqual(response.data["operating_systems"], [{"operating_system": "HarmonyOS", "views": 6}])
                self.assertEqual("standard" in response.data, level >= 2)
                self.assertEqual("advanced" in response.data, level >= 3)
                self.assertNotIn("cities", response.data["geography"])
                self.assertEqual(response["Cache-Control"], "private, no-store")
                for name, params in (
                    ("admin-statistics-records", {"metric": "website_views"}),
                    ("admin-visitor-profile", {"visitor_id": "user:" + "0"*64}),
                    ("admin-analytics-explorer", {"source": "network"}),
                    ("admin-statistics-auth-accounts", {}),
                ):
                    self.assertEqual(self.client.get(reverse(name), params).status_code, 403, name)
                explorer = reverse("staff-analytics-explorer")
                for params in (
                    {"source": "network", "group": "network"},
                    {"source": "audience", "group": "city"},
                    {"source": "sources", "group": "utm_campaign"},
                    {"source": "website", "group": "device", "visitor_id": "secret"},
                ):
                    self.assertIn(self.client.get(explorer, params).status_code, (400, 403))
                page = self.client.get(explorer, {"source": "website", "group": "page", "period": "all"})
                self.assertEqual(page.status_code, 403 if level == 1 else 200)
                if level >= 2:
                    self.assertEqual(page.data["results"], [{"key": "/jobs", "views": 6}])

    def test_revocation_unverified_and_inactive(self):
        urls = [reverse("staff-website-statistics"), reverse("staff-analytics-explorer")]
        self.grant(None)
        for url in urls:
            self.assertEqual(self.client.get(url).status_code, 403)
        self.grant("statistics.website.advanced")
        for data in ({**self.verified, "email_verified": False},
                     {**self.verified, "is_deletion_scheduled": True}):
            self.client.force_authenticate(user=ExternalAuthUser("stats-staff", data))
            for url in urls:
                self.assertEqual(self.client.get(url).status_code, 403)
        self.client.force_authenticate(user=ExternalAuthUser("stats-staff", self.verified))
        self.staff.is_active = False
        self.staff.save(update_fields=["is_active"])
        for url in urls:
            self.assertEqual(self.client.get(url).status_code, 403)
