from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import (
    Category,
    ExcludedTrafficEvent,
    Post,
    PostView,
    WebsiteView,
)


class TrafficClassificationTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        cls.post = Post.objects.create(
            category=category, title_en="Job", slug="traffic-job",
            status=Post.Status.PUBLISHED, published_at=timezone.now(), is_active=True,
        )

    def track(self, ua, expected):
        for url, data in (
            (reverse("track-website-view"), {"visitor_id": "browser", "path": "/jobs"}),
            (reverse("track-post-view", kwargs={"post_id": self.post.pk}), {"visitor_id": "browser"}),
        ):
            response = self.client.post(url, data, format="json", HTTP_USER_AGENT=ua)
            self.assertEqual(response.data["tracked"], expected)
            self.assertEqual(response.status_code, 201 if expected else 200)

    def test_public_anonymous_and_registered(self):
        self.track("Mozilla/5.0 Chrome/130.0", True)
        self.client.force_authenticate(user=ExternalAuthUser("member", {"roles": ["user"]}))
        self.track("Mozilla/5.0 Chrome/130.0", True)
        self.assertEqual(WebsiteView.objects.count(), 2)
        self.assertEqual(PostView.objects.count(), 2)
        self.assertEqual(ExcludedTrafficEvent.objects.count(), 0)

    def test_admin_is_recorded_separately(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        self.track("Mozilla/5.0 Chrome/130.0", False)
        self.assertEqual(WebsiteView.objects.count(), 0)
        self.assertEqual(PostView.objects.count(), 0)
        self.assertEqual(ExcludedTrafficEvent.objects.filter(kind="admin").count(), 2)
        self.assertEqual(ExcludedTrafficEvent.objects.exclude(identity_key="").count(), 2)
        self.post.refresh_from_db()
        self.assertEqual(self.post.views_count, 0)

    def test_claimed_bots_and_unknown_are_separate(self):
        for ua, kind in (
            ("Mozilla/5.0 Googlebot/2.1", "search_bot"),
            ("GPTBot/1.0", "ai_bot"),
            ("AhrefsBot/7.0", "other_bot"),
            ("", "unknown"),
        ):
            self.track(ua, False)
            self.assertEqual(ExcludedTrafficEvent.objects.filter(kind=kind).count(), 2)
        self.assertEqual(WebsiteView.objects.count(), 0)
        self.assertEqual(PostView.objects.count(), 0)
        self.post.refresh_from_db()
        self.assertEqual(self.post.views_count, 0)


    def test_explicit_http_clients_do_not_inflate_public_views(self):
        for ua in ("node", "undici", "node-fetch/1.0", "axios/1.0",
                   "python-httpx/0.28", "aiohttp/3.0", "Go-http-client/1.1",
                   "PostmanRuntime/7.0", "okhttp/4.0"):
            with self.subTest(ua=ua):
                self.track(ua, False)
        self.assertEqual(ExcludedTrafficEvent.objects.filter(kind="other_bot", agent="generic").count(), 18)
        self.assertEqual(WebsiteView.objects.count(), 0)
        self.assertEqual(PostView.objects.count(), 0)
        self.post.refresh_from_db()
        self.assertEqual(self.post.views_count, 0)
        # Ordinary browser identifiers must not be excluded by client rules.
        self.track("Mozilla/5.0 Chrome/130.0 Safari/537.36", True)
        self.assertEqual(WebsiteView.objects.count(), 1)
        self.assertEqual(PostView.objects.count(), 1)
