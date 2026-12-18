from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import AchievementRecord, AchievementRead, PortalStaff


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
