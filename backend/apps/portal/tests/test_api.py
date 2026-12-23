# File Location: shivanyams/backend/apps/portal/tests/test_api.py
# References: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2), read-only.
# Repository Commit: 6d46cf2f9c13fe926ae3b7253f2bd349d49a05e9
# Cleanup Status: Cleanup Pending
# Cleanup Info: Public/admin revision, draft isolation, metrics and no-store API regression tests. UI/CSS: 0. Tests not yet executed. E: contact reply failure and retry regression; no real SMTP. UI/SDK/CSS: 0. Runtime pending. F: Apply owner-provided Ruff multiline import formatting; test behavior unchanged. UI/SDK/custom/CSS: 0. Local verification pending. C: Extend existing video visibility test to cover listing, detail, revision and IndexNow path parity. UI/SDK/custom/CSS: 0. New regression execution pending. Security: four search visibility, private history and contact validation regression tests; runtime pending.

import gzip
import json
from unittest.mock import patch

from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.indexnow import public_post_path
from apps.portal.models import (
    Category,
    ContactMessage,
    JobDetails,
    JobPost,
    Post,
    PostRelation,
    PostVersion,
    SearchHistory,
    VideoDetails,
)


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

    def test_public_revision_tracks_only_public_content_and_separates_views(self):
        url = reverse("content-revision")
        first = self.client.get(url)
        self.assertEqual(first.status_code, 200)
        self.assertIn("no-store", first["Cache-Control"])
        baseline = first.data["revision"]
        view_revision = first.data["views_revision"]
        unchanged = self.client.get(url, {"views_revision": view_revision})
        self.assertEqual(unchanged.data["revision"], baseline)
        self.assertNotIn("view_counts", unchanged.data)
        draft = Post.objects.get(slug="jobs-draft")
        draft.title_en = "Not public yet"
        draft.save()
        self.assertEqual(self.client.get(url).data["revision"], baseline)
        post = Post.objects.get(slug="jobs-public")
        Post.objects.filter(pk=post.pk).update(views_count=17)
        viewed = self.client.get(url, {"views_revision": view_revision})
        self.assertEqual(viewed.data["revision"], baseline)
        self.assertNotEqual(viewed.data["views_revision"], view_revision)
        self.assertEqual(viewed.data["view_counts"][str(post.pk)], 17)
        post.refresh_from_db()
        post.title_en = "Published title changed"
        post.save()
        changed = self.client.get(url).data["revision"]
        self.assertNotEqual(changed, baseline)
        post.is_active = False
        post.save()
        inactive = self.client.get(url).data["revision"]
        self.assertNotEqual(inactive, changed)
        self.assertNotIn(str(post.pk), self.client.get(url).data["view_counts"])
        Post.objects.get(slug="videos-public").delete()
        self.assertNotEqual(self.client.get(url).data["revision"], inactive)

    def test_admin_revision_requires_admin_and_tracks_draft_versions(self):
        url = reverse("admin-content-revision")
        self.assertIn(self.client.get(url).status_code, (401, 403))
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        first = self.client.get(url)
        self.assertEqual(first.status_code, 200)
        self.assertIn("no-store", first["Cache-Control"])
        baseline = first.data["revision"]
        post = Post.objects.get(slug="jobs-public")
        version = PostVersion.objects.create(post=post, version_number=1, payload={"title_en": "Draft"}, created_by_auth_id="admin")
        changed = self.client.get(url).data["revision"]
        self.assertNotEqual(changed, baseline)
        version.payload = {"title_en": "Edited draft"}
        version.save()
        self.assertNotEqual(self.client.get(url).data["revision"], changed)
        self.client.force_authenticate(user=None)

    def test_public_content_response_disallows_persistent_http_cache(self):
        for url in (self.list_url("jobs"), self.detail_url("jobs", "jobs-public")):
            response = self.client.get(url)
            self.assertEqual(response.status_code, 200)
            self.assertIn("no-store", response["Cache-Control"])
            self.assertIn("private", response["Cache-Control"])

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
            ("https:///missing-host", "", 0),
            ("https://?missing-host", "", 0),
            (" https://example.com/video", "", 0),
            ("HTTP://example.com/video", "", 1),
            ("", "HTTPS://example.com/embed", 1),
            ("", "https://example.com/embed", 1),
        ):
            with self.subTest(url=url, embed=embed):
                video.video_url, video.embed_url = url, embed
                video.save()
                self.assertEqual(self.client.get(self.list_url("videos")).data["count"], expected)
                detail = self.client.get(self.detail_url("videos", "videos-public"))
                self.assertEqual(detail.status_code, 200 if expected else 404)
                revision = self.client.get(reverse("content-revision"))
                self.assertEqual(revision.status_code, 200)
                self.assertEqual(str(video.post_id) in revision.data["view_counts"], bool(expected))
                self.assertEqual(public_post_path(video.post), "/videos/videos-public" if expected else None)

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

    def test_compact_public_listing_skips_unused_queries_without_changing_response(self):
        from apps.portal.views import public_posts_for_kind

        for kind in ("jobs", "videos"):
            with self.subTest(kind=kind):
                url = self.list_url(kind)
                params = {"compact": 1, "page_size": 50}
                # Compare with the previous full-prefetch queryset while using
                # exactly the same compact serializer, filters and pagination.
                with patch(
                    "apps.portal.views.public_posts_for_kind",
                    side_effect=lambda kind, **kwargs: public_posts_for_kind(kind),
                ), CaptureQueriesContext(connection) as baseline_queries:
                    baseline = self.client.get(url, params)
                with CaptureQueriesContext(connection) as optimized_queries:
                    optimized = self.client.get(url, params)
                self.assertEqual(baseline.status_code, 200)
                self.assertEqual(optimized.status_code, 200)
                self.assertEqual(baseline.json(), optimized.json())
                self.assertLess(len(optimized_queries), len(baseline_queries))
                self.assertIn("no-store", optimized["Cache-Control"])
                row = optimized.data["results"][0]
                self.assertNotIn("body_en", row)
                self.assertNotIn("faqs", row)
                self.assertIn("important_dates", row)
                self.assertIn("related_posts", row)

        # A compact parameter must never truncate an ordinary detail response.
        detail = self.client.get(self.detail_url("jobs", "jobs-public"), {"compact": 1})
        self.assertEqual(detail.status_code, 200)
        self.assertIn("body_en", detail.data)
        self.assertIn("faqs", detail.data)

    def test_ssr_detail_serializer_reuses_fields_not_row_values(self):
        from apps.portal.serializers import VideoDetailsSerializer

        second = Post.objects.create(
            category=self.videos, owner_auth_id="test-owner",
            title_en="Second public video", slug="videos-second",
            status=Post.Status.PUBLISHED, published_at=timezone.now(),
        )
        VideoDetails.objects.create(
            post=second, video_url="https://example.com/second",
            available_languages=["mr"],
        )
        url = self.list_url("videos")
        ordinary = self.client.get(url, {"compact": 1})
        with patch(
            "apps.portal.serializers.VideoDetailsSerializer",
            wraps=VideoDetailsSerializer,
        ) as serializer_factory:
            ssr = self.client.get(url, {"compact": 1, "ssr": 1})
            self.assertEqual(serializer_factory.call_count, 1)
        self.assertEqual(ordinary.status_code, 200)
        self.assertEqual(ssr.status_code, 200)
        self.assertEqual(ssr.data["count"], 2)
        expected = {}
        for row in ordinary.data["results"]:
            projected = dict(row)
            projected.pop("related_posts")
            projected.pop("workflow_connections")
            expected[row["slug"]] = projected
        self.assertEqual(
            {row["slug"]: row for row in ssr.data["results"]},
            expected,
        )
        self.assertEqual(
            {row["video_details"]["video_url"] for row in ssr.data["results"]},
            {"https://example.com/video", "https://example.com/second"},
        )
        self.assertEqual(
            {row["slug"]: row["video_details"]["available_languages"] for row in ssr.data["results"]},
            {"videos-public": ["en", "mr", "hi"], "videos-second": ["mr"]},
        )

    def test_ssr_projection_preserves_listing_metadata_and_avoids_unused_graphs(self):
        job = Post.objects.get(slug="jobs-public")
        details = job.job_details
        details.apply_url = "https://example.com/apply"
        details.official_notification_url = "https://example.com/notice"
        details.official_website = "https://example.com/"
        details.save()
        JobPost.objects.create(job=details, post_number="1", post_name_en="Example")
        PostRelation.objects.create(
            source_post=job, target_post=Post.objects.get(slug="videos-public"),
            relation_type=PostRelation.RelationType.VIDEO,
        )
        url = self.list_url("jobs")
        with CaptureQueriesContext(connection) as full_queries:
            ordinary = self.client.get(url, {"compact": 1})
        with CaptureQueriesContext(connection) as ssr_queries:
            projected = self.client.get(url, {"compact": 1, "ssr": 1})
        self.assertEqual(ordinary.status_code, 200)
        self.assertEqual(projected.status_code, 200)
        self.assertEqual(ordinary.data["count"], projected.data["count"])
        self.assertLess(len(ssr_queries), len(full_queries))
        original = dict(ordinary.data["results"][0])
        self.assertTrue(original["related_posts"])
        self.assertTrue(original["job_details"]["posts"])
        job_fields = ("apply_url", "official_notification_url", "official_website",
                      "applications_open", "total_vacancies")
        original["job_details"] = {key: original["job_details"][key] for key in job_fields}
        original.pop("related_posts")
        original.pop("workflow_connections")
        self.assertEqual(projected.data["results"][0], original)
        self.assertIn("no-store", projected["Cache-Control"])

        # The opt-in projection is only for anonymous compact LIST responses.
        ordinary_list = self.client.get(url, {"ssr": 1})
        detail = self.client.get(self.detail_url("jobs", "jobs-public"), {"compact": 1, "ssr": 1})
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        authenticated = self.client.get(url, {"compact": 1, "ssr": 1})
        self.client.force_authenticate(user=None)
        for response, row in (
            (ordinary_list, ordinary_list.data["results"][0]),
            (detail, detail.data),
            (authenticated, authenticated.data["results"][0]),
        ):
            self.assertEqual(response.status_code, 200)
            self.assertIn("body_en", row)
            self.assertIn("related_posts", row)
            self.assertTrue(row["job_details"]["posts"])

    def test_compact_legacy_version_labels_do_not_query_history_per_post(self):
        legacy = Post.objects.get(slug="jobs-public")
        Post.objects.filter(pk=legacy.pk).update(content_major=0, content_minor=1)
        for index in range(5):
            post = Post.objects.create(
                category=self.jobs, owner_auth_id="test-owner",
                title_en=f"Version fixture {index}", slug=f"version-fixture-{index}",
                status=Post.Status.PUBLISHED, published_at=timezone.now(),
                content_major=0, content_minor=1,
            )
            if index in (0, 1):
                PostVersion.objects.create(
                    post=post, version_number=1, payload={}, created_by_auth_id="test-owner",
                    published_at=timezone.now() if index == 0 else None,
                    is_published=False,
                )
        modern = Post.objects.get(slug="version-fixture-4")
        Post.objects.filter(pk=modern.pk).update(content_major=2, content_minor=3)
        expected = {
            "jobs-public": "1.00",
            "version-fixture-0": "0.01",  # formerly published history counts
            "version-fixture-1": "1.00",  # draft-only history does not count
            "version-fixture-2": "1.00",
            "version-fixture-3": "1.00",
            "version-fixture-4": "2.03",
        }
        for params in ({"compact": 1}, {"compact": 1, "ssr": 1}):
            with self.subTest(params=params):
                with CaptureQueriesContext(connection) as queries:
                    response = self.client.get(self.list_url("jobs"), params)
                self.assertEqual(response.status_code, 200)
                rows = response.data["results"]
                self.assertEqual({row["slug"]: row["content_version"] for row in rows}, expected)
                self.assertEqual({row["slug"]: row["working_version"] for row in rows}, expected)
                history_table = PostVersion._meta.db_table
                history_queries = [query["sql"] for query in queries.captured_queries
                                   if history_table in query["sql"]]
                self.assertEqual(len(history_queries), 1, history_queries)
                self.assertIn("EXISTS", history_queries[0].upper())

    def test_compact_public_wire_compression_is_lossless_and_opt_in(self):
        url = self.list_url("jobs")
        params = {"compact": 1, "page_size": 50, "wire": "gzip"}
        plain = self.client.get(url, params, HTTP_ACCEPT_ENCODING="identity")
        compressed = self.client.get(url, params, HTTP_ACCEPT_ENCODING="gzip")
        self.assertEqual(plain.status_code, 200)
        self.assertEqual(compressed.status_code, 200)
        self.assertEqual(compressed["Content-Encoding"], "gzip")
        self.assertIn("accept-encoding", compressed["Vary"].lower())
        self.assertIn("no-store", compressed["Cache-Control"])
        self.assertEqual(json.loads(gzip.decompress(compressed.content)), plain.json())
        self.assertLess(len(compressed.content), len(plain.content))
        self.assertFalse(plain.has_header("Content-Encoding"))
        ordinary = self.client.get(url, {"compact": 1}, HTTP_ACCEPT_ENCODING="gzip")
        self.assertFalse(ordinary.has_header("Content-Encoding"))
        ssr = self.client.get(url, {**params, "ssr": 1}, HTTP_ACCEPT_ENCODING="gzip")
        self.assertFalse(ssr.has_header("Content-Encoding"))
        detail = self.client.get(self.detail_url("jobs", "jobs-public"), params, HTTP_ACCEPT_ENCODING="gzip")
        self.assertEqual(detail.status_code, 200)
        self.assertFalse(detail.has_header("Content-Encoding"))

    def test_compact_public_page_size_is_opt_in_and_bounded(self):
        for i in range(54):
            Post.objects.create(
                category=self.jobs, owner_auth_id="test-owner",
                title_en=f"Batch job {i}", slug=f"batch-job-{i}",
                status=Post.Status.PUBLISHED, published_at=timezone.now(),
            )
        url = self.list_url("jobs")
        default = self.client.get(url, {"page_size": 50})
        compact_default = self.client.get(url, {"compact": 1})
        first = self.client.get(url, {"compact": 1, "page_size": 1000})
        second = self.client.get(url, {"compact": 1, "page_size": 1000, "page": 2})
        self.assertEqual(default.status_code, 200)
        self.assertEqual(len(default.data["results"]), 20)
        self.assertEqual(len(compact_default.data["results"]), 20)
        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(first.data["count"], 55)
        self.assertEqual(len(first.data["results"]), 50)
        self.assertEqual(len(second.data["results"]), 5)
        self.assertIsNotNone(first.data["next"])
        self.assertIsNone(second.data["next"])
        ids = {row["id"] for row in first.data["results"]}
        self.assertTrue(ids.isdisjoint(row["id"] for row in second.data["results"]))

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

    def test_search_excludes_disabled_categories_and_unplayable_videos(self):
        url = reverse("search-suggestions")
        video = VideoDetails.objects.get(post__slug="videos-public")
        video.video_url = ""
        video.embed_url = ""
        video.save()
        self.assertNotIn(
            "Recruitment tutorial videos public",
            self.client.get(url, {"q": "Recruitment tutorial"}).data["suggestions"],
        )
        self.jobs.is_active = False
        self.jobs.save()
        self.assertEqual(
            self.client.get(url, {"q": "Recruitment tutorial"}).data["suggestions"], [],
        )


