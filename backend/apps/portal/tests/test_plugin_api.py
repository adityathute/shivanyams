from django.test import TestCase
from rest_framework.test import APIClient


class PluginApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.base = "/api/v1/portal/plugin/v1/"

    def test_health(self):
        response = self.client.get(self.base + "health/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["version"], "1.0.0")

    def test_read_only(self):
        self.assertEqual(self.client.post(self.base + "health/", {}).status_code, 405)

    def test_invalid_language(self):
        self.assertEqual(self.client.get(self.base + "latest/?lang=xx").status_code, 400)

    def test_invalid_page_size(self):
        self.assertEqual(self.client.get(self.base + "latest/?page_size=21").status_code, 400)

    def test_missing_post(self):
        self.assertEqual(self.client.get(self.base + "posts/jobs/nonexistent/").status_code, 404)
