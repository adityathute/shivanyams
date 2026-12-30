from datetime import date, datetime, time, timedelta
from datetime import timezone as dt_timezone
from zoneinfo import ZoneInfo

from django.test import TestCase
from django.utils import timezone

from apps.portal.application_expiry import (
    application_expired,
    close_expired_applications,
)
from apps.portal.models import Category, JobDetails, Post, PostDate


class ApplicationExpiryTests(TestCase):
    def setUp(self):
        self.category = Category.objects.create(name_en="Jobs", slug="jobs")
        self.now = datetime(2026, 12, 22, 12, tzinfo=dt_timezone.utc)

    def job(self, slug, day=None, status=Post.Status.PUBLISHED, opened=True):
        post = Post.objects.create(
            category=self.category, title_en=slug, slug=slug,
            owner_auth_id="owner", status=status, is_active=True,
            published_at=timezone.now() if status == Post.Status.PUBLISHED else None,
            end_date=day,
        )
        JobDetails.objects.create(post=post, applications_open=opened)
        return post

    def test_closes_only_confirmed_expired_published_jobs(self):
        expired = self.job("expired", date(2026, 12, 21))
        today = self.job("today", date(2026, 12, 22))
        unknown = self.job("unknown")
        draft = self.job("draft", date(2026, 12, 21), Post.Status.DRAFT)
        closed = self.job("manual", date(2026, 12, 25), opened=False)
        original = expired.updated_at
        original_version = (expired.content_major, expired.content_minor)
        self.assertEqual(close_expired_applications(self.now, dry_run=True), 1)
        self.assertTrue(JobDetails.objects.get(post=expired).applications_open)
        self.assertEqual(close_expired_applications(self.now), 1)
        self.assertEqual(close_expired_applications(self.now), 0)
        expired.refresh_from_db()
        self.assertEqual(expired.updated_at, original)
        self.assertEqual((expired.content_major, expired.content_minor), original_version)
        for post in (expired, closed):
            self.assertFalse(JobDetails.objects.get(post=post).applications_open)
        for post in (today, unknown, draft):
            self.assertTrue(JobDetails.objects.get(post=post).applications_open)

    def test_date_only_deadline_is_expired_for_daily_0005_ist_run(self):
        ist = ZoneInfo("Asia/Kolkata")
        expired = self.job("deadline-yesterday", date(2026, 12, 21))
        today = self.job("deadline-today", date(2026, 12, 22))
        run_at = datetime(2026, 12, 22, 0, 5, tzinfo=ist)

        self.assertTrue(application_expired(expired, run_at))
        self.assertFalse(application_expired(today, run_at))

    def test_revised_time_and_unconfirmed_deadline(self):
        post = self.job("revised", date(2026, 12, 20))
        row = PostDate.objects.create(
            post=post, date_type="application_end", date_format="revised_with_time",
            label_en="Deadline", old_date=date(2026, 12, 20),
            new_date=date(2026, 12, 22), new_time=time(17, 30),
        )
        self.assertFalse(application_expired(post, self.now - timedelta(seconds=1)))
        self.assertTrue(application_expired(post, self.now))
        row.date_format = "tentative"
        row.save(update_fields=["date_format"])
        self.assertFalse(application_expired(post, self.now))
