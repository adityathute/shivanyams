# File Location: shivanyams/backend/apps/portal/tests/test_notification_matching.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 123738a2de0c82241ffbde752246de289ebe1945
# Cleanup Status: Cleanup Pending
# Cleanup Info: Review decision unit tests; database integration pending. UI/SDK/CSS: 0.

from unittest import TestCase

from apps.portal.notification_duplicates import DuplicateIndex, PostIdentity
from apps.portal.notification_matching import review_matches


class NotificationMatchingTests(TestCase):
    def setUp(self):
        self.index = DuplicateIndex([
            PostIdentity(1, "job", "jobs", "published", ("Recruitment 2026",), ("https://example.org/notice.pdf",)),
            PostIdentity(2, "exam", "exams", "published", ("Exam 2026",), ("https://example.org/notice.pdf",)),
            PostIdentity(3, "admit", "admit-cards", "draft", ("Hall Ticket 2026",), ()),
            PostIdentity(4, "result", "results", "published", ("Result 2026",), ()),
            PostIdentity(5, "guide", "guides", "published", ("Guide",), ("https://example.org/notice.pdf",)),
            PostIdentity(6, "other-job", "jobs", "draft", ("Recruitment 2026",), ()),
        ])

    def review(self, category, relations=(), **kwargs):
        return review_matches(self.index, category, self.index.match(category=category, **kwargs), relations)

    def test_preserve_existing_slug(self):
        report = self.review("jobs", slug="job")
        self.assertEqual(report["decision"], "review_possible_update")
        self.assertEqual(report["possible_update_targets"][0]["slug"], "job")
        self.assertFalse(report["automatic_update_allowed"])

    def test_ambiguous_matches(self):
        report = self.review("jobs", title="Recruitment 2026")
        self.assertEqual(report["decision"], "ambiguous_existing_posts")

    def test_direct_cross_category_and_unrelated_guide(self):
        report = self.review("jobs", url="https://example.org/notice.pdf")
        self.assertEqual([row["post_id"] for row in report["related_workflow_posts"]], [2])
        self.assertEqual([row["post_id"] for row in report["other_cross_category_matches"]], [5])

    def test_reciprocal_existing_relation(self):
        report = self.review("admit-cards", ((3, 2, "examination"), (4, 3, "admit_card")), slug="admit")
        self.assertEqual([row["post_id"] for row in report["related_workflow_posts"]], [2, 4])

    def test_ignore_nonworkflow_relation(self):
        report = self.review("admit-cards", ((3, 2, "suggested"),), slug="admit")
        self.assertEqual(report["related_workflow_posts"], [])

    def test_no_transitive_unverified_matches(self):
        report = self.review("jobs", ((1, 2, "examination"), (2, 3, "admit_card")), slug="job")
        self.assertEqual([row["post_id"] for row in report["related_workflow_posts"]], [2])

    def test_no_matches(self):
        self.assertEqual(self.review("schemes", title="Unknown")["decision"], "review_unmatched_candidate")
