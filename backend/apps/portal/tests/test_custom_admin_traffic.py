from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, ExcludedTrafficEvent, PortalStaff, WebsiteView
from apps.portal.statistics import non_public_statistics
from django.utils import timezone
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

    def test_staff_navigation_separate_from_public_and_admin(self):
        Category.objects.create(name_en="Jobs", slug="jobs")
        PortalStaff.objects.create(
            auth_user_id="staff-1", display_name="Staff One", is_active=True,
            permissions=["posts.create"], categories=["jobs"],
        )
        verified = {"roles": ["user"], "email_verified": True, "is_deletion_scheduled": False}
        self.client.force_authenticate(user=ExternalAuthUser("staff-1", verified))
        self.assertFalse(self.track("/staff").data["tracked"])
        self.track("/staff/edit-post/jobs/private-draft?secret=value", "second-device")
        self.track("/staff/website-statistics")
        staff = ExcludedTrafficEvent.objects.filter(source="custom_staff", kind="staff")
        self.assertEqual(staff.count(), 3)
        self.assertEqual(set(staff.values_list("path", flat=True)), {
            "/staff", "/staff/edit-post", "/staff/website-statistics",
        })
        self.assertEqual(WebsiteView.objects.count(), 0)
        self.assertEqual(self.client.get(reverse("admin-website-analytics"), {
            "type": "traffic-details", "source": "custom_staff", "kind": "staff",
        }).status_code, 403)
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        self.track("/admin")
        totals = traffic_totals()
        self.assertEqual(totals["custom_staff"], {"total_views": 3, "unique_staff_accounts": 1})
        self.assertEqual(totals["custom_admin"]["total_views"], 1)
        self.assertEqual(totals["website"]["public_views"], 0)
        self.assertEqual(totals["external_admin_unique_accounts"], 1)
        report = non_public_statistics(None, timezone.now())
        self.assertEqual(report["staff"]["total_views"], 3)
        self.assertEqual(report["staff"]["unique_staff_accounts"], 1)
        self.assertEqual(sum(row["views"] for row in report["admins"]["events_by_source"]), 1)
        response = self.client.get(reverse("admin-website-analytics"), {
            "type": "traffic-details", "source": "custom_staff", "kind": "staff",
        })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total"], 3)

    def test_staff_tracking_requires_current_verified_access(self):
        Category.objects.create(name_en="Jobs", slug="jobs")
        PortalStaff.objects.create(
            auth_user_id="staff-1", display_name="Staff One", is_active=True,
            permissions=["posts.create"], categories=["jobs"],
        )
        verified = {"roles": ["user"], "email_verified": True, "is_deletion_scheduled": False}
        self.track("/staff")
        for identity, data in (
            ("other", verified),
            ("staff-1", {**verified, "email_verified": False}),
            ("staff-1", {**verified, "is_deletion_scheduled": True}),
            ("staff-1", {**verified, "roles": ["admin"]}),
        ):
            self.client.force_authenticate(user=ExternalAuthUser(identity, data))
            self.track("/staff/submissions")
        PortalStaff.objects.filter(pk="staff-1").update(is_active=False)
        self.client.force_authenticate(user=ExternalAuthUser("staff-1", verified))
        self.track("/staff")
        self.assertFalse(ExcludedTrafficEvent.objects.exists())
        self.assertFalse(WebsiteView.objects.exists())
