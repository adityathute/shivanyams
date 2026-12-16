# File Location: shivanyams/backend/apps/portal/tests/test_notification_duplicates.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 9b574e52fa0db6c9f5d198a10bf47ecb22f4fcee
# Cleanup Status: Cleanup Pending
# Cleanup Info: Offline duplicate signal tests; ORM integration pending. UI/SDK/CSS: 0.

from unittest import TestCase

from apps.portal.notification_duplicates import (
    DuplicateIndex,
    PostIdentity,
    normalize_url,
)


class NotificationDuplicateTests(TestCase):
    def setUp(self):
        self.index = DuplicateIndex([
            PostIdentity(1, "ssc-2026", "jobs", "published",
                         ("SSC Recruitment 2026", "एसएससी भरती २०२६"),
                         ("https://ssc.gov.in/notice.pdf",)),
            PostIdentity(2, "ssc-exam-2026", "exams", "draft",
                         ("SSC Recruitment 2026",), ("https://ssc.gov.in/notice.pdf",)),
            PostIdentity(3, "ssc-2025", "jobs", "archived",
                         ("SSC Recruitment 2025",), ()),
            PostIdentity(4, "video", "videos", "published",
                         ("SSC Recruitment 2026",), ()),
        ])

    def test_exact_url_with_fragment(self):
        matches = self.index.match(category="jobs", url="https://SSC.gov.in/notice.pdf#page=2")
        self.assertEqual([row["post_id"] for row in matches], [1, 2])
        self.assertEqual(matches[0]["classification"], "possible_duplicate")
        self.assertEqual(matches[1]["classification"], "cross_category_reference")

    def test_multilingual_title(self):
        matches = self.index.match(category="jobs", title="एसएससी  भरती २०२६")
        self.assertEqual([row["post_id"] for row in matches], [1])

    def test_title_case_and_year(self):
        matches = self.index.match(category="jobs", title="ssc recruitment 2026")
        self.assertEqual([row["post_id"] for row in matches], [1, 2])

    def test_slug_and_archived_post(self):
        matches = self.index.match(category="jobs", slug="ssc-2025")
        self.assertEqual(matches[0]["status"], "archived")
        self.assertEqual(matches[0]["signals"], ["slug"])

    def test_multiple_signals(self):
        matches = self.index.match(category="jobs", slug="ssc-2026", title="SSC Recruitment 2026")
        self.assertEqual(matches[0]["signals"], ["slug", "title"])

    def test_no_empty_match(self):
        self.assertEqual(self.index.match(category="jobs"), [])

    def test_manual_category_rejected(self):
        with self.assertRaises(ValueError):
            self.index.match(category="videos", title="SSC Recruitment 2026")

    def test_url_query_and_path_preserved(self):
        self.assertEqual(normalize_url("https://EXAMPLE.org:443/Notice?year=2026#top"),
                         "https://example.org/Notice?year=2026")
        self.assertNotEqual(normalize_url("https://example.org/?id=1"),
                            normalize_url("https://example.org/?id=2"))
        self.assertEqual(normalize_url("https://user@example.org/"), "")

    def test_unknown_notice(self):
        self.assertEqual(self.index.match(category="jobs", title="Unrelated notice"), [])
