# File Location: shivanyams/backend/apps/portal/tests/test_permissions.py
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
# Repository Commit: dc1f8070435047b676139181ef321cff445da7b3
# Cleanup Status: Cleanup Pending
# Cleanup Info: Add real Portal authentication/permission dispatch tests with mocked Auth response and enforced CSRF. Runtime pending. UI/SDK/custom/CSS: 0.

import json
from unittest.mock import patch

from django.conf import settings
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APIClient, APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, Post


class LaunchPermissionTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        for kind in ("jobs", "videos"):
            category = Category.objects.create(name_en=kind.title(), slug=kind)
            Post.objects.create(
                category=category, owner_auth_id="owner",
                title_en="Private draft", slug=f"{kind}-draft",
            )

    def authenticate(self, roles):
        self.client.force_authenticate(
            user=ExternalAuthUser("test-user", {"roles": roles})
        )

    def assert_admin_denied(self, expected):
        for kind in ("jobs", "videos"):
            listing = reverse("admin-content-list", kwargs={"kind": kind})
            detail = reverse("admin-content-detail", kwargs={"kind": kind, "slug": f"{kind}-draft"})
            post = Post.objects.get(slug=f"{kind}-draft")
            review = reverse("admin-post-review", kwargs={"post_id": post.pk})
            for method, url in (
                ("get", listing), ("get", detail), ("post", listing),
                ("put", detail), ("patch", detail), ("delete", detail),
                ("post", review),
            ):
                with self.subTest(kind=kind, method=method, url=url):
                    response = getattr(self.client, method)(url)
                    self.assertEqual(response.status_code, expected)
        self.assertEqual(Post.objects.count(), 2)
        self.assertFalse(Post.objects.exclude(status=Post.Status.DRAFT).exists())

    def test_anonymous_admin_access_denied(self):
        self.assert_admin_denied(401)

    def test_regular_user_admin_access_denied(self):
        self.authenticate(["user"])
        self.assert_admin_denied(403)

    def test_malformed_roles_denied(self):
        self.authenticate({"admin": True})
        self.assert_admin_denied(403)

    def test_admin_can_read_drafts(self):
        self.authenticate(["admin"])
        for kind in ("jobs", "videos"):
            with self.subTest(kind=kind):
                response = self.client.get(reverse("admin-content-list", kwargs={"kind": kind}))
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.data["count"], 1)
                self.assertEqual(response.data["results"][0]["slug"], f"{kind}-draft")
                detail = self.client.get(reverse("admin-content-detail", kwargs={"kind": kind, "slug": f"{kind}-draft"}))
                self.assertEqual(detail.status_code, 200)

    def test_string_admin_role_supported(self):
        self.authenticate("admin")
        response = self.client.get(reverse("admin-content-list", kwargs={"kind": "jobs"}))
        self.assertEqual(response.status_code, 200)

    def test_authenticated_user_can_read_public_list(self):
        self.authenticate(["user"])
        for kind in ("jobs", "videos"):
            response = self.client.get(reverse("content-list", kwargs={"kind": kind}))
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.data["count"], 0)


    def test_bulk_activity_requires_admin(self):
        url = reverse("admin-bulk-post-activity")
        payload = {"ids": list(Post.objects.values_list("pk", flat=True)), "is_active": False}
        self.assertEqual(self.client.post(url, payload, format="json").status_code, 401)
        self.authenticate(["user"])
        self.assertEqual(self.client.post(url, payload, format="json").status_code, 403)
        self.assertFalse(Post.objects.filter(is_active=False).exists())

    def test_bulk_activity_preserves_draft_status_and_is_atomic(self):
        self.authenticate(["admin"])
        url = reverse("admin-bulk-post-activity")
        ids = list(Post.objects.values_list("pk", flat=True))
        response = self.client.post(url, {"ids": ids + [max(ids) + 1], "is_active": False}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Post.objects.filter(is_active=False).exists())
        response = self.client.post(url, {"ids": ids, "is_active": False}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["updated"], 2)
        self.assertEqual(Post.objects.filter(is_active=False, status=Post.Status.DRAFT).count(), 2)
        response = self.client.post(url, {"ids": ids, "is_active": True}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(Post.objects.filter(is_active=True, status=Post.Status.DRAFT).count(), 2)


    @override_settings(
        CSRF_TRUSTED_ORIGINS=["https://www.example.test"],
        SECURE_SSL_REDIRECT=False,
    )
    def test_external_auth_admin_write_requires_role_and_csrf(self):
        client = APIClient(enforce_csrf_checks=True)
        client.cookies[settings.AUTH_ACCESS_COOKIE_NAME] = "cookie-token"
        client.cookies[settings.CSRF_COOKIE_NAME] = "a" * 32
        url = reverse("admin-bulk-post-activity")
        payload = {"ids": list(Post.objects.values_list("pk", flat=True)), "is_active": False}
        with patch("apps.portal.authentication.urlopen") as upstream:
            reply = upstream.return_value.__enter__.return_value
            for roles in (["user"], {"admin": True}, ["administrator"]):
                with self.subTest(roles=roles):
                    reply.read.return_value = json.dumps({
                        "success": True, "data": {"id": "test-user", "roles": roles},
                    }).encode()
                    response = client.post(
                        url, payload, format="json", secure=True,
                        HTTP_ORIGIN="https://www.example.test", HTTP_X_CSRFTOKEN="a" * 32,
                    )
                    self.assertEqual(response.status_code, 403)
                    self.assertFalse(Post.objects.filter(is_active=False).exists())

            reply.read.return_value = json.dumps({
                "success": True, "data": {"id": "test-admin", "roles": ["admin"]},
            }).encode()
            upstream.reset_mock()
            response = client.post(url, payload, format="json", secure=True)
            self.assertEqual(response.status_code, 403)
            upstream.assert_not_called()
            self.assertFalse(Post.objects.filter(is_active=False).exists())

            response = client.post(
                url, payload, format="json", secure=True,
                HTTP_ORIGIN="https://www.example.test", HTTP_X_CSRFTOKEN="a" * 32,
            )
            self.assertEqual(response.status_code, 200, response.data)
            self.assertEqual(Post.objects.filter(is_active=False).count(), 2)

            # Explicit bearer credentials do not require the cookie CSRF token.
            client.credentials(HTTP_AUTHORIZATION="Bearer admin-token")
            response = client.post(url, {**payload, "is_active": True}, format="json", secure=True)
            self.assertEqual(response.status_code, 200, response.data)
            self.assertFalse(Post.objects.filter(is_active=False).exists())
            self.assertEqual(upstream.call_args.args[0].get_header("Authorization"), "Bearer admin-token")
