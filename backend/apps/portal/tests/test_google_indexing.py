from datetime import date, datetime, timezone
from types import SimpleNamespace
from unittest.mock import Mock, patch

from django.test import SimpleTestCase

from apps.portal.google_indexing import eligible_path, queue_google_indexing, submit
from apps.portal.models import Post


class GoogleIndexingTests(SimpleTestCase):
    def post(self):
        position = SimpleNamespace(post_name_en="Engineer", department_en="Department")
        details = SimpleNamespace(applications_open=True, posts=Mock(), designation="", department="")
        details.posts.all.return_value = [position]
        dates = Mock()
        dates.filter.return_value.first.return_value = None
        return SimpleNamespace(
            pk=1, status=Post.Status.PUBLISHED, published_at=True, is_active=True,
            category=SimpleNamespace(slug="jobs", is_active=True), slug="engineer",
            state="Maharashtra", location="", body_en="Full job description",
            job_details=details, important_dates=dates, end_date=date(2030, 1, 1),
        )

    def test_eligible_and_expired(self):
        post = self.post()
        self.assertEqual(eligible_path(post, datetime(2029, 12, 31, tzinfo=timezone.utc)), "/jobs/engineer")
        self.assertIsNone(eligible_path(post, datetime(2030, 1, 2, tzinfo=timezone.utc)))

    def test_draft_and_non_jobs_excluded(self):
        post = self.post()
        post.status = Post.Status.DRAFT
        self.assertIsNone(eligible_path(post))
        post.status = Post.Status.PUBLISHED
        post.category.slug = "schemes"
        self.assertIsNone(eligible_path(post))

    def test_tentative_deadline_excluded(self):
        post = self.post()
        post.important_dates.filter.return_value.first.return_value = SimpleNamespace(date_format="tentative")
        self.assertIsNone(eligible_path(post))

    @patch("apps.portal.google_indexing.enabled", return_value=False)
    @patch("apps.portal.google_indexing.transaction.on_commit")
    def test_disabled(self, on_commit, enabled):
        queue_google_indexing(self.post())
        submit("/jobs/engineer", "URL_UPDATED")
        on_commit.assert_not_called()

    @patch("apps.portal.google_indexing.enabled", return_value=True)
    @patch("apps.portal.google_indexing.transaction.on_commit")
    def test_deferred_until_commit(self, on_commit, enabled):
        queue_google_indexing(self.post())
        self.assertTrue(on_commit.call_args.kwargs["robust"])
