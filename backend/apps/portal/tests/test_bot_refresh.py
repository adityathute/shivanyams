import io
import json
from datetime import timedelta
from unittest.mock import MagicMock, patch
from urllib.error import URLError

from django.core.cache import cache
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase
from django.utils import timezone

from apps.portal.bot_verification import cache_key
from apps.portal.models import BotRangeSnapshot

COMMAND = "apps.portal.management.commands.refresh_bot_ranges"
FEEDS = {"googlebot": "https://example.com/ranges.json"}


class BotRefreshTests(TestCase):
    def setUp(self):
        self.addCleanup(cache.delete, cache_key("googlebot"))

    def snapshot(self, hours):
        return BotRangeSnapshot.objects.create(
            agent="googlebot", prefixes=["66.249.75.0/24"],
            fetched_at=timezone.now() - timedelta(hours=hours),
        )

    @patch(COMMAND + ".FEEDS", FEEDS)
    @patch(COMMAND + ".urlopen")
    def test_fresh_snapshot_skipped(self, fetch):
        self.snapshot(1)
        call_command("refresh_bot_ranges", due_only=True, stdout=io.StringIO())
        fetch.assert_not_called()

    @patch(COMMAND + ".FEEDS", FEEDS)
    @patch(COMMAND + ".urlopen")
    def test_due_snapshot_refreshed(self, fetch):
        row = self.snapshot(25)
        response = MagicMock()
        response.geturl.return_value = FEEDS["googlebot"]
        response.read.return_value = json.dumps({
            "prefixes": [{"ipv4Prefix": "66.249.76.0/24"}],
        }).encode()
        fetch.return_value.__enter__.return_value = response
        cache.set(cache_key("googlebot"), "old")
        call_command("refresh_bot_ranges", due_only=True, stdout=io.StringIO())
        row.refresh_from_db()
        self.assertEqual(row.prefixes, ["66.249.76.0/24"])
        self.assertGreater(row.fetched_at, timezone.now() - timedelta(minutes=1))
        self.assertIsNone(cache.get(cache_key("googlebot")))

    @patch(COMMAND + ".FEEDS", FEEDS)
    @patch(COMMAND + ".urlopen", side_effect=URLError("offline"))
    def test_failure_preserves_snapshot_for_retry(self, fetch):
        row = self.snapshot(25)
        previous = row.fetched_at
        with self.assertRaises(CommandError):
            call_command("refresh_bot_ranges", due_only=True, stderr=io.StringIO())
        row.refresh_from_db()
        self.assertEqual(row.fetched_at, previous)
        self.assertEqual(row.prefixes, ["66.249.75.0/24"])
        fetch.assert_called_once()
