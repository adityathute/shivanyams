from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.admin_live_views import (
    CACHE_KEY,
    HISTORY_CACHE_KEYS,
    history_snapshot,
    live_snapshot,
)
from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import ExcludedTrafficEvent, WebsiteView, WebsiteVisitor


class AdminLiveViewsTests(APITestCase):
    def setUp(self):
        keys = [CACHE_KEY, *HISTORY_CACHE_KEYS.values()]
        cache.delete_many(keys)
        self.addCleanup(cache.delete_many, keys)
        self.url = reverse("admin-live-website-views")
        self.now = datetime(2026, 12, 27, 9, 0, tzinfo=timezone.utc)

    def test_count_buckets_cache_and_permissions(self):
        visitor = WebsiteVisitor.objects.create(visitor_id="test-browser")
        for seconds in (2, 8, 90, 250, 301):
            row = WebsiteView.objects.create(visitor=visitor, path="/jobs")
            WebsiteView.objects.filter(pk=row.pk).update(viewed_at=self.now - timedelta(seconds=seconds))
        for source in ("website", "post", "custom_admin", "custom_staff", "admin_panel"):
            row = ExcludedTrafficEvent.objects.create(source=source, kind="admin")
            ExcludedTrafficEvent.objects.filter(pk=row.pk).update(viewed_at=self.now - timedelta(seconds=3))
        self.assertIn(self.client.get(self.url).status_code, (401, 403))
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        with patch("apps.portal.admin_live_views.timezone.now", return_value=self.now):
            response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertEqual(response.data["total"], 9)
        self.assertEqual(response.data["buckets"], [0] * 10 + [1, 5])
        self.assertEqual(response.data["minute_buckets"], [1, 0, 0, 1, 6])
        self.assertEqual(sum(response.data["buckets"]), response.data["minute_buckets"][-1])
        self.assertEqual(sum(response.data["five_minute_buckets"]), 8)
        self.assertEqual(response.data["history"]["1h"]["buckets"][-1], 8)
        self.assertEqual(response.data["history"]["24h"]["buckets"][-1], 9)
        with (
            patch("apps.portal.admin_live_views.live_snapshot", side_effect=AssertionError("Cache miss")),
            patch("apps.portal.admin_live_views.history_snapshot", side_effect=AssertionError("History cache miss")),
        ):
            self.assertEqual(self.client.get(self.url).data, response.data)
        self.client.force_authenticate(user=ExternalAuthUser("reader", {"roles": ["user"]}))
        self.assertEqual(self.client.get(self.url).status_code, 403)

    def test_history_half_open_windows(self):
        visitor = WebsiteVisitor.objects.create(visitor_id="history-browser")
        for seconds in (0, 1, 300, 301, 3600, 3601, 86400, 86401):
            row = WebsiteView.objects.create(visitor=visitor, path="/jobs")
            WebsiteView.objects.filter(pk=row.pk).update(viewed_at=self.now - timedelta(seconds=seconds))
        hour = history_snapshot(self.now, "1h")
        day = history_snapshot(self.now, "24h")
        self.assertEqual(sum(hour["buckets"]), 4)
        self.assertEqual(hour["buckets"][0], 1)
        self.assertEqual(hour["buckets"][-1], 2)
        self.assertEqual(sum(day["buckets"]), 6)
        self.assertEqual(day["buckets"][0], 1)
        self.assertEqual(day["buckets"][-1], 5)

    def test_total_includes_current_interval_without_changing_completed_graph(self):
        visitor = WebsiteVisitor.objects.create(visitor_id="live-total-browser")
        for stamp in (self.now - timedelta(seconds=1), self.now + timedelta(seconds=1)):
            row = WebsiteView.objects.create(visitor=visitor, path="/jobs")
            WebsiteView.objects.filter(pk=row.pk).update(viewed_at=stamp)
        row = ExcludedTrafficEvent.objects.create(source="website", kind="admin")
        ExcludedTrafficEvent.objects.filter(pk=row.pk).update(viewed_at=self.now + timedelta(seconds=1))
        before = live_snapshot(self.now)
        after = live_snapshot(self.now + timedelta(seconds=2))
        self.assertEqual(before["total"], 1)
        self.assertEqual(after["total"], 3)
        self.assertEqual(after["checked_at"], before["checked_at"])
        self.assertEqual(after["buckets"], before["buckets"])
        self.assertEqual(after["minute_buckets"], before["minute_buckets"])
        self.assertEqual(after["total_checked_at"], (self.now + timedelta(seconds=2)).isoformat())

    def test_dashboard_and_terminal_have_same_navigation_scope(self):
        visitor = WebsiteVisitor.objects.create(visitor_id="shared-scope")
        for path in ("/", "/jobs", "/admin/live", "/admin/terminal"):
            row = WebsiteView.objects.create(visitor=visitor, path=path)
            WebsiteView.objects.filter(pk=row.pk).update(viewed_at=self.now - timedelta(seconds=2))
        for source, kind, path in (
            ("website", "search_bot", "/jobs"),
            ("website", "ai_bot", "/"),
            ("custom_admin", "admin", "/admin"),
            ("custom_staff", "staff", "/staff/editor"),
            ("admin_panel", "admin", "admin:index"),
            ("post", "search_bot", "/jobs"),
            ("custom_admin", "admin", "/admin/live/demo"),
            ("custom_admin", "admin", "/admin/terminal"),
        ):
            row = ExcludedTrafficEvent.objects.create(source=source, kind=kind, path=path)
            ExcludedTrafficEvent.objects.filter(pk=row.pk).update(viewed_at=self.now - timedelta(seconds=3))
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        with patch("apps.portal.admin_live_views.timezone.now", return_value=self.now):
            dashboard = self.client.get(self.url)
            terminal = self.client.get(reverse("admin-live-terminal"))
        self.assertEqual(dashboard.status_code, 200)
        self.assertEqual(terminal.status_code, 200)
        self.assertEqual(dashboard.data["total"], 7)
        self.assertEqual(dashboard.data["total"], terminal.data["total"])
        self.assertEqual(sum(dashboard.data["buckets"]), 7)
        self.assertEqual(sum(dashboard.data["history"]["1h"]["buckets"]), 7)
        self.assertEqual(sum(dashboard.data["history"]["24h"]["buckets"]), 7)
