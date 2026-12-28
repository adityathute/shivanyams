from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.admin_live_views import CACHE_KEY
from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import ExcludedTrafficEvent, WebsiteView, WebsiteVisitor


class AdminLiveViewsTests(APITestCase):
    def setUp(self):
        cache.delete(CACHE_KEY)
        self.addCleanup(cache.delete, CACHE_KEY)
        self.url = reverse("admin-live-website-views")
        self.now = datetime(2026, 12, 27, 9, 0, tzinfo=timezone.utc)

    def test_count_buckets_cache_and_permissions(self):
        visitor = WebsiteVisitor.objects.create(visitor_id="test-browser")
        for seconds in (2, 8, 90, 250, 301):
            row = WebsiteView.objects.create(visitor=visitor, path="/jobs")
            WebsiteView.objects.filter(pk=row.pk).update(viewed_at=self.now - timedelta(seconds=seconds))
        for source in ("website", "post", "custom_admin"):
            row = ExcludedTrafficEvent.objects.create(source=source, kind="admin")
            ExcludedTrafficEvent.objects.filter(pk=row.pk).update(viewed_at=self.now - timedelta(seconds=3))
        self.assertIn(self.client.get(self.url).status_code, (401, 403))
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        with patch("apps.portal.admin_live_views.timezone.now", return_value=self.now):
            response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertEqual(response.data["total"], 6)
        self.assertEqual(response.data["buckets"], [0] * 10 + [1, 2])
        self.assertEqual(response.data["minute_buckets"], [1, 0, 0, 1, 3])
        self.assertEqual(sum(response.data["buckets"]), response.data["minute_buckets"][-1])
        with patch("apps.portal.admin_live_views.live_snapshot", side_effect=AssertionError("Cache miss")):
            self.assertEqual(self.client.get(self.url).data, response.data)
        self.client.force_authenticate(user=ExternalAuthUser("reader", {"roles": ["user"]}))
        self.assertEqual(self.client.get(self.url).status_code, 403)
