import json
from contextlib import contextmanager
from unittest.mock import patch

from django.core.management import call_command
from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.data.notification_sources import SOURCES
from apps.portal.management.commands.run_notification_worker import run_manual, scan_one
from apps.portal.models import NotificationCollectionControl, Post
from apps.portal.notification_controls import (
    control_state,
    enqueue_manual,
    set_automatic,
)
from apps.portal.notification_schedule import scheduled_enabled


class NotificationControlAPITests(APITestCase):
    def setUp(self):
        self.url = reverse("admin-content-notifications")
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))

    @override_settings(CONTENT_NOTIFICATION_SCHEDULE_ENABLED=True)
    def test_switch_default_off_and_persistent(self):
        self.assertFalse(scheduled_enabled())
        response = self.client.post(self.url, {"action": "set_automatic", "enabled": True}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(scheduled_enabled())
        self.assertTrue(self.client.get(self.url).data["source_monitoring"]["control"]["automatic_enabled"])
        response = self.client.post(self.url, {"action": "set_automatic", "enabled": False}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertFalse(scheduled_enabled())

    @override_settings(CONTENT_NOTIFICATION_SCHEDULE_ENABLED=False)
    def test_manual_while_disabled_and_duplicate_request(self):
        data = {"action": "fetch_all"}
        self.assertEqual(self.client.post(self.url, data, format="json").status_code, 202)
        self.assertEqual(self.client.post(self.url, data, format="json").status_code, 409)
        self.assertEqual(control_state()["job_status"], "queued")
        self.assertFalse(Post.objects.exists())

    @override_settings(CONTENT_NOTIFICATION_SCHEDULE_ENABLED=False)
    def test_environment_gate(self):
        response = self.client.post(self.url, {"action": "set_automatic", "enabled": True}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertFalse(scheduled_enabled())

    def test_invalid_boolean_and_non_admin(self):
        self.assertEqual(self.client.post(self.url, {"action": "set_automatic", "enabled": "true"}, format="json").status_code, 400)
        self.client.force_authenticate(user=ExternalAuthUser("user", {"roles": ["user"]}))
        self.assertEqual(self.client.post(self.url, {"action": "fetch_all"}, format="json").status_code, 403)


@contextmanager
def available():
    yield True


@contextmanager
def unavailable():
    yield False


class NotificationWorkerTests(TestCase):
    def test_manual_scans_all_sources_and_preserves_posts(self):
        enqueue_manual()
        module = "apps.portal.management.commands.run_notification_worker"
        with patch(module + ".collection_lock", available), patch(module + ".scan_one") as scan:
            scan.side_effect = lambda source: {"source": source.key, "status": "candidates_found", "created": 1, "existing": 0, "rejected": 0}
            self.assertTrue(run_manual())
            self.assertEqual(scan.call_count, len(SOURCES))
        state = control_state()
        self.assertEqual(state["job_status"], "completed")
        self.assertEqual(state["completed_sources"], len(SOURCES))
        self.assertFalse(Post.objects.exists())

    def test_locked_worker_does_not_claim(self):
        enqueue_manual()
        with patch("apps.portal.management.commands.run_notification_worker.collection_lock", unavailable):
            self.assertFalse(run_manual())
        self.assertEqual(control_state()["job_status"], "queued")

    def test_interrupted_worker_recovery(self):
        enqueue_manual()
        NotificationCollectionControl.objects.filter(pk=1).update(job_status="running")
        with patch("apps.portal.management.commands.run_notification_worker.collection_lock", available):
            self.assertTrue(run_manual())
        self.assertEqual(control_state()["job_status"], "failed")
        self.assertTrue(enqueue_manual())

    def test_manual_continuation(self):
        source = SOURCES[0]

        def collect(*args, **kwargs):
            offset = kwargs["offset"]
            kwargs["stdout"].write(json.dumps([{"source": source.key, "status": "truncated" if offset == 0 else "candidates_found", "created": 2, "existing": 1, "rejected": 0, "next_offset": 100 if offset == 0 else None}]))

        with patch("apps.portal.management.commands.run_notification_worker.call_command", side_effect=collect) as command:
            result = scan_one(source)
            self.assertEqual([call.kwargs["offset"] for call in command.call_args_list], [0, 100])
            self.assertEqual(result["created"], 4)
            self.assertEqual(result["pages"], 2)

    @override_settings(CONTENT_NOTIFICATION_SCHEDULE_ENABLED=True)
    def test_scheduled_off_blocks_collector(self):
        set_automatic(False)
        with patch("apps.portal.management.commands.collect_notifications.scan_source") as scan:
            call_command("collect_notifications", due_only=True)
            scan.assert_not_called()

    def test_truncated_at_limit_is_not_reported_complete(self):
        def collect(*args, **kwargs):
            kwargs["stdout"].write(json.dumps([{"source": SOURCES[0].key, "status": "truncated", "created": 2, "existing": 1, "rejected": 0, "next_offset": None}]))

        with patch("apps.portal.management.commands.run_notification_worker.call_command", side_effect=collect):
            self.assertEqual(scan_one(SOURCES[0])["status"], "partial_failure")
