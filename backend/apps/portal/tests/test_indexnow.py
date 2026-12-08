# File Location: shivanyams/backend/apps/portal/tests/test_indexnow.py
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2)
# Repository Commit: 1edf07f0d0991db8f098482c5e1c72851308b8a1
# Both repositories are read-only references.
# Cleanup Status: Cleanup Pending
# Cleanup Info: Mocked IndexNow request, URL visibility and configuration regression tests; runtime pending. F: Use equivalent dictionary literal; fixture unchanged. UI/SDK/custom/CSS: 0. Local verification pending.

import json
from types import SimpleNamespace
from unittest.mock import patch

from django.test import SimpleTestCase

from apps.portal.indexnow import public_post_path, submit_indexnow
from apps.portal.models import Post


class IndexNowTests(SimpleTestCase):
    def post(self, **changes):
        values = {
            "status": Post.Status.PUBLISHED,
            "published_at": True,
            "is_active": True,
            "category": SimpleNamespace(slug="jobs", is_active=True),
            "slug": "test-job",
        }
        values.update(changes)
        return SimpleNamespace(**values)

    def test_public_path_requires_published_active_content(self):
        self.assertEqual(public_post_path(self.post()), "/jobs/test-job")
        self.assertIsNone(public_post_path(self.post(status=Post.Status.DRAFT)))
        self.assertIsNone(public_post_path(self.post(is_active=False)))
        self.assertIsNone(public_post_path(self.post(published_at=None)))
        self.assertIsNone(public_post_path(self.post(category=SimpleNamespace(slug="admin", is_active=True))))

    def test_slug_is_encoded_and_video_requires_public_link(self):
        self.assertEqual(public_post_path(self.post(slug="भरती")), "/jobs/%E0%A4%AD%E0%A4%B0%E0%A4%A4%E0%A5%80")
        video = self.post(category=SimpleNamespace(slug="videos", is_active=True))
        self.assertIsNone(public_post_path(video))
        video.video_details = SimpleNamespace(video_url="https://example.com/video", embed_url="")
        self.assertEqual(public_post_path(video), "/videos/test-job")

    @patch("apps.portal.indexnow.urlopen")
    @patch("apps.portal.indexnow.config", side_effect=lambda key, default="": "")
    def test_disabled_by_default(self, config, urlopen):
        submit_indexnow(["/jobs/test-job"])
        urlopen.assert_not_called()

    @patch("apps.portal.indexnow.urlopen")
    @patch("apps.portal.indexnow.config", side_effect=lambda key, default="": {"INDEXNOW_KEY": "test-key-123", "INDEXNOW_SITE_URL": "https://www.example.com"}.get(key, default))
    def test_public_paths_only_and_duplicates_removed(self, config, urlopen):
        urlopen.return_value.__enter__.return_value.status = 200
        submit_indexnow(["/jobs/test-job", "/jobs/test-job", "/admin/secret", "https://external.example/a", None])
        request = urlopen.call_args.args[0]
        payload = json.loads(request.data)
        self.assertEqual(request.full_url, "https://api.indexnow.org/indexnow")
        self.assertEqual(payload["urlList"], ["https://www.example.com/jobs/test-job"])
        self.assertEqual(payload["keyLocation"], "https://www.example.com/test-key-123.txt")
        self.assertEqual(urlopen.call_args.kwargs["timeout"], 3)

    @patch("apps.portal.indexnow.urlopen", side_effect=OSError("unavailable"))
    @patch("apps.portal.indexnow.config", side_effect=lambda key, default="": {"INDEXNOW_KEY": "test-key-123", "INDEXNOW_SITE_URL": "https://www.example.com"}.get(key, default))
    def test_network_failure_is_nonfatal(self, config, urlopen):
        with self.assertLogs("apps.portal.indexnow", level="WARNING"):
            submit_indexnow(["/jobs/test-job"])
