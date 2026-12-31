from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import AdminIdentity, Category, Post, PostVersion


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
        with self.assertNumQueries(2):
            response = self.client.get(reverse("admin-post-listing"))
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        rows = {row["id"]: row for row in response.data}
        self.assertEqual(set(rows), {self.job.pk, self.exam.pk})
        for kind, post in (("jobs", self.job), ("exams", self.exam)):
            full = self.client.get(reverse("admin-content-list", kwargs={"kind": kind}))
            self.assertEqual(full.status_code, 200)
            old = full.data["results"][0]
            # The compact management listing intentionally projects the working title.
            excluded = ("seo_score", "author_label", "is_own", "revision_author_label", "publisher_label", "title_en", "title_mr", "latest_version_updated_at")
            self.assertEqual({key: value for key, value in rows[post.pk].items() if key not in excluded},
                             {key: old[key] for key in rows[post.pk] if key not in excluded})
            self.assertEqual(rows[post.pk]["title_en"], "Draft" if post.pk == self.job.pk else post.title_en)
            self.assertIsInstance(rows[post.pk]["seo_score"], int)
            self.assertIn(rows[post.pk]["seo_score"], range(101))
            self.assertNotIn("body_en", rows[post.pk])
            self.assertNotIn("job_details", rows[post.pk])


    def test_compact_author_attribution_remains_one_query(self):
        AdminIdentity.objects.create(auth_user_id="admin", full_name="Original Author")
        AdminIdentity.objects.create(auth_user_id="staff", full_name="Revision Author")
        AdminIdentity.objects.create(auth_user_id="publisher", full_name="Publishing Admin")
        PostVersion.objects.create(post=self.job, version_number=2, payload={}, is_published=True,
                                   created_by_auth_id="staff", published_by_auth_id="publisher")
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        # Match the existing compact listing contract: SEO scores are cached
        # after the first request; author attribution must not add SQL queries.
        initial = self.client.get(reverse("admin-post-listing"))
        self.assertEqual(initial.status_code, 200, initial.data)
        with self.assertNumQueries(1):
            response = self.client.get(reverse("admin-post-listing"))
        self.assertEqual(response.status_code, 200, response.data)
        rows = {row["id"]: row for row in response.data}
        self.assertEqual(rows[self.job.pk]["author_label"], "Original Author")
        self.assertEqual(rows[self.job.pk]["revision_author_label"], "Revision Author")
        self.assertEqual(rows[self.job.pk]["publisher_label"], "Publishing Admin")
        self.assertEqual(rows[self.exam.pk]["revision_author_label"], "Original Author")
        self.assertIsNone(rows[self.exam.pk]["publisher_label"])

    def test_legacy_published_revision_appears_as_edited_and_matches_saved_seo(self):
        from django.utils import timezone
        post = Post.objects.create(category=self.job.category, title_en="Original published title",
                                   slug="legacy-working", owner_auth_id="another-admin",
                                   status=Post.Status.PUBLISHED, published_at=timezone.now())
        pending = PostVersion.objects.create(post=post, version_number=1, content_major=1, content_minor=1,
                                             created_by_auth_id="admin", payload={"title_en": "Updated private title",
                                             "meta_title_en": "Updated private SEO title"})
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        rows = {row["id"]: row for row in self.client.get(reverse("admin-post-listing")).data}
        row = rows[post.pk]
        self.assertTrue(row["has_unpublished_changes"])
        self.assertEqual(row["title_en"], "Updated private title")
        self.assertEqual(row["working_version"], "1.01")
        self.assertEqual(row["latest_version_number"], pending.version_number)
        latest = self.client.get(reverse("post-seo-audit", args=["post", post.pk]))
        live = self.client.get(reverse("post-seo-audit", args=["post", post.pk]), {"document": "published"})
        self.assertEqual(latest.data["score"], row["seo_score"])
        self.assertEqual(latest.data["status"], "edited")
        self.assertEqual(latest.data["effective_title"], "Updated private SEO title")
        self.assertEqual(live.data["title"], "Original published title")
        post.refresh_from_db()
        self.assertEqual(post.title_en, "Original published title")
        self.assertEqual(post.status, Post.Status.PUBLISHED)
