# File Location: shivanyams/backend/apps/portal/tests/test_post_transfer.py
# Cleanup Status: Cleanup Pending
# Cleanup Info: All-category transfer and draft safety regression tests; not executed.
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, Post, PostVersion
from apps.portal.post_transfer import CATEGORIES


class PostTransferTests(APITestCase):
    def setUp(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        for kind in CATEGORIES:
            Category.objects.create(slug=kind, name_en=kind)

    def payload(self, kind):
        return {"schema_version": "1.0", "category": kind, "post": {
            "title_en": "Example " + kind, "title_mr": "उदाहरण", "title_hi": "उदाहरण",
            "slug": "transfer-" + kind, "meta_keywords": ["example"],
            CATEGORIES[kind]: {},
        }}

    def test_contracts_and_drafts(self):
        for kind in CATEGORIES:
            with self.subTest(kind=kind):
                contract = self.client.get(reverse("post-transfer-contract", args=[kind]))
                self.assertEqual(contract.status_code, 200)
                self.assertIn(CATEGORIES[kind], contract.data["schema"]["properties"]["post"]["properties"])
                payload = self.payload(kind)
                # Required model-specific data can be supplied through the same writer.
                payload["post"].pop(CATEGORIES[kind])
                response = self.client.post(reverse("post-transfer-import") + "?validate=1", payload, format="json")
                self.assertEqual(response.status_code, 200, response.data)
                self.assertFalse(Post.objects.filter(slug=payload["post"]["slug"]).exists())
                response = self.client.post(reverse("post-transfer-import"), payload, format="json")
                self.assertEqual(response.status_code, 201, response.data)
                post = Post.objects.get(pk=response.data["id"])
                self.assertEqual(post.status, Post.Status.DRAFT)
                self.assertIsNone(post.published_at)
                self.assertFalse(PostVersion.objects.get(post=post).is_published)
                export = self.client.get(reverse("post-transfer-export", args=[kind, post.slug]))
                self.assertEqual(export.status_code, 200)
                self.assertEqual(export.data["post"]["title_mr"], "उदाहरण")
                self.assertNotIn("status", export.data["post"])
                self.assertEqual(self.client.post(reverse("post-transfer-import"), payload, format="json").status_code, 400)

    def test_rejects_publication_unknown_fields_and_unsafe_urls(self):
        url = reverse("post-transfer-import")
        for key, value in (("status", "published"), ("owner_auth_id", "other"), ("tool_details", {}), ("featured_image_url", "javascript:alert(1)"), ("body_en", "<script>alert(1)</script>")):
            payload = self.payload("jobs")
            payload["post"][key] = value
            self.assertEqual(self.client.post(url, payload, format="json").status_code, 400)
        self.assertFalse(Post.objects.exists())

    def test_duplicate_checks_before_import(self):
        url = reverse("post-transfer-import")
        payload = self.payload("jobs")
        payload["post"].pop("job_details")
        payload["post"]["body_en"] = "Official recruitment notification with detailed eligibility and application information."
        self.assertEqual(self.client.post(url, payload, format="json").status_code, 201)
        duplicate = self.client.post(url + "?validate=1", payload, format="json")
        self.assertEqual(duplicate.status_code, 400)
        self.assertEqual(duplicate.data["matches"][0]["slug"], payload["post"]["slug"])
        payload["post"]["slug"] = "another-recruitment-slug"
        self.assertEqual(self.client.post(url + "?validate=1", payload, format="json").status_code, 400)
        self.assertEqual(self.client.post(url + "?confirm_duplicates=1", payload, format="json").status_code, 400)
        payload["post"]["body_en"] = "Different official notification for another recruitment cycle."
        response = self.client.post(url + "?validate=1", payload, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertTrue(response.data["matches"])
        self.assertEqual(self.client.post(url, payload, format="json").status_code, 400)
        self.assertEqual(self.client.post(url + "?confirm_duplicates=1", payload, format="json").status_code, 201)

    def test_non_admin_denied(self):
        self.client.force_authenticate(user=ExternalAuthUser("member", {"roles": ["user"]}))
        self.assertEqual(self.client.post(reverse("post-transfer-import"), self.payload("jobs"), format="json").status_code, 403)
