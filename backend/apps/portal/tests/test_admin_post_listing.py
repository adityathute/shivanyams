from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, Post, PostVersion


class AdminPostListingTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        jobs = Category.objects.create(name_en="Jobs", slug="jobs")
        exams = Category.objects.create(name_en="Exams", slug="exams")
        cls.job = Post.objects.create(
            category=jobs, owner_auth_id="admin", title_en="Job draft",
            slug="job-draft", status=Post.Status.DRAFT, is_active=False,
            body_en="Full content must not be included",
        )
        cls.exam = Post.objects.create(
            category=exams, owner_auth_id="admin", title_en="Exam draft",
            slug="exam-draft", status=Post.Status.DRAFT,
        )
        PostVersion.objects.create(
            post=cls.job, version_number=1, payload={"title_en": "Draft"},
            created_by_auth_id="admin",
        )

    def test_requires_admin(self):
        self.assertIn(self.client.get(reverse("admin-post-listing")).status_code, (401, 403))
        self.client.force_authenticate(user=ExternalAuthUser("reader", {"roles": ["user"]}))
        self.assertEqual(self.client.get(reverse("admin-post-listing")).status_code, 403)

    def test_compact_rows_match_existing_list(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        response = self.client.get(reverse("admin-post-listing"))
        with self.assertNumQueries(1):
            response = self.client.get(reverse("admin-post-listing"))
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        rows = {row["id"]: row for row in response.data}
        self.assertEqual(set(rows), {self.job.pk, self.exam.pk})
        for kind, post in (("jobs", self.job), ("exams", self.exam)):
            full = self.client.get(reverse("admin-content-list", kwargs={"kind": kind}))
            self.assertEqual(full.status_code, 200)
            old = full.data["results"][0]
            self.assertEqual({key: value for key, value in rows[post.pk].items() if key not in ("seo_score", "author_label", "is_own")},
                             {key: old[key] for key in rows[post.pk] if key not in ("seo_score", "author_label", "is_own")})
            self.assertIn(rows[post.pk]["seo_score"], range(0, 101, 10))
            self.assertNotIn("body_en", rows[post.pk])
            self.assertNotIn("job_details", rows[post.pk])
