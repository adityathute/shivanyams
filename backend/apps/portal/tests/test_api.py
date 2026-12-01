from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.portal.models import Category, JobDetails, Post, VideoDetails


class PublicLaunchAPITests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.jobs = Category.objects.create(name_en="Jobs", slug="jobs")
        cls.videos = Category.objects.create(name_en="Videos", slug="videos")
        for category in (cls.jobs, cls.videos):
            for suffix, status, active, published in (
                ("public", Post.Status.PUBLISHED, True, True),
                ("draft", Post.Status.DRAFT, True, False),
                ("inactive", Post.Status.PUBLISHED, False, True),
                ("undated", Post.Status.PUBLISHED, True, False),
            ):
                post = Post.objects.create(
                    category=category, owner_auth_id="test-owner",
                    title_en=f"Recruitment tutorial {category.slug} {suffix}",
                    slug=f"{category.slug}-{suffix}", status=status,
                    is_active=active, published_at=timezone.now() if published else None,
                )
                if suffix == "public":
                    if category == cls.jobs:
                        JobDetails.objects.create(post=post, total_vacancies=12)
                    else:
                        VideoDetails.objects.create(
                            post=post, video_url="https://example.com/video",
                            available_languages=["en", "mr", "hi"],
                        )

    def list_url(self, kind):
        return reverse("content-list", kwargs={"kind": kind})

    def detail_url(self, kind, slug):
        return reverse("content-detail", kwargs={"kind": kind, "slug": slug})

    def test_other_public_categories_follow_publication_status(self):
        for kind in ("schemes", "exams", "admit-cards", "results", "guides", "tools"):
            with self.subTest(kind=kind):
                category = Category.objects.create(name_en=kind.title(), slug=kind)
                post = Post.objects.create(
                    category=category, owner_auth_id="fixture", title_en="Fixture",
                    slug=f"{kind}-fixture", status=Post.Status.PUBLISHED,
                    published_at=timezone.now(),
                )
                self.assertEqual(self.client.get(self.list_url(kind)).data["count"], 1)
                self.assertEqual(self.client.get(self.detail_url(kind, post.slug)).status_code, 200)
                post.status = Post.Status.DRAFT
                post.save()
                self.assertEqual(self.client.get(self.list_url(kind)).data["count"], 0)
                self.assertEqual(self.client.get(self.detail_url(kind, post.slug)).status_code, 404)

    def test_health(self):
        response = self.client.get("/health/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], "ok")

    def test_public_jobs_list(self):
        response = self.client.get(self.list_url("jobs"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual([row["slug"] for row in response.data["results"]], ["jobs-public"])

    def test_public_videos_list(self):
        response = self.client.get(self.list_url("videos"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual([row["slug"] for row in response.data["results"]], ["videos-public"])

    def test_video_requires_web_link_but_thumbnail_is_optional(self):
        video = VideoDetails.objects.get(post__slug="videos-public")
        for url, embed, expected in (
            ("", "", 0),
            ("ftp://example.com/file", "", 0),
            ("", "https://example.com/embed", 1),
        ):
            with self.subTest(url=url, embed=embed):
                video.video_url, video.embed_url = url, embed
                video.save()
                self.assertEqual(self.client.get(self.list_url("videos")).data["count"], expected)
                detail = self.client.get(self.detail_url("videos", "videos-public"))
                self.assertEqual(detail.status_code, 200 if expected else 404)

    def test_job_detail(self):
        response = self.client.get(self.detail_url("jobs", "jobs-public"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["job_details"]["total_vacancies"], 12)

    def test_video_detail(self):
        response = self.client.get(self.detail_url("videos", "videos-public"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["video_details"]["available_languages"], ["en", "mr", "hi"])

    def test_nonpublic_details_are_hidden(self):
        for kind in ("jobs", "videos"):
            for suffix in ("draft", "inactive", "undated"):
                with self.subTest(kind=kind, suffix=suffix):
                    response = self.client.get(self.detail_url(kind, f"{kind}-{suffix}"))
                    self.assertEqual(response.status_code, 404)

    def test_wrong_category_detail(self):
        self.assertEqual(self.client.get(self.detail_url("jobs", "videos-public")).status_code, 404)
        self.assertEqual(self.client.get(self.detail_url("videos", "jobs-public")).status_code, 404)

    def test_missing_slug(self):
        for kind in ("jobs", "videos"):
            with self.subTest(kind=kind):
                self.assertEqual(self.client.get(self.detail_url(kind, "missing")).status_code, 404)

    def test_unknown_category(self):
        self.assertEqual(self.client.get(self.list_url("unknown")).status_code, 404)

    def test_inactive_category(self):
        Category.objects.filter(pk=self.jobs.pk).update(is_active=False)
        self.assertEqual(self.client.get(self.list_url("jobs")).status_code, 404)
        self.assertEqual(self.client.get(self.detail_url("jobs", "jobs-public")).status_code, 404)

    def test_pagination(self):
        for i in range(20):
            Post.objects.create(
                category=self.jobs, owner_auth_id="test-owner",
                title_en=f"Extra job {i}", slug=f"extra-job-{i}",
                status=Post.Status.PUBLISHED, published_at=timezone.now(),
            )
        first = self.client.get(self.list_url("jobs"))
        second = self.client.get(self.list_url("jobs"), {"page": 2})
        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(first.data["count"], 21)
        self.assertEqual(len(first.data["results"]), 20)
        self.assertEqual(len(second.data["results"]), 1)
        self.assertIsNotNone(first.data["next"])
        self.assertIsNone(second.data["next"])
        self.assertTrue(
            {row["id"] for row in first.data["results"]}.isdisjoint(
                row["id"] for row in second.data["results"]
            )
        )

    def test_search_suggestions_hide_nonpublic_posts(self):
        response = self.client.get(reverse("search-suggestions"), {"q": "Recruitment tutorial"})
        self.assertEqual(response.status_code, 200)
        suggestions = response.data["suggestions"]
        for kind in ("jobs", "videos"):
            self.assertIn(f"Recruitment tutorial {kind} public", suggestions)
            for suffix in ("draft", "inactive", "undated"):
                self.assertNotIn(f"Recruitment tutorial {kind} {suffix}", suggestions)

    def test_short_search_query(self):
        response = self.client.get(reverse("search-suggestions"), {"q": "r"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["suggestions"], [])