class InputSecurityTests(APITestCase):
    def test_search_history_rejects_invalid_values(self):
        self.client.force_authenticate(user=ExternalAuthUser("owner"))
        url = reverse("search-history")
        for value in (None, 123, {}, [], "bad\x00query", "ß" * 101):
            with self.subTest(value=value):
                self.assertEqual(self.client.post(url, {"query": value}, format="json").status_code, 400)
        self.assertEqual(self.client.post(url, [], format="json").status_code, 400)
        self.assertFalse(SearchHistory.objects.exists())

    def test_search_history_private_and_delete_validation(self):
        row = SearchHistory.objects.create(user_auth_id="other", query="Private", normalized_query="private")
        self.client.force_authenticate(user=ExternalAuthUser("owner"))
        url = reverse("search-history")
        self.assertEqual(self.client.post(url, {"query": "Public jobs"}, format="json").status_code, 200)
        response = self.client.get(url)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertEqual([item["query"] for item in response.data], ["Public jobs"])
        for value in ("abc", "-1", "0", "9" * 30, "9223372036854775808"):
            with self.subTest(value=value):
                self.assertEqual(self.client.delete(f"{url}?id={value}").status_code, 400)
        self.assertEqual(self.client.delete(f"{url}?id={row.pk}").status_code, 404)
        self.assertTrue(SearchHistory.objects.filter(pk=row.pk).exists())

    def test_contact_rejects_invalid_fields_without_writes(self):
        url = reverse("contact-messages")
        valid = {
            "name": "Example", "email": "example@example.com", "category": "general",
            "subject": "Question", "message": "Please help.",
        }
        for key, value in (
            ("rating", "x" * 41), ("email", "a" * 250 + "@example.com"),
            ("message", None), ("subject", {}), ("name", "bad\x00name"),
        ):
            with self.subTest(key=key, value=value):
                self.assertEqual(self.client.post(url, {**valid, key: value}, format="json").status_code, 400)
        self.assertEqual(self.client.post(url, [], format="json").status_code, 400)
        self.assertFalse(ContactMessage.objects.exists())
        self.assertEqual(self.client.post(url, valid, format="json").status_code, 201)
        self.assertEqual(ContactMessage.objects.count(), 1)


