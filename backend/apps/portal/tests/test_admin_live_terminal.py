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

    def test_page_details_and_total_use_navigation_only(self):
        endpoint = reverse("admin-live-terminal-page")
        self.assertIn(self.client.get(endpoint, {"path": "/"}).status_code, (401, 403))
        self.client.force_authenticate(user=ExternalAuthUser("reader", {"roles": ["user"]}))
        self.assertEqual(self.client.get(endpoint, {"path": "/"}).status_code, 403)
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        visitor = WebsiteVisitor.objects.create(visitor_id="demo-reader")
        WebsiteView.objects.create(visitor=visitor, path="/", ip_address="192.0.2.1", referrer_url="https://www.google.com/")
        WebsiteView.objects.create(visitor=visitor, path="/", ip_address="192.0.2.1", referrer_url="")
        ExcludedTrafficEvent.objects.create(source="website", kind="search_bot", path="/")
        ExcludedTrafficEvent.objects.create(source="post", kind="search_bot", path="/")
        response = self.client.get(endpoint, {"path": "/"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_views"], 3)
        self.assertEqual(response.data["unique_ips"], 1)
        self.assertEqual(response.data["unique_visitors"], 1)
        self.assertEqual(response.data["registered_visitors"], 0)
        self.assertEqual(response.data["referrers"], [{"name": "Google", "views": 1}])
        stream = self.client.get(reverse("admin-live-terminal")).data
        self.assertEqual(stream["total"], 3)
        self.assertEqual([row["event_page_views"] for row in stream["rows"]], [3, 2, 1])
        self.assertEqual(self.client.get(endpoint, {"path": "/unrecorded"}).status_code, 404)

    def test_account_and_page_totals_are_separate_and_demo_not_tracked(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        visitor = WebsiteVisitor.objects.create(visitor_id=account_key("admin"), auth_user_id="admin")
        WebsiteView.objects.create(visitor=visitor, auth_user_id="admin", path="/guides")
        ExcludedTrafficEvent.objects.create(source="custom_admin", kind="admin", identity_key=account_key("admin"), path="/admin/achievements")
        result = self.client.get(reverse("admin-live-terminal")).data
        self.assertEqual(result["total"], 2)
        self.assertEqual(result["rows"][0]["total_views"], 1)
        self.assertEqual(result["rows"][0]["user_views"], 2)
        self.assertEqual(result["rows"][1]["event_user_views"], 1)
        before = ExcludedTrafficEvent.objects.count()
        self.client.post(reverse("track-website-view"), {"visitor_id": "demo-browser", "path": "/admin/live/demo"}, format="json")
        self.assertEqual(ExcludedTrafficEvent.objects.count(), before)

    def test_terminal_and_demo_routes_are_not_tracked(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        before = ExcludedTrafficEvent.objects.count()
        for path in ("/admin/live", "/admin/live/demo", "/admin/terminal"):
            response = self.client.post(reverse("track-website-view"), {"visitor_id": "test-browser", "path": path}, format="json")
            self.assertEqual(response.status_code, 200)
            self.assertFalse(response.data["tracked"])
        self.assertEqual(ExcludedTrafficEvent.objects.count(), before)

    def test_category_history_fills_beyond_mixed_window(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        endpoint = reverse("admin-live-terminal")
        ExcludedTrafficEvent.objects.bulk_create([
            ExcludedTrafficEvent(source="custom_staff", kind="staff", path="/staff/editor")
            for _ in range(35)
        ])
        visitor = WebsiteVisitor.objects.create(visitor_id="busy-public")
        WebsiteView.objects.bulk_create([WebsiteView(visitor=visitor, path="/") for _ in range(120)])
        mixed = self.client.get(endpoint).data
        self.assertEqual(len(mixed["rows"]), 100)
        self.assertEqual(mixed["total"], 155)
        history = self.client.get(endpoint, {"traffic": "staff"}).data
        self.assertEqual(len(history["rows"]), 35)
        self.assertTrue(all(row["traffic"] == "staff" for row in history["rows"]))
        self.assertTrue(all(row["total_views"] == 35 for row in history["rows"]))
        self.assertTrue(self.client.get(endpoint, {"traffic": "staff", "since": history["revision"]}).data["unchanged"])
        self.assertEqual(self.client.get(endpoint, {"traffic": "invalid"}).status_code, 400)
        self.assertEqual(len(self.client.get(endpoint, {"traffic": "registered"}).data["rows"]), 0)
