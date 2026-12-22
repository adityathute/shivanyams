from unittest.mock import patch

from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, Post


class AdminContentAuditTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.url = reverse("admin-content-audit")
        self.category = Category.objects.create(name_en="Guides", slug="guides", is_active=True)
        self.post = Post.objects.create(category=self.category, slug="published-guide", title_en="Aadhaar guide",
                                        status=Post.Status.PUBLISHED, published_at=timezone.now(),
                                        meta_keywords=["Aadhaar"])
        Post.objects.create(category=self.category, slug="private-draft", title_en="Private draft")
        Post.objects.create(category=self.category, slug="inactive-guide", title_en="Inactive",
                            status=Post.Status.PUBLISHED, published_at=timezone.now(), is_active=False)

    def admin(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))

    def test_manual_report_admin_only_and_read_only(self):
        with patch("apps.portal.admin_content_audit.build_published_audit") as builder:
            self.assertIn(self.client.post(self.url, {"manual": True}, format="json").status_code, (401, 403))
            self.client.force_authenticate(user=ExternalAuthUser("member", {"roles": ["user"]}))
            self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 403)
            self.admin()
            self.assertEqual(self.client.get(self.url).status_code, 405)
            self.assertEqual(self.client.post(self.url, {"manual": False}, format="json").status_code, 400)
            self.assertEqual(self.client.post(self.url, {"manual": 1}, format="json").status_code, 400)
            builder.assert_not_called()
        before = list(Post.objects.order_by("pk").values())
        response = self.client.post(self.url, {"manual": True}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Cache-Control"], "private, no-store")
        self.assertEqual(response.data["compared_published_posts"], 1)
        self.assertEqual([row["post_id"] for row in response.data["rows"]], [self.post.pk])
        self.assertEqual(response.data["tags"][0]["preferred_existing_label"], "Aadhaar")
        self.assertEqual(before, list(Post.objects.order_by("pk").values()))

    def test_interactive_capacity_and_busy_guard(self):
        self.admin()
        with patch("apps.portal.admin_content_audit.MAX_POSTS", 0):
            self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 422)
        with patch("apps.portal.admin_content_audit.MAX_REPORT_BYTES", 1):
            self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 422)
        with patch("apps.portal.admin_content_audit.local_lock") as lock:
            lock.acquire.return_value = False
            with patch("apps.portal.admin_content_audit.build_published_audit") as builder:
                self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 409)
                builder.assert_not_called()
        self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 200)
