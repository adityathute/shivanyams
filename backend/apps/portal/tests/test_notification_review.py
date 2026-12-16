# File Location: shivanyams/backend/apps/portal/tests/test_notification_review.py
# Repository baseline: 869edbae8b80d9376ad1c972f6521c147b1aa1d8
# Cleanup Status: Cleanup Pending
# Cleanup Info: API review tests; execution pending.

from unittest.mock import patch

from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, ContentNotification, Post
from apps.portal.notification_discovery import NoticeCandidate
from apps.portal.notification_inbox import record_candidate


class NotificationReviewTests(APITestCase):
    def setUp(self):
        Category.objects.create(slug="jobs", name_en="Jobs", is_active=True)
        record_candidate(NoticeCandidate("ssc", "Notice", "https://ssc.gov.in/notice.pdf", "pdf", ("jobs",)))
        self.url = reverse("admin-notification-review", args=[ContentNotification.objects.get().pk])
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        self.payload = {"mode": "create", "target_id": None, "editorial": {
            "category": "jobs",
            "translations": {"en": {"title": "Notice"}, "mr": {"title": "सूचना"}, "hi": {"title": "सूचना"}},
            "evidence": [{"field": f"title_{lang}", "quote": "Notice", "page": 1} for lang in ("en", "mr", "hi")],
        }}

    def test_preview_is_read_only(self):
        response = self.client.post(self.url, self.payload, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertTrue(response.data["validation"]["serializer_valid"])
        self.assertFalse(Post.objects.exists())
        self.assertEqual(response["Cache-Control"], "private, no-store")

    def test_source_cannot_be_overridden(self):
        self.payload["editorial"]["source_url"] = "https://example.org"
        self.assertEqual(self.client.post(self.url, self.payload, format="json").status_code, 400)

    def test_non_admin_denied(self):
        self.client.force_authenticate(user=ExternalAuthUser("member", {"roles": ["user"]}))
        self.assertEqual(self.client.get(self.url).status_code, 403)
        self.assertEqual(self.client.post(self.url, self.payload, format="json").status_code, 403)

    def test_ai_disabled_rejects_request(self):
        with patch("apps.portal.notification_review.ai_configured", return_value=False):
            response = self.client.get(self.url)
            self.assertFalse(response.data["ai_configured"])
            response = self.client.post(self.url, {
                "action": "ai", "category": "jobs", "mode": "create", "target_id": None,
            }, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Post.objects.exists())
