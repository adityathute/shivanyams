# File Location: shivanyams/backend/apps/portal/tests/test_category_workflows.py
# Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
# Repository Commit: bef6193cde7c33c35629c475a4d4abaf3536fad2
# Both repositories are read-only references.
# Cleanup Status: Cleanup Pending
# Cleanup Info: Category workflow tests retained; age-only registry, display modes and invalid keys tested. UI/CSS: 0.

from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, Post


CATEGORY_CASES = (
    ("schemes", "scheme_details", {
        "scheme_type": "state", "benefits": "Fixture benefit",
        "application_url": "https://example.com/apply",
    }, "benefits", "Updated benefit"),
    ("exams", "examination_details", {
        "exam_type": "entrance", "exam_name": "Fixture examination",
        "exam_duration_minutes": 120,
        "official_website": "https://example.com/exam",
    }, "exam_duration_minutes", 90),
    ("admit-cards", "admit_card_details", {
        "exam_name": "Fixture examination", "release_date": "2026-12-01",
        "download_url": "https://example.com/admit",
    }, "download_url", "https://example.com/updated-admit"),
    ("results", "result_details", {
        "result_type": "final", "examination_name": "Fixture examination",
        "result_url": "https://example.com/result",
    }, "result_url", "https://example.com/updated-result"),
    ("guides", "article_guide_details", {
        "article_type": "how_to", "reading_time_minutes": 5,
        "source_url": "https://example.com/guide",
    }, "reading_time_minutes", 8),
    ("tools", "tool_details", {
        "tool_key": "age", "tool_type": "calculator",
        "instructions_en": "Fixture instructions",
        "instructions_mr": "सूचना", "instructions_hi": "निर्देश",
        "configuration": {"display_mode": "both", "fixture": True}, "is_interactive": True,
    }, "instructions_en", "Updated instructions"),
)


class RemainingCategoryWorkflowTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        for kind, *_ in CATEGORY_CASES:
            Category.objects.create(name_en=kind.title(), slug=kind)

    def setUp(self):
        self.admin = ExternalAuthUser("test-admin", {"roles": ["admin"]})
        self.client.force_authenticate(user=self.admin)

    def create_post(self, kind, detail_key, details):
        payload = {
            "slug": f"{kind}-workflow-fixture",
            "title_en": "Workflow fixture",
            "title_mr": "चाचणी शीर्षक",
            "title_hi": "परीक्षण शीर्षक",
            "status": Post.Status.PUBLISHED,
            detail_key: details,
        }
        response = self.client.post(
            reverse("admin-content-list", kwargs={"kind": kind}),
            payload, format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        post = Post.objects.get(slug=payload["slug"])
        self.assertEqual(post.category.slug, kind)
        self.assertEqual(post.owner_auth_id, "test-admin")
        self.assertEqual(post.status, Post.Status.DRAFT)
        self.assertIsNone(post.published_at)
        self.assertEqual(post.title_mr, payload["title_mr"])
        self.assertEqual(post.title_hi, payload["title_hi"])
        return post

    def detail_url(self, kind, post, public=False):
        return reverse(
            "content-detail" if public else "admin-content-detail",
            kwargs={"kind": kind, "slug": post.slug},
        )

    def review(self, post, status):
        response = self.client.post(
            reverse("admin-post-review", kwargs={"post_id": post.pk}),
            {"status": status}, format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)

    def assert_details(self, response, detail_key, expected):
        self.assertEqual(response.status_code, 200, response.data)
        for field, value in expected.items():
            self.assertEqual(response.data[detail_key][field], value, field)

    def test_create_draft_and_read_structured_metadata(self):
        for kind, key, details, *_ in CATEGORY_CASES:
            with self.subTest(kind=kind):
                post = self.create_post(kind, key, details)
                self.assert_details(
                    self.client.get(self.detail_url(kind, post)), key, details,
                )
                self.assertEqual(
                    self.client.get(self.detail_url(kind, post, public=True)).status_code,
                    404,
                )

    def test_partial_updates_preserve_unmodified_metadata(self):
        for kind, key, details, field, value in CATEGORY_CASES:
            with self.subTest(kind=kind):
                post = self.create_post(kind, key, details)
                url = self.detail_url(kind, post)
                response = self.client.patch(url, {"title_en": "Updated title"}, format="json")
                self.assertEqual(response.status_code, 200, response.data)
                self.assert_details(self.client.get(url), key, details)
                response = self.client.patch(url, {key: {field: value}}, format="json")
                self.assertEqual(response.status_code, 200, response.data)
                self.assert_details(self.client.get(url), key, {**details, field: value})

    def test_publish_and_archive_public_visibility(self):
        for kind, key, details, *_ in CATEGORY_CASES:
            with self.subTest(kind=kind):
                post = self.create_post(kind, key, details)
                self.review(post, Post.Status.PUBLISHED)
                public_url = self.detail_url(kind, post, public=True)
                list_url = reverse("content-list", kwargs={"kind": kind})
                try:
                    self.client.force_authenticate(user=None)
                    self.assert_details(self.client.get(public_url), key, details)
                    response = self.client.get(list_url)
                    self.assertEqual(response.status_code, 200)
                    self.assertIn(post.slug, [row["slug"] for row in response.data["results"]])
                finally:
                    self.client.force_authenticate(user=self.admin)
                self.review(post, Post.Status.ARCHIVED)
                self.assertEqual(self.client.get(public_url).status_code, 404)
                self.assertEqual(self.client.get(list_url).data["count"], 0)

    def test_delete_draft_cascades_to_structured_metadata(self):
        for kind, key, details, *_ in CATEGORY_CASES:
            with self.subTest(kind=kind):
                post = self.create_post(kind, key, details)
                detail_model = type(getattr(post, key))
                response = self.client.delete(self.detail_url(kind, post))
                self.assertEqual(response.status_code, 204)
                self.assertFalse(Post.objects.filter(pk=post.pk).exists())
                self.assertFalse(detail_model.objects.filter(post_id=post.pk).exists())

    def test_tools_reject_retired_key_and_invalid_display_mode(self):
        url = reverse("admin-content-list", kwargs={"kind": "tools"})
        for details in (
            {"tool_key": "pdf-merge", "tool_type": "other"},
            {"tool_key": "age", "tool_type": "other"},
            {"tool_key": "age", "tool_type": "calculator", "configuration": {"display_mode": "modal"}},
        ):
            with self.subTest(details=details):
                response = self.client.post(url, {
                    "slug": "invalid-tool", "title_en": "Invalid tool",
                    "tool_details": details,
                }, format="json")
                self.assertEqual(response.status_code, 400, response.data)

    def test_age_tool_display_mode_update(self):
        post = self.create_post("tools", "tool_details", {
            "tool_key": "age", "tool_type": "calculator",
            "is_interactive": True, "configuration": {"display_mode": "page"},
        })
        response = self.client.patch(self.detail_url("tools", post), {
            "tool_details": {"configuration": {"display_mode": "both"}},
        }, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assert_details(self.client.get(self.detail_url("tools", post)), "tool_details", {
            "tool_key": "age", "is_interactive": True,
            "configuration": {"display_mode": "both"},
        })