class ContactReplyFailureTests(APITestCase):
    def test_delivery_failure_preserves_message_and_allows_retry(self):
        self.client.force_authenticate(
            user=ExternalAuthUser("admin", {"roles": ["admin"]})
        )
        item = ContactMessage.objects.create(
            submission_type=ContactMessage.SubmissionType.CONTACT,
            name="Example", email="example@example.com", category="general",
            subject="Question", message="Please help.",
        )
        url = reverse("admin-contact-messages")
        payload = {"id": item.pk, "action": "reply", "reply": "Thank you."}
        with patch("apps.portal.views.send_mail", side_effect=RuntimeError("private backend details")):
            with self.assertLogs("apps.portal.views", level="WARNING") as captured:
                response = self.client.patch(url, payload, format="json")
        self.assertEqual(response.status_code, 503)
        self.assertIn("RuntimeError", captured.output[0])
        self.assertNotIn("private backend details", captured.output[0])
        item.refresh_from_db()
        self.assertEqual(item.status, ContactMessage.Status.NEW)
        self.assertEqual(item.admin_reply, "")
        self.assertIsNone(item.replied_at)
        with patch("apps.portal.views.send_mail", return_value=1):
            response = self.client.patch(url, payload, format="json")
        self.assertEqual(response.status_code, 200)
        item.refresh_from_db()
        self.assertEqual(item.status, ContactMessage.Status.REPLIED)
        self.assertEqual(item.admin_reply, "Thank you.")
        self.assertIsNotNone(item.replied_at)
