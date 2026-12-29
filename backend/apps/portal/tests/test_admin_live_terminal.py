from django.urls import reverse
from rest_framework.test import APITestCase
from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import ExcludedTrafficEvent, WebsiteView, WebsiteVisitor
from apps.portal.visitor_analytics import account_key


class AdminLiveTerminalTests(APITestCase):
    def test_private_stream_counts_and_revision(self):
        endpoint = reverse("admin-live-terminal")
        self.assertIn(self.client.get(endpoint).status_code, (401, 403))
        self.client.force_authenticate(user=ExternalAuthUser("reader", {"roles": ["user"]}))
        self.assertEqual(self.client.get(endpoint).status_code, 403)
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        visitor = WebsiteVisitor.objects.create(visitor_id="example-browser")
        WebsiteView.objects.create(visitor=visitor, path="/", ip_address="192.0.2.1")
        first = self.client.get(endpoint)
        self.assertEqual(first.status_code, 200)
        self.assertIn("no-store", first["Cache-Control"])
        self.assertEqual(first.data["rows"][0]["page"], "Homepage")
        self.assertEqual(first.data["rows"][0]["user_views"], 1)
        self.assertEqual(first.data["rows"][0]["total_views"], 1)
        self.assertTrue(self.client.get(endpoint, {"since": first.data["revision"]}).data["unchanged"])
        WebsiteView.objects.create(visitor=visitor, path="/guides")
        ExcludedTrafficEvent.objects.create(source="website", kind="search_bot", agent="googlebot", path="/")
        ExcludedTrafficEvent.objects.create(source="post", kind="search_bot", path="/")
        ExcludedTrafficEvent.objects.create(source="custom_admin", kind="admin", identity_key=account_key("admin"), path="/admin/achievements")
        result = self.client.get(endpoint, {"since": first.data["revision"]}).data
        self.assertFalse(result["unchanged"])
        self.assertEqual(len(result["rows"]), 4)
        self.assertEqual(result["rows"][0]["page"], "Admin — Achievements")
        self.assertEqual(result["rows"][0]["user_views"], 1)
        bot = next(row for row in result["rows"] if row["traffic"] == "search_bot")
        self.assertIsNone(bot["user_views"])
        self.assertIsNone(bot["ip"])
        self.assertEqual(bot["total_views"], 2)
        self.assertEqual(next(row for row in result["rows"] if row["page"] == "Homepage" and row["traffic"] == "public")["user_views"], 2)
        before = ExcludedTrafficEvent.objects.count()
        self.client.post(reverse("track-website-view"), {"visitor_id":"admin-browser","path":"/admin/live"}, format="json")
        self.assertEqual(ExcludedTrafficEvent.objects.count(), before)
