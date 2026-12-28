from datetime import datetime, timedelta
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.admin_command_traffic import CACHE_KEY, PERIODS, chart_windows
from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import (
    Category,
    ExcludedTrafficEvent,
    Post,
    PostView,
    PostVisitor,
    WebsiteView,
    WebsiteVisitor,
)
from apps.portal.visitor_analytics import account_key, browser_key


class AdminCommandTrafficTests(APITestCase):
    def setUp(self):
        cache.delete(CACHE_KEY)
        self.now = datetime(2026, 12, 28, 14, tzinfo=ZoneInfo("Asia/Kolkata"))
        self.addCleanup(cache.delete_many, [CACHE_KEY, *[
            f"{CACHE_KEY}:chart:{period}:{self.now.isoformat()}" for period in PERIODS
        ]])
        self.url = reverse("admin-command-traffic")

    def admin(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))

    def event(self, browser, stamp, auth=""):
        key = browser_key(browser)
        visitor, _ = WebsiteVisitor.objects.get_or_create(visitor_id=account_key(auth) if auth else key)
        row = WebsiteView.objects.create(visitor=visitor, browser_key=key, auth_user_id=auth, path="/jobs")
        WebsiteView.objects.filter(pk=row.pk).update(viewed_at=stamp)

    def get_report(self, period="7"):
        with patch("apps.portal.admin_command_traffic.timezone.now", return_value=self.now):
            return self.client.get(self.url, {"period": period})

    def test_totals_growth_and_exact_record_scopes(self):
        self.admin()
        self.event("a", self.now - timedelta(days=1, hours=1))
        self.event("a", self.now - timedelta(minutes=10), "user1")
        self.event("a", self.now - timedelta(minutes=5))
        self.event("b", self.now - timedelta(minutes=1))
        self.event("old", self.now - timedelta(days=1) + timedelta(hours=1))
        self.event("earlier", self.now - timedelta(days=80))
        ExcludedTrafficEvent.objects.create(source="website", kind="search_bot", agent="googlebot")
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        post = Post.objects.create(category=category, owner_auth_id="admin", title_en="Job", slug="job")
        visitor = PostVisitor.objects.create(post=post, visitor_id="post-browser")
        for _ in range(2):
            event = PostView.objects.create(post=post, visitor=visitor)
            PostView.objects.filter(pk=event.pk).update(viewed_at=self.now - timedelta(minutes=2))
        response = self.get_report("today")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertIn("no-store", response["Cache-Control"])
        data = response.data
        today = data["periods"]["today"]
        self.assertEqual((today["views"], today["visitors"], today["registered"], today["anonymous"]), (3, 2, 1, 1))
        self.assertEqual((today["registered_views"], today["anonymous_views"]), (2, 1))
        self.assertEqual((today["post_views"], today["post_visitors"]), (2, 1))
        self.assertEqual(today["views_per_visitor"], 1.5)
        self.assertEqual(today["previous"]["views"], 1)
        self.assertEqual(today["growth"]["views"], 200)
        self.assertEqual(data["periods"]["yesterday"]["registered_views"], 0)
        self.assertEqual(data["periods"]["90"]["views"], 6)
        self.assertIsNone(data["periods"]["all"]["growth"]["views"])
        self.assertEqual(len(data["chart"]["buckets"]), 7)
        self.assertTrue(data["chart"]["buckets"][-1]["highlight"])
        with patch("apps.portal.statistics_records.timezone.now", return_value=self.now):
            for key, count in (("registered", 2), ("anonymous", 1)):
                detail = self.client.get(reverse("admin-statistics-records"), {
                    "metric": "website_views", "period": "today", "as_of": today["end"], "visitor_scope": key,
                })
                self.assertEqual(detail.status_code, 200, detail.data)
                self.assertEqual(detail.data["total"], count)

    def test_period_chart_and_cache_permissions(self):
        self.assertIn(self.get_report().status_code, (401, 403))
        self.admin()
        self.event("a", self.now - timedelta(days=6))
        self.event("a", self.now - timedelta(days=2))
        self.event("b", self.now - timedelta(minutes=1))
        for period, length in (("today", 7), ("yesterday", 7), ("7", 7), ("30", 30), ("90", 13), ("180", 26)):
            report = self.get_report(period)
            self.assertEqual(report.status_code, 200, report.data)
            self.assertEqual(len(report.data["chart"]["buckets"]), length)
            if period not in ("today", "yesterday"):
                self.assertEqual(sum(b["views"] for b in report.data["chart"]["buckets"]),
                                 report.data["periods"][period]["views"])
        self.assertEqual(chart_windows("365", self.now)[0], "month")
        with patch("apps.portal.admin_command_traffic.table_snapshot", side_effect=AssertionError("table cache miss")), patch(
            "apps.portal.admin_command_traffic.chart_snapshot", side_effect=AssertionError("chart cache miss"),
        ):
            self.assertEqual(self.get_report("7").status_code, 200)
        self.assertEqual(self.get_report("invalid").status_code, 400)
        self.client.force_authenticate(user=ExternalAuthUser("reader", {"roles": ["user"]}))
        self.assertEqual(self.get_report("7").status_code, 403)
