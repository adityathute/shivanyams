from contextlib import contextmanager
from datetime import timedelta
from unittest.mock import patch

from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone

from apps.portal.data.notification_sources import SOURCES
from apps.portal.models import NotificationSourceState, Post
from apps.portal.notification_controls import set_automatic
from apps.portal.notification_schedule import (
    finish_attempt,
    retry_minutes,
    start_attempt,
)

SOURCE = SOURCES[0]


class NotificationScheduleTests(TestCase):
    def test_due_only_skips_recent_source(self):
        state = start_attempt(SOURCE, True)
        self.assertIsNotNone(state)
        self.assertIsNone(start_attempt(SOURCE, True))

    def test_failed_source_backoff(self):
        state = start_attempt(SOURCE, True)
        finish_attempt(SOURCE, state, {"status": "failed", "created": 0, "existing": 0, "error": "URLError"})
        state.refresh_from_db()
        self.assertEqual(state.consecutive_failures, 1)
        self.assertIsNone(state.last_success_at)
        self.assertGreater(state.next_due_at, timezone.now() + timedelta(minutes=60))
        self.assertEqual(retry_minutes(360, 100), 1440)

    def test_success_resets_failure_count(self):
        state = start_attempt(SOURCE, True)
        state.consecutive_failures = 3
        finish_attempt(SOURCE, state, {"status": "candidates_found", "created": 1, "existing": 0})
        state.refresh_from_db()
        self.assertEqual(state.consecutive_failures, 0)
        self.assertIsNotNone(state.last_success_at)

    @override_settings(CONTENT_NOTIFICATION_SCHEDULE_ENABLED=False)
    def test_disabled_scheduler_performs_no_collection(self):
        with patch("apps.portal.management.commands.collect_notifications.scan_source") as scan:
            call_command("collect_notifications", due_only=True)
            scan.assert_not_called()
        self.assertFalse(NotificationSourceState.objects.exists())

    @override_settings(CONTENT_NOTIFICATION_SCHEDULE_ENABLED=True)
    def test_overlap_skipped(self):
        set_automatic(True)
        @contextmanager
        def unavailable():
            yield False
        with patch("apps.portal.management.commands.collect_notifications.collection_lock", unavailable):
            with patch("apps.portal.management.commands.collect_notifications.scan_source") as scan:
                call_command("collect_notifications", due_only=True)
                scan.assert_not_called()
        self.assertFalse(Post.objects.exists())
