from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, Post, PostStatusHistory


class JobWorkflowTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.category = Category.objects.create(name_en="Jobs", slug="jobs")

    def setUp(self):
        self.client.force_authenticate(
            user=ExternalAuthUser("test-admin", {"roles": ["admin"]})
        )
        self.list_url = reverse("admin-content-list", kwargs={"kind": "jobs"})
        self.payload = {
            "title_en": "Recruitment notice",
            "title_mr": "भरती सूचना",
            "slug": "recruitment-notice",
            "job_details": {
                "posts": [
                    {"post_number": "1", "post_name_en": "Clerk", "vacancies": 5},
                    {"post_number": "2", "post_name_en": "Officer", "vacancies": 7},
                ],
            },
        }

    def create_job(self):
        response = self.client.post(self.list_url, self.payload, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        return Post.objects.get(slug=self.payload["slug"])

    def detail_url(self, post):
        return reverse("admin-content-detail", kwargs={"kind": "jobs", "slug": post.slug})

    def public_url(self, post):
        return reverse("content-detail", kwargs={"kind": "jobs", "slug": post.slug})

    def review(self, post, status):
        return self.client.post(
            reverse("admin-post-review", kwargs={"post_id": post.pk}),
            {"status": status}, format="json",
        )

    def test_create_job_with_nested_vacancies(self):
        post = self.create_job()
        self.assertEqual(post.category_id, self.category.pk)
        self.assertEqual(post.owner_auth_id, "test-admin")
        self.assertEqual(post.status, Post.Status.DRAFT)
        self.assertIsNone(post.published_at)
        self.assertEqual(post.job_details.posts.count(), 2)
        self.assertEqual(post.job_details.total_vacancies, 12)
        self.assertEqual(post.title_mr, self.payload["title_mr"])

    def test_create_cannot_override_draft_status(self):
        self.payload["status"] = Post.Status.PUBLISHED
        post = self.create_job()
        self.assertEqual(post.status, Post.Status.DRAFT)
        self.assertIsNone(post.published_at)

    def test_edit_title_preserves_nested_posts(self):
        post = self.create_job()
        response = self.client.patch(self.detail_url(post), {"title_en": "Updated notice"}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        post.refresh_from_db()
        self.assertEqual(post.title_en, "Updated notice")
        self.assertEqual(post.job_details.total_vacancies, 12)
        self.assertEqual(post.job_details.posts.count(), 2)

    def test_edit_nested_posts_recalculates_vacancies(self):
        post = self.create_job()
        response = self.client.patch(self.detail_url(post), {
            "job_details": {"posts": [
                {"post_number": "3", "post_name_en": "Assistant", "vacancies": 9},
            ]},
        }, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        post.refresh_from_db()
        self.assertEqual(post.job_details.total_vacancies, 9)
        self.assertEqual(list(post.job_details.posts.values_list("post_number", flat=True)), ["3"])

    def test_duplicate_post_numbers_rejected(self):
        self.payload["job_details"]["posts"][1]["post_number"] = "1"
        response = self.client.post(self.list_url, self.payload, format="json")
        self.assertEqual(response.status_code, 400, response.data)
        self.assertFalse(Post.objects.exists())

    def test_duplicate_slug_rejected(self):
        self.create_job()
        response = self.client.post(self.list_url, self.payload, format="json")
        self.assertEqual(response.status_code, 400, response.data)
        self.assertEqual(Post.objects.count(), 1)

    def test_invalid_dates_rejected(self):
        self.payload.update(start_date="2026-12-10", end_date="2026-12-01")
        response = self.client.post(self.list_url, self.payload, format="json")
        self.assertEqual(response.status_code, 400, response.data)
        self.assertIn("end_date", response.data)
        self.assertFalse(Post.objects.exists())

    def test_publish_and_archive_visibility(self):
        post = self.create_job()
        self.assertEqual(self.client.get(self.public_url(post)).status_code, 404)
        response = self.review(post, Post.Status.PUBLISHED)
        self.assertEqual(response.status_code, 200, response.data)
        post.refresh_from_db()
        self.assertEqual(post.status, Post.Status.PUBLISHED)
        self.assertIsNotNone(post.published_at)
        self.assertEqual(post.published_by_auth_id, "test-admin")
        self.assertTrue(PostStatusHistory.objects.filter(
            post=post, previous_status=Post.Status.DRAFT,
            new_status=Post.Status.PUBLISHED,
        ).exists())
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get(self.public_url(post)).status_code, 200)
        self.client.force_authenticate(user=ExternalAuthUser("test-admin", {"roles": ["admin"]}))
        response = self.review(post, Post.Status.ARCHIVED)
        self.assertEqual(response.status_code, 200, response.data)
        post.refresh_from_db()
        self.assertIsNone(post.published_at)
        self.assertEqual(self.client.get(self.public_url(post)).status_code, 404)

    def test_invalid_review_status_rejected(self):
        post = self.create_job()
        response = self.review(post, "invalid-status")
        self.assertEqual(response.status_code, 400, response.data)
        post.refresh_from_db()
        self.assertEqual(post.status, Post.Status.DRAFT)
