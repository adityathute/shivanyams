from datetime import timedelta

from django.core.cache import cache
from django.test import TestCase
from django.utils import timezone

from apps.portal.bot_verification import cache_key, parse_prefixes, verify_bot_ip
from apps.portal.models import BotRangeSnapshot


class BotVerificationTests(TestCase):
    def setUp(self):
        cache.delete(cache_key("googlebot"))
        self.addCleanup(cache.delete, cache_key("googlebot"))

    def snapshot(self, age=0):
        BotRangeSnapshot.objects.create(
            agent="googlebot", prefixes=["66.249.75.0/24", "2001:4860:4801::/48"],
            fetched_at=timezone.now() - timedelta(hours=age),
        )

    def test_matching_and_nonmatching_ranges(self):
        self.snapshot()
        self.assertEqual(verify_bot_ip("googlebot", "66.249.75.1"), "range_match")
        self.assertEqual(verify_bot_ip("googlebot", "2001:4860:4801::1"), "range_match")
        self.assertEqual(verify_bot_ip("googlebot", "1.1.1.1"), "range_mismatch")

    def test_missing_stale_or_unsupported_is_unverified(self):
        self.assertEqual(verify_bot_ip("googlebot", "66.249.75.1"), "unverified")
        self.snapshot(age=49)
        cache.delete(cache_key("googlebot"))
        self.assertEqual(verify_bot_ip("googlebot", "66.249.75.1"), "unverified")
        self.assertEqual(verify_bot_ip("claudebot", "66.249.75.1"), "unverified")

    def test_feed_validation(self):
        self.assertEqual(parse_prefixes({"prefixes": [{"ipv4Prefix": "66.249.75.0/24"}]}),
                         ["66.249.75.0/24"])
        for payload in ({}, {"prefixes": []}, {"prefixes": [{"ipv4Prefix": "0.0.0.0/0"}]},
                        {"prefixes": [{"ipv4Prefix": "66.249.75.1/24"}]},
                        {"prefixes": [{"ipv6Prefix": "::/0"}]},
                        {"prefixes": [{"ipv4Prefix": "224.0.0.0/4"}]},
                        {"prefixes": [{"ipv6Prefix": "ff00::/8"}]},
                        {"prefixes": [{"ipv4Prefix": "0.0.0.0/1"}]}):
            with self.assertRaises(ValueError):
                parse_prefixes(payload)
