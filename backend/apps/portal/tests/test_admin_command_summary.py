from datetime import datetime, timedelta
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.admin_command_summary import CACHE_KEY
from apps.portal.admin_content_audit import REPORT_ORIGIN, REPORT_SERVICE
from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, ExcludedTrafficEvent, Post, SeoMeasurement, WebsiteView, WebsiteVisitor
from apps.portal.visitor_analytics import account_key, browser_key


class AdminCommandSummaryTests(APITestCase):
    def setUp(self):
        cache.delete(CACHE_KEY)
        self.addCleanup(cache.delete, CACHE_KEY)
        self.now = datetime(2026, 12, 27, 14, 0, tzinfo=ZoneInfo("Asia/Kolkata"))
        self.url = reverse("admin-command-summary")

    def admin(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))

    def view(self, raw, minutes, auth=""):
        key = browser_key(raw)
        visitor, _ = WebsiteVisitor.objects.get_or_create(visitor_id=account_key(auth) if auth else key)
        event = WebsiteView.objects.create(visitor=visitor, browser_key=key, auth_user_id=auth, path="/jobs")
        WebsiteView.objects.filter(pk=event.pk).update(viewed_at=self.now - timedelta(minutes=minutes))

    def test_permissions_even_when_cached(self):
        self.assertIn(self.client.get(self.url).status_code, (401, 403))
        self.admin()
        self.assertEqual(self.client.get(self.url).status_code, 200)
        self.client.force_authenticate(user=ExternalAuthUser("reader", {"roles": ["user"]}))
        self.assertEqual(self.client.get(self.url).status_code, 403)

    def test_public_summary_uses_canonical_identities_and_saved_audit(self):
        self.admin()
        self.view("first", 1500)
        self.view("first", 10, auth="user1")
        self.view("second", 2, auth="user1")
        self.view("third", 1)
        ExcludedTrafficEvent.objects.create(source="website", kind="search_bot", agent="googlebot")
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        Post.objects.create(category=category, owner_auth_id="admin", title_en="Draft", slug="draft")
        Post.objects.create(category=category, owner_auth_id="admin", title_en="Published", slug="published",
                            status=Post.Status.PUBLISHED, is_active=True, published_at=self.now)
        SeoMeasurement.objects.create(origin=REPORT_ORIGIN, service=REPORT_SERVICE, latest={
            "checked_at": self.now.isoformat(), "audit_version": "V8", "compared_published_posts": 1,
            "priorities": {"No flags": 1}, "rows": [{"not_for_dashboard": True}],
        })
        with patch("apps.portal.admin_command_summary.timezone.now", return_value=self.now):
            response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        data = response.data
        self.assertEqual(data["periods"]["today"], {"views": 3, "visitors": 2})
        self.assertEqual(data["periods"]["yesterday"], {"views": 1, "visitors": 1})
        self.assertEqual(data["periods"]["7"], {"views": 4, "visitors": 2})
        self.assertEqual(data["active_last_5_minutes"], 2)
        self.assertEqual(len(data["daily"]), 7)
        self.assertEqual(sum(row["views"] for row in data["daily"]), 4)
        self.assertEqual(data["inventory"], {"total": 2, "published": 1, "drafts": 1})
        self.assertEqual(data["audit"]["priorities"], {"No flags": 1})
        self.assertNotIn("rows", data["audit"])
