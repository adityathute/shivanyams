from unittest import TestCase

from apps.portal.notification_coverage import classify_links, safe_host


class NotificationCoverageTests(TestCase):
    def test_source_requires_matching_host_and_category(self):
        result = classify_links("jobs", ["https://ssc.gov.in/notice.pdf"])
        self.assertEqual(result["source_keys"], ["ssc"])
        self.assertEqual(result["status"], "configured_host_match")
        self.assertEqual(classify_links("guides", ["https://ssc.gov.in/notice.pdf"])["status"],
                         "source_review_required")

    def test_unsafe_or_unapproved_links_do_not_match(self):
        for url in ("http://ssc.gov.in/notice.pdf", "https://ssc.gov.in.evil.example/",
                    "https://user@ssc.gov.in/", "https://ssc.gov.in:444/",
                    "https://127.0.0.1/", "javascript:alert(1)"):
            with self.subTest(url=url):
                self.assertFalse(classify_links("jobs", [url])["source_keys"])

    def test_unknown_hosts_and_duplicates(self):
        result = classify_links("schemes", ["https://example.org/a", "https://example.org/b"])
        self.assertEqual(result["unmapped_hosts"], ["example.org"])
        self.assertEqual(result["https_host_count"], 1)

    def test_missing_links(self):
        self.assertEqual(classify_links("jobs", ["", None])["status"], "no_eligible_https_link")
        self.assertIsNone(safe_host("https://[invalid"))
