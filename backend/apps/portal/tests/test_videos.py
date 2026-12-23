from datetime import date, timedelta

from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, Post, PostStatusHistory, VideoDetails


class VideoWorkflowTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.category = Category.objects.create(name_en="Videos", slug="videos")

    def setUp(self):
        self.admin = ExternalAuthUser("test-admin", {"roles": ["admin"]})
        self.client.force_authenticate(user=self.admin)
        self.list_url = reverse("admin-content-list", kwargs={"kind": "videos"})
        self.payload = {
            "title_en": "Application tutorial",
            "title_mr": "अर्ज मार्गदर्शिका",
            "title_hi": "आवेदन मार्गदर्शिका",
            "slug": "application-tutorial",
            "video_details": {
                "provider": "youtube",
                "video_url": "https://www.youtube.com/watch?v=abcdefghijk",
                "embed_url": "https://www.youtube.com/embed/abcdefghijk",
                "thumbnail_url": "https://example.com/thumbnail.jpg",
                "duration_seconds": 60,
                "available_languages": ["en", "mr", "hi"],
            },
        }

    def create_video(self):
        response = self.client.post(self.list_url, self.payload, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        return Post.objects.get(slug=self.payload["slug"])

    def detail_url(self, post, public=False):
        return reverse("content-detail" if public else "admin-content-detail",
                       kwargs={"kind": "videos", "slug": post.slug})

    def review(self, post, status):
        return self.client.post(reverse("admin-post-review", kwargs={"post_id": post.pk}),
                                {"status": status}, format="json")

    def test_create_video_draft_with_metadata(self):
        post = self.create_video()
        self.assertEqual(post.category_id, self.category.pk)
        self.assertEqual(post.owner_auth_id, "test-admin")
        self.assertEqual(post.status, Post.Status.DRAFT)
        self.assertIsNone(post.published_at)
        for field, value in self.payload["video_details"].items():
            self.assertEqual(getattr(post.video_details, field), value)
        self.assertEqual(post.title_mr, self.payload["title_mr"])
        self.assertEqual(post.title_hi, self.payload["title_hi"])

    def test_verified_upload_date_round_trip(self):
        self.payload["video_details"]["upload_date"] = "2020-02-29"
        post = self.create_video()
        self.assertEqual(post.video_details.upload_date, date(2020, 2, 29))
        response = self.client.patch(self.detail_url(post), {"title_en": "Revised tutorial"}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(VideoDetails.objects.get(post=post).upload_date, date(2020, 2, 29))
        self.assertEqual(self.review(post, Post.Status.PUBLISHED).status_code, 200)
        self.client.force_authenticate(user=None)
        response = self.client.get(self.detail_url(post, public=True))
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["video_details"]["upload_date"], "2020-02-29")

    def test_unknown_upload_date_and_explicit_clear(self):
        post = self.create_video()
        self.assertIsNone(post.video_details.upload_date)
        for value in ("2020-02-29", None):
            response = self.client.patch(self.detail_url(post), {
                "video_details": {"upload_date": value},
            }, format="json")
            self.assertEqual(response.status_code, 200, response.data)
            self.assertEqual(response.data["video_details"]["upload_date"], value)
            saved = post.versions.order_by("-version_number").first()
            self.assertEqual(saved.payload["video_details"]["upload_date"], value)
            self.assertEqual(VideoDetails.objects.get(post=post).upload_date, date.fromisoformat(value) if value else None)
        self.assertIsNone(VideoDetails.objects.get(post=post).upload_date)

    def test_invalid_or_future_upload_date_rejected(self):
        for value in ("2023-02-29", "", "not-a-date", (timezone.localdate() + timedelta(days=1)).isoformat()):
            with self.subTest(value=value):
                self.payload["video_details"]["upload_date"] = value
                response = self.client.post(self.list_url, self.payload, format="json")
                self.assertEqual(response.status_code, 400, response.data)
                self.assertFalse(Post.objects.exists())

    def test_replacement_video_clears_unspecified_old_upload_date(self):
        self.payload["video_details"]["upload_date"] = "2020-02-29"
        post = self.create_video()
        response = self.client.patch(self.detail_url(post), {
            "video_details": {"video_url": "https://example.com/replacement.mp4"},
        }, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertIsNone(VideoDetails.objects.get(post=post).upload_date)

    def test_blank_video_url_allowed_for_draft(self):
        self.payload["video_details"]["video_url"] = ""
        post = self.create_video()
        self.assertEqual(post.video_details.video_url, "")
        self.assertEqual(post.status, Post.Status.DRAFT)
        self.assertEqual(self.client.get(self.detail_url(post, public=True)).status_code, 404)

    def test_create_cannot_override_draft_status(self):
        self.payload["status"] = Post.Status.PUBLISHED
        post = self.create_video()
        self.assertEqual(post.status, Post.Status.DRAFT)
        self.assertIsNone(post.published_at)

    def test_edit_title_preserves_video_metadata(self):
        post = self.create_video()
        response = self.client.patch(self.detail_url(post), {"title_en": "Updated tutorial"}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        post.refresh_from_db()
        self.assertEqual(post.title_en, "Updated tutorial")
        for field, value in self.payload["video_details"].items():
            self.assertEqual(getattr(post.video_details, field), value)

    def test_edit_video_languages_and_url(self):
        post = self.create_video()
        new_url = "https://example.com/new-video"
        response = self.client.patch(self.detail_url(post), {
            "video_details": {"video_url": new_url, "available_languages": ["mr"]},
        }, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        post.refresh_from_db()
        self.assertEqual(post.video_details.video_url, new_url)
        self.assertEqual(post.video_details.available_languages, ["mr"])
        self.assertEqual(post.video_details.thumbnail_url, self.payload["video_details"]["thumbnail_url"])
        self.assertEqual(VideoDetails.objects.filter(post=post).count(), 1)

    def test_invalid_video_url_rejected(self):
        self.payload["video_details"]["video_url"] = "not-a-url"
        response = self.client.post(self.list_url, self.payload, format="json")
        self.assertEqual(response.status_code, 400, response.data)
        self.assertFalse(Post.objects.exists())

    def test_invalid_provider_rejected(self):
        self.payload["video_details"]["provider"] = "invalid-provider"
        response = self.client.post(self.list_url, self.payload, format="json")
        self.assertEqual(response.status_code, 400, response.data)
        self.assertFalse(Post.objects.exists())

    def test_duplicate_slug_rejected(self):
        self.create_video()
        response = self.client.post(self.list_url, self.payload, format="json")
        self.assertEqual(response.status_code, 400, response.data)
        self.assertEqual(Post.objects.count(), 1)

    def test_publish_and_archive_visibility(self):
        post = self.create_video()
        self.assertEqual(self.client.get(self.detail_url(post, public=True)).status_code, 404)
        response = self.review(post, Post.Status.PUBLISHED)
        self.assertEqual(response.status_code, 200, response.data)
        post.refresh_from_db()
        self.assertIsNotNone(post.published_at)
        self.assertEqual(post.published_by_auth_id, "test-admin")
        self.assertTrue(PostStatusHistory.objects.filter(
            post=post, previous_status=Post.Status.DRAFT,
            new_status=Post.Status.PUBLISHED,
        ).exists())
        self.client.force_authenticate(user=None)
        response = self.client.get(self.detail_url(post, public=True))
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["video_details"]["available_languages"], ["en", "mr", "hi"])
        self.client.force_authenticate(user=self.admin)
        response = self.review(post, Post.Status.ARCHIVED)
        self.assertEqual(response.status_code, 200, response.data)
        post.refresh_from_db()
        self.assertIsNone(post.published_at)
        self.assertEqual(self.client.get(self.detail_url(post, public=True)).status_code, 404)

    def test_delete_draft_removes_video_details(self):
        post = self.create_video()
        response = self.client.delete(self.detail_url(post))
        self.assertEqual(response.status_code, 204)
        self.assertFalse(Post.objects.filter(pk=post.pk).exists())
        self.assertFalse(VideoDetails.objects.filter(post_id=post.pk).exists())


    def test_verified_timestamp_round_trip_and_clear(self):
        self.payload["video_details"]["upload_datetime"] = "2020-02-29T23:45:00+05:30"
        post = self.create_video()
        self.assertEqual(post.video_details.upload_date, date(2020, 2, 29))
        self.assertEqual(post.video_details.upload_datetime, "2020-02-29T23:45:00+05:30")
        response = self.client.patch(self.detail_url(post), {"video_details": {"video_url": "https://example.com/replacement.mp4"}}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(VideoDetails.objects.get(post=post).upload_datetime, "")

    def test_timestamp_rejects_unknown_offset_invalid_date_and_mismatch(self):
        for stamp in ("2020-02-29", "2020-02-29T12:30:00", "2023-02-29T12:30:00Z", "2020-02-29T12:30:00-00:00", "2999-01-01T12:30:00Z"):
            self.payload["video_details"]["upload_datetime"] = stamp
            response = self.client.post(self.list_url, self.payload, format="json")
            self.assertEqual(response.status_code, 400, response.data)
        self.payload["video_details"].update(upload_datetime="2020-02-29T12:30:00Z", upload_date="2020-02-28")
        response = self.client.post(self.list_url, self.payload, format="json")
        self.assertEqual(response.status_code, 400, response.data)
