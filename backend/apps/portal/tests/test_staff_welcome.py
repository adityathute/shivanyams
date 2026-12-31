from datetime import timedelta

from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import PortalStaff

VERIFIED = {"roles": ["user"], "email_verified": True, "is_deletion_scheduled": False}


class StaffWelcomeTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        PortalStaff.objects.create(auth_user_id="first", display_name="First Staff", is_active=True)
        PortalStaff.objects.create(auth_user_id="second", is_active=True)

    def login(self, identity="first", **changes):
        self.client.force_authenticate(user=ExternalAuthUser(identity, {**VERIFIED, **changes}))

    def pending(self):
        return self.client.get(reverse("staff-dashboard")).data["welcome_pending"]

    def acknowledge(self):
        return self.client.post(reverse("staff-welcome"), {}, format="json")

    def test_dashboard_read_does_not_complete_welcome(self):
        self.login()
        self.assertTrue(self.pending())
        self.assertTrue(self.pending())
        self.assertIsNone(PortalStaff.objects.get(pk="first").welcome_completed_at)

    def test_completion_is_persistent_and_idempotent(self):
        self.login()
        response = self.acknowledge()
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertFalse(response.data["welcome_pending"])
        first = PortalStaff.objects.get(pk="first").welcome_completed_at
        self.assertIsNotNone(first)
        self.client.force_authenticate(user=None)
        self.login()
        self.assertFalse(self.pending())
        self.assertEqual(self.acknowledge().status_code, 200)
        self.assertEqual(PortalStaff.objects.get(pk="first").welcome_completed_at, first)

    def test_other_account_is_independent_and_cannot_be_targeted(self):
        self.login()
        endpoint = reverse("staff-welcome")
        self.assertEqual(self.client.post(endpoint, {"auth_user_id": "second"}, format="json").status_code, 400)
        self.assertEqual(self.client.post(endpoint + "?auth_user_id=second", {}, format="json").status_code, 400)
        self.assertEqual(self.acknowledge().status_code, 200)
        self.login("second")
        self.assertTrue(self.pending())

    def test_reactivation_and_permission_changes_do_not_reset(self):
        self.login()
        self.assertEqual(self.acknowledge().status_code, 200)
        PortalStaff.objects.filter(pk="first").update(is_active=False)
        self.assertEqual(self.acknowledge().status_code, 403)
        PortalStaff.objects.filter(pk="first").update(is_active=True, permissions=["posts.create"])
        self.assertFalse(self.pending())

    def test_only_verified_active_staff_can_complete(self):
        self.assertIn(self.acknowledge().status_code, (401, 403))
        for identity, changes in (("unknown", {}), ("first", {"roles": ["admin"]}),
                                  ("first", {"email_verified": False}),
                                  ("first", {"is_deletion_scheduled": True})):
            self.login(identity, **changes)
            self.assertEqual(self.acknowledge().status_code, 403)
        self.assertIsNone(PortalStaff.objects.get(pk="first").welcome_completed_at)

    def test_shared_site_access_reports_welcome_without_dashboard_visit(self):
        self.login()
        endpoint = reverse("staff-access")
        response = self.client.get(endpoint)
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertEqual(response.data, {
            "available": True, "welcome_pending": True, "display_name": "First Staff",
            "role": "custom", "permissions": [], "categories": [],
        })
        self.assertIsNone(PortalStaff.objects.get(pk="first").welcome_completed_at)
        self.assertEqual(self.acknowledge().status_code, 200)
        self.assertFalse(self.client.get(endpoint).data["welcome_pending"])
        self.assertFalse(self.pending())

    def test_shared_site_access_does_not_reveal_ineligible_staff_welcome(self):
        endpoint = reverse("staff-access")
        self.assertIn(self.client.get(endpoint).status_code, (401, 403))
        for identity, changes in (("unknown", {}), ("first", {"roles": ["admin"]}),
                                  ("first", {"email_verified": False}),
                                  ("first", {"is_deletion_scheduled": True})):
            self.login(identity, **changes)
            self.assertEqual(self.client.get(endpoint).data, {
                "available": False, "welcome_pending": False,
            })
        self.login()
        PortalStaff.objects.filter(pk="first").update(is_active=False)
        self.assertEqual(self.client.get(endpoint).data, {
            "available": False, "welcome_pending": False,
        })


    def test_existing_staff_get_v140_welcome_once_without_resetting_original(self):
        original = timezone.now() - timedelta(days=20)
        PortalStaff.objects.filter(pk="first").update(welcome_completed_at=original)
        self.login()
        endpoint = reverse("staff-access")
        self.assertTrue(self.client.get(endpoint).data["welcome_pending"])
        self.assertTrue(self.pending())
        self.assertIsNone(PortalStaff.objects.get(pk="first").welcome_v140_completed_at)
        self.assertEqual(self.acknowledge().status_code, 200)
        staff = PortalStaff.objects.get(pk="first")
        self.assertEqual(staff.welcome_completed_at, original)
        release_completion = staff.welcome_v140_completed_at
        self.assertIsNotNone(release_completion)
        self.assertFalse(self.pending())
        self.assertFalse(self.client.get(endpoint).data["welcome_pending"])
        self.assertEqual(self.acknowledge().status_code, 200)
        self.client.force_authenticate(user=None)
        self.login()
        self.assertFalse(self.pending())
        staff.refresh_from_db()
        self.assertEqual(staff.welcome_v140_completed_at, release_completion)
        self.assertEqual(staff.welcome_completed_at, original)
        self.login("second")
        self.assertTrue(self.pending())

    def test_new_staff_acknowledges_onboarding_and_release_together(self):
        self.login()
        self.assertTrue(self.pending())
        self.assertEqual(self.acknowledge().status_code, 200)
        staff = PortalStaff.objects.get(pk="first")
        self.assertIsNotNone(staff.welcome_completed_at)
        self.assertEqual(staff.welcome_completed_at, staff.welcome_v140_completed_at)
        self.assertFalse(self.pending())
        self.assertFalse(self.client.get(reverse("staff-access")).data["welcome_pending"])

    def test_inactive_existing_staff_only_receives_release_after_eligible_access(self):
        original = timezone.now() - timedelta(days=10)
        PortalStaff.objects.filter(pk="first").update(welcome_completed_at=original, is_active=False)
        self.login()
        self.assertFalse(self.client.get(reverse("staff-access")).data["welcome_pending"])
        self.assertEqual(self.acknowledge().status_code, 403)
        self.assertIsNone(PortalStaff.objects.get(pk="first").welcome_v140_completed_at)
        PortalStaff.objects.filter(pk="first").update(is_active=True)
        self.assertTrue(self.pending())
        self.assertEqual(self.acknowledge().status_code, 200)
        PortalStaff.objects.filter(pk="first").update(is_active=False)
        PortalStaff.objects.filter(pk="first").update(is_active=True)
        self.assertFalse(self.pending())
        self.assertEqual(PortalStaff.objects.get(pk="first").welcome_completed_at, original)
