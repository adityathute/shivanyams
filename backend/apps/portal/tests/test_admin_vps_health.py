"""Read-only VPS detail API: role boundary, configuration and saved evidence."""
import json
import tempfile
from datetime import timedelta
from pathlib import Path

from django.test import override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser


class AdminVpsHealthTests(APITestCase):
    def setUp(self):
        self.url = reverse("admin-vps-health")

    def admin(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))

    @override_settings(PORTAL_VPS_HEALTH_FILE="")
    def test_access_and_unconfigured_state(self):
        self.assertIn(self.client.get(self.url).status_code, (401, 403))
        self.client.force_authenticate(user=ExternalAuthUser("reader", {"roles": ["user"]}))
        self.assertEqual(self.client.get(self.url).status_code, 403)
        self.admin()
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertFalse(response.data["configured"])
        self.assertIsNone(response.data["snapshot"])
        self.assertEqual(self.client.post(self.url, {}).status_code, 405)

    def test_saved_stale_and_invalid_snapshot(self):
        self.admin()
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "health.json"
            with override_settings(PORTAL_VPS_HEALTH_FILE=str(path)):
                missing = self.client.get(self.url).data
                self.assertTrue(missing["configured"])
                self.assertIsNone(missing["snapshot"])
                data = {
                    "schema_version": 1, "checked_at": timezone.now().isoformat(),
                    "cpu_percent": 12.5, "ram_percent": 35, "disk_percent": 24,
                    "uptime_seconds": 90000, "api_status": "healthy", "api_ms": 5.2,
                    "database_status": "healthy", "private_extra": "never expose",
                }
                path.write_text(json.dumps(data), encoding="utf-8")
                response = self.client.get(self.url, {"filename": "ignored"})
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.data["snapshot"]["status"], "Healthy")
                self.assertNotIn("private_extra", response.data["snapshot"])
                self.assertNotIn(str(path), response.content.decode())
                data["checked_at"] = (timezone.now() - timedelta(seconds=181)).isoformat()
                path.write_text(json.dumps(data), encoding="utf-8")
                self.assertEqual(self.client.get(self.url).data["snapshot"]["status"], "Stale")
                path.write_text("{", encoding="utf-8")
                self.assertIsNone(self.client.get(self.url).data["snapshot"])
