"""Release regression checks for the read-only analytics explorer."""
from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import patch

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIRequestFactory, force_authenticate

from apps.portal.analytics_explorer import (
    AdminAnalyticsExplorer,
    StaffAnalyticsExplorer,
)
from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import WebsiteView, WebsiteVisitor


class AnalyticsExplorerTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.end = timezone.now()
        visitor = WebsiteVisitor.objects.create(visitor_id="analytics-regression")
        for path, count in (("/jobs", 6), ("/guides", 2), ("/staff/private", 6)):
            for _ in range(count):
                WebsiteView.objects.create(visitor=visitor, path=path, device="mobile",
                                           browser="Chrome", ip_address="192.0.2.17")
        WebsiteView.objects.all().update(viewed_at=self.end - timedelta(minutes=1))

    def request(self, source, group, level=None, **filters):
        request = self.factory.get("/", {"source": source, "group": group, "period": "all",
                                         "as_of": self.end.isoformat(), **filters})
        if level is None:
            force_authenticate(request, user=ExternalAuthUser("admin", {"roles": ["admin"]}))
            return AdminAnalyticsExplorer.as_view()(request)
        force_authenticate(request, user=ExternalAuthUser("staff", {"roles": []}))
        access = (SimpleNamespace(auth_user_id="staff"), [], ["jobs"])
        with patch("apps.portal.analytics_explorer.current_staff", return_value=access), patch(
            "apps.portal.analytics_explorer.website_statistics_level", return_value=level
        ):
            return StaffAnalyticsExplorer.as_view()(request)

    def test_all_admin_sources_return_paginated_contract(self):
        for source, group in (
            ("website", "category"), ("post", "category"), ("visitors", "visitor_type"),
            ("network", "network"), ("sources", "provider"), ("classified", "event_scope"),
            ("audience", "device"), ("behaviour", "cohorts"), ("post_engagement", "interaction"),
            ("usage", "usage_kind"), ("workspace", "workflow_action"),
        ):
            with self.subTest(source=source):
                response = self.request(source, group)
                self.assertEqual(response.status_code, 200, response.data)
                self.assertEqual(response["Cache-Control"], "private, no-store")
                self.assertIn("total_groups", response.data)
                self.assertIsInstance(response.data["results"], list)

    def test_staff_scope_and_small_groups(self):
        response = self.request("website", "page", level=2)
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["results"], [{"key": "/jobs", "views": 6}])
        response = self.request("audience", "device", level=2)
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["results"], [{"key": "mobile", "views": 8}])

    def test_restricted_reports(self):
        for source, group, level in (
            ("website", "category", 0), ("website", "page", 1),
            ("network", "network", 3), ("sources", "provider", 1),
            ("audience", "device", 1), ("audience", "city", 3),
            ("sources", "utm_campaign", 3), ("usage", "usage_kind", 2),
            ("behaviour", "sessions", 3), ("workspace", "contributor", 3),
        ):
            with self.subTest(source=source, group=group, level=level):
                response = self.request(source, group, level=level)
                self.assertIn(response.status_code, (400, 403), response.data)

    def test_network_mask_and_pagination(self):
        response = self.request("network", "network")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["results"], [{"key": "192.0.2.0/24", "views": 14}])
        first = self.request("website", "page", limit=1)
        second = self.request("website", "page", limit=1, offset=1)
        self.assertEqual(first.status_code, 200, first.data)
        self.assertEqual(second.status_code, 200, second.data)
        self.assertEqual(first.data["next_offset"], 1)
        self.assertNotEqual(first.data["results"][0]["key"], second.data["results"][0]["key"])

    def test_invalid_filters(self):
        for filters in ({"limit": 101}, {"offset": -1}, {"unexpected": "x"}, {"period": "invalid"}):
            with self.subTest(filters=filters):
                self.assertEqual(self.request("website", "category", **filters).status_code, 400)

    def test_unauthenticated_admin_request_denied(self):
        response = AdminAnalyticsExplorer.as_view()(self.factory.get("/"))
        self.assertIn(response.status_code, (401, 403))

    def test_today_yesterday_ist_windows_and_pinned_yesterday(self):
        from zoneinfo import ZoneInfo

        local = self.end.astimezone(ZoneInfo("Asia/Kolkata"))
        midnight = local.replace(hour=0, minute=0, second=0, microsecond=0)
        visitor = WebsiteVisitor.objects.create(visitor_id="calendar-window")
        WebsiteView.objects.all().delete()
        for stamp, path in ((midnight - timedelta(hours=1), "/yesterday"),
                            (midnight, "/today"), (midnight - timedelta(days=2), "/earlier")):
            event = WebsiteView.objects.create(visitor=visitor, path=path)
            WebsiteView.objects.filter(pk=event.pk).update(viewed_at=stamp)
        # Use an explicit non-midnight report cutoff in the same IST date.
        cutoff = midnight + timedelta(seconds=1)
        with patch("apps.portal.statistics_records.timezone.now", return_value=cutoff + timedelta(seconds=1)):
            for period, expected in (("today", "/today"), ("yesterday", "/yesterday")):
                response = self.request("website", "page", period=period, as_of=cutoff.isoformat())
                self.assertEqual(response.status_code, 200, response.data)
                self.assertEqual(response.data["results"], [{"key": expected, "views": 1}])
            pinned = self.request("website", "page", period="yesterday", as_of=midnight.isoformat())
            self.assertEqual(pinned.status_code, 200, pinned.data)
            self.assertEqual(pinned.data["results"], [{"key": "/yesterday", "views": 1}])
