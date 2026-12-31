from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import AchievementRead, AchievementRecord, PortalStaff


class AchievementAccessTests(APITestCase):
    def setUp(self):
        self.staff = PortalStaff.objects.create(auth_user_id="staff", is_active=True, role="custom")
        self.client.force_authenticate(user=ExternalAuthUser("staff", {
            "roles": ["user"], "email_verified": True, "is_deletion_scheduled": False,
        }))
        self.shared = AchievementRecord.objects.create(scope="website", owner="", metric="example",
            threshold=1, measured_value=1, observed_at=timezone.now(), evidence="test")
        self.own = AchievementRecord.objects.create(scope="personal", owner="staff", metric="example",
            threshold=1, measured_value=1, observed_at=timezone.now(), evidence="test")

    def test_shared_scope_requires_statistics_permission(self):
        endpoint = reverse("achievements")
        self.assertEqual(self.client.get(endpoint, {"scope": "personal"}).status_code, 200)
        self.assertEqual(self.client.get(endpoint, {"scope": "website"}).status_code, 403)
        self.assertEqual(self.client.get(reverse("achievement-export"), {"scope": "team"}).status_code, 403)
        self.assertEqual(self.client.get(endpoint, {"scope": "personal", "owner": "other"}).status_code, 403)
        self.assertEqual(self.client.get(reverse("achievement-inbox")).data["scopes"], ("personal",))
        self.assertEqual(self.client.post(reverse("achievement-acknowledge"), {"ids": [self.shared.pk]}, format="json").status_code, 403)
        self.staff.permissions = ["statistics.website"]
        self.staff.save(update_fields=["permissions"])
        self.assertEqual(self.client.get(endpoint, {"scope": "website"}).status_code, 200)
        self.staff.permissions = []
        self.staff.save(update_fields=["permissions"])
        self.assertEqual(self.client.get(endpoint, {"scope": "website"}).status_code, 403)
        self.assertFalse(AchievementRead.objects.exists())

    def test_latest_unread_contains_full_certificate_record_even_when_history_is_filtered(self):
        from datetime import date
        self.own.measured_value = 25
        self.own.achieved_date = date(2026, 12, 10)
        self.own.tracking_start = date(2026, 12, 4)
        self.own.save(update_fields=["measured_value", "achieved_date", "tracking_start"])
        other = AchievementRecord.objects.create(scope="personal", owner="other", metric="example",
            threshold=2, measured_value=2, observed_at=timezone.now(), evidence="private")
        endpoint = reverse("achievements")
        response = self.client.get(endpoint, {"scope": "personal", "q": "no matching metric"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["history"], [])
        record = response.data["latest_unread"]
        self.assertEqual(record["id"], self.own.pk)
        self.assertNotEqual(record["id"], other.pk)
        self.assertEqual(record["measured_value"], 25)
        self.assertEqual(record["achieved_date"], self.own.achieved_date)
        self.assertEqual(record["tracking_start"], self.own.tracking_start)
        self.assertEqual(record["elapsed_days"], 6)
        self.assertEqual(record["evidence"], "test")
        self.assertFalse(record["historical"])
        self.assertFalse(AchievementRead.objects.exists())
        self.assertEqual(self.client.post(reverse("achievement-acknowledge"), {"ids": [self.own.pk]}, format="json").status_code, 200)
        self.assertIsNone(self.client.get(endpoint, {"scope": "personal"}).data["latest_unread"])
