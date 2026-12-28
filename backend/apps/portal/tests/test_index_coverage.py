# File Location: shivanyams/backend/apps/portal/tests/test_index_coverage.py
# References: existing SEO measurement model and admin API.
# Cleanup Status: Not Reviewed; coverage snapshot regression tests.
from datetime import datetime, timedelta
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import SeoMeasurement
from apps.portal.seo_metrics import COMMAND_COVERAGE_CACHE_KEY, cached_coverage


class IndexCoverageTests(APITestCase):
    def setUp(self):
        self.addCleanup(cache.delete, COMMAND_COVERAGE_CACHE_KEY)
        cache.delete(COMMAND_COVERAGE_CACHE_KEY)
        self.url = reverse("admin-seo-metrics", kwargs={"service": "index-coverage"})
        self.origin = "https://www.example.com"
        self.prop = "sc-domain:example.com"
        self.day = datetime.now(ZoneInfo("America/Los_Angeles")).date() - timedelta(days=2)
        self.data = {"property": self.prop, "report_date": self.day.isoformat(),
                     "indexed": 300, "not_indexed": 50}
        config = {"SEO_METRICS_SITE_URL": self.origin, "GOOGLE_SEARCH_CONSOLE_PROPERTY": self.prop}
        patcher = patch("apps.portal.seo_metrics.setting", side_effect=lambda name: config.get(name, ""))
        patcher.start()
        self.addCleanup(patcher.stop)

    def admin(self):
        self.client.force_authenticate(ExternalAuthUser("admin", {"roles": ["admin"]}))

    def test_permissions(self):
        self.assertIn(self.client.get(self.url).status_code, (401, 403))
        self.assertIn(self.client.post(self.url, self.data, format="json").status_code, (401, 403))
        self.client.force_authenticate(ExternalAuthUser("reader", {"roles": ["user"]}))
        self.assertEqual(self.client.post(self.url, self.data, format="json").status_code, 403)
        self.assertFalse(SeoMeasurement.objects.filter(service="index-coverage").exists())

    def test_save_and_cache(self):
        self.admin()
        self.assertIsNone(cached_coverage())
        response = self.client.post(self.url, self.data, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["report"]["indexed"], 300)
        self.assertEqual(response.data["report"]["source"], "manual-gsc")
        self.assertEqual(cached_coverage()["not_indexed"], 50)
        with patch("apps.portal.seo_metrics.coverage_state", side_effect=AssertionError("Cache miss")):
            self.assertEqual(cached_coverage()["indexed"], 300)
        self.assertEqual(self.client.get(self.url).data["report"]["report_date"], self.day.isoformat())

    def test_invalid_inputs_and_older_report(self):
        self.admin()
        self.assertEqual(self.client.post(self.url, self.data, format="json").status_code, 200)
        for changes in ({"indexed": True}, {"not_indexed": -1}, {"indexed": 1.5},
                        {"indexed": 2**31}, {"property": "sc-domain:other.com"},
                        {"report_date": "invalid"}, {"report_date": "9999-12-31"},
                        {"report_date": (self.day - timedelta(days=1)).isoformat()}):
            with self.subTest(changes=changes):
                self.assertEqual(self.client.post(self.url, self.data | changes, format="json").status_code, 400)
        self.assertEqual(cached_coverage()["indexed"], 300)

    def test_property_change_does_not_reuse_old_report(self):
        self.admin()
        self.assertEqual(self.client.post(self.url, self.data, format="json").status_code, 200)
        with patch("apps.portal.seo_metrics.coverage_property", return_value=self.origin + "/"):
            self.assertIsNone(self.client.get(self.url).data["report"])

    def test_import_preview_confirmation_and_previous_date(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        self.admin()
        def upload():
            return SimpleUploadedFile("Chart.csv", f"Date,Not indexed,Indexed\\n{self.day.isoformat()},50,300\\n".replace("\\n","\n").encode())
        preview = reverse("admin-seo-metrics", kwargs={"service": "index-coverage-preview"})
        commit = reverse("admin-seo-metrics", kwargs={"service": "index-coverage-import"})
        self.assertEqual(self.client.post(preview, {"report": upload()}, format="multipart").data["indexed"], 300)
        self.assertFalse(SeoMeasurement.objects.filter(service="index-coverage").exists())
        self.assertEqual(self.client.post(commit, {"report": upload()}, format="multipart").status_code, 400)
        response = self.client.post(commit, {"report": upload(), "confirmed": "true", "property": self.prop}, format="multipart")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["report"]["source"], "import-gsc")
        newer = self.data | {"report_date": (self.day + timedelta(days=1)).isoformat(), "indexed": 310}
        self.assertEqual(self.client.post(self.url, newer, format="json").data["previous"]["indexed"], 300)
        self.assertEqual(self.client.post(self.url, newer | {"indexed": 311}, format="json").data["previous"]["indexed"], 300)
