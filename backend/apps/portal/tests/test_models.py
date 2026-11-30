from datetime import date

from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models.deletion import ProtectedError
from django.test import TestCase

from apps.portal.models import Category, JobDetails, JobPost, Post, VideoDetails


class LaunchModelTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.jobs = Category.objects.create(name_en="Jobs", slug="jobs")
        cls.videos = Category.objects.create(name_en="Videos", slug="videos")
        cls.job_post = Post.objects.create(
            category=cls.jobs, owner_auth_id="test-owner",
            title_en="Test recruitment", slug="test-recruitment",
        )
        cls.video_post = Post.objects.create(
            category=cls.videos, owner_auth_id="test-owner",
            title_en="Test tutorial", slug="test-tutorial",
        )
        cls.job = JobDetails.objects.create(post=cls.job_post)

    def test_category_defaults(self):
        self.assertTrue(self.jobs.is_active)
        self.assertEqual(self.jobs.sort_order, 0)
        self.assertEqual(str(self.jobs), "Jobs")

    def test_category_requires_name(self):
        with self.assertRaises(ValidationError) as error:
            Category(slug="unnamed").full_clean()
        self.assertIn("name_en", error.exception.message_dict)

    def test_category_slug_unique(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            Category.objects.create(name_en="Duplicate", slug="jobs")

    def test_post_defaults(self):
        self.assertEqual(self.job_post.status, Post.Status.DRAFT)
        self.assertEqual(self.job_post.default_language, "en")
        self.assertEqual(self.job_post.country, "India")
        self.assertEqual(self.job_post.views_count, 0)

    def test_post_slug_unique_across_categories(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            Post.objects.create(
                category=self.videos, owner_auth_id="test-owner",
                title_en="Duplicate", slug=self.job_post.slug,
            )

    def test_post_date_constraint(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            Post.objects.filter(pk=self.job_post.pk).update(
                start_date=date(2026, 12, 10), end_date=date(2026, 12, 1),
            )

    def test_category_protected_when_posts_exist(self):
        with self.assertRaises(ProtectedError):
            self.jobs.delete()

    def test_job_defaults_and_relationship(self):
        self.assertEqual(self.job_post.job_details.pk, self.job.pk)
        self.assertEqual(self.job.application_mode, JobDetails.ApplicationMode.ONLINE)
        self.assertTrue(self.job.applications_open)

    def test_job_details_one_to_one(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            JobDetails.objects.create(post=self.job_post)

    def test_job_age_constraint(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            JobDetails.objects.filter(pk=self.job.pk).update(age_min=30, age_max=18)

    def test_job_post_number_unique_within_job(self):
        JobPost.objects.create(job=self.job, post_number="1", post_name_en="Clerk")
        with self.assertRaises(IntegrityError), transaction.atomic():
            JobPost.objects.create(job=self.job, post_number="1", post_name_en="Officer")

    def test_job_post_age_requires_criteria(self):
        item = JobPost(job=self.job, post_number="2", post_name_en="Clerk", age_min=18)
        with self.assertRaises(ValidationError) as error:
            item.full_clean()
        self.assertIn("age_criteria_type", error.exception.message_dict)

    def test_job_post_dob_constraint(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            JobPost.objects.create(
                job=self.job, post_number="3", post_name_en="Clerk",
                age_criteria_type=JobDetails.AgeCriteriaType.DOB_RANGE,
                eligible_dob_from=date(2005, 1, 1),
                eligible_dob_to=date(2000, 1, 1),
            )

    def test_video_defaults_and_languages(self):
        video = VideoDetails.objects.create(
            post=self.video_post, video_url="https://example.com/video",
        )
        self.assertEqual(video.provider, VideoDetails.Provider.YOUTUBE)
        self.assertEqual(video.available_languages, [])
        video.available_languages = ["en", "mr", "hi"]
        video.save(update_fields=["available_languages"])
        video.refresh_from_db()
        self.assertEqual(video.available_languages, ["en", "mr", "hi"])
        self.assertEqual(self.video_post.video_details.pk, video.pk)

    def test_video_details_one_to_one(self):
        VideoDetails.objects.create(post=self.video_post, video_url="https://example.com/video")
        with self.assertRaises(IntegrityError), transaction.atomic():
            VideoDetails.objects.create(post=self.video_post, video_url="https://example.com/other")

    def test_video_url_validation(self):
        video = VideoDetails(post=self.video_post, video_url="invalid-url")
        with self.assertRaises(ValidationError) as error:
            video.full_clean()
        self.assertIn("video_url", error.exception.message_dict)
