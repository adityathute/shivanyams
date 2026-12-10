from unittest.mock import patch

from django.test import SimpleTestCase

from apps.portal.bot_dns import verify_dns


class BotDNSTests(SimpleTestCase):
    @patch("apps.portal.bot_dns.socket.getaddrinfo")
    @patch("apps.portal.bot_dns.socket.gethostbyaddr")
    def test_forward_confirmed_reverse_dns(self, reverse, forward):
        reverse.return_value = ("crawl.example.googlebot.com.", [], [])
        forward.return_value = [(2, 1, 6, "", ("66.249.75.1", 0))]
        self.assertEqual(verify_dns("googlebot", "66.249.75.1"), "dns_match")
        forward.return_value = [(2, 1, 6, "", ("1.1.1.1", 0))]
        self.assertEqual(verify_dns("googlebot", "66.249.75.1"), "dns_mismatch")

    @patch("apps.portal.bot_dns.socket.getaddrinfo")
    @patch("apps.portal.bot_dns.socket.gethostbyaddr")
    def test_lookalike_suffix_rejected(self, reverse, forward):
        reverse.return_value = ("googlebot.com.example.org", [], [])
        self.assertEqual(verify_dns("googlebot", "66.249.75.1"), "dns_mismatch")
        forward.assert_not_called()
        reverse.return_value = ("fakegooglebot.com", [], [])
        self.assertEqual(verify_dns("googlebot", "66.249.75.1"), "dns_mismatch")

    @patch("apps.portal.bot_dns.socket.gethostbyaddr", side_effect=OSError)
    def test_failure_and_unsupported(self, reverse):
        self.assertEqual(verify_dns("bingbot", "1.1.1.1"), "unverified")
        self.assertEqual(verify_dns("claudebot", "1.1.1.1"), "unverified")
        self.assertEqual(verify_dns("googlebot", "127.0.0.1"), "unverified")
        reverse.assert_called_once()
