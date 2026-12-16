from dataclasses import replace

from django.test import TestCase

from apps.portal.models import ContentNotification, Post
from apps.portal.notification_amendments import amendment_signals
from apps.portal.notification_discovery import NoticeCandidate
from apps.portal.notification_inbox import record_candidate


class NotificationAmendmentTests(TestCase):
    def setUp(self):
        self.candidate = NoticeCandidate("ssc", "Recruitment notice", "https://ssc.gov.in/notice.pdf", "pdf", ("jobs",))

    def test_multilingual_signals(self):
        for title, signal in (("Application deadline extended", "date_extension"),
                              ("भरती मुदतवाढ", "date_extension"),
                              ("शुद्धिपत्रक", "correction"),
                              ("परीक्षा निरस्त", "cancellation"),
                              ("Exam postponed", "rescheduled")):
            with self.subTest(title=title):
                self.assertIn(signal, amendment_signals(title))

    def test_changed_title_reopens_review_without_post_writes(self):
        record_candidate(self.candidate)
        ContentNotification.objects.update(status="reviewed", reviewed_by_auth_id="admin")
        self.assertFalse(record_candidate(replace(self.candidate, title="Recruitment deadline extended")))
        row = ContentNotification.objects.get()
        self.assertEqual(row.status, "pending")
        self.assertEqual(row.previous_title, self.candidate.title)
        self.assertEqual(row.reviewed_by_auth_id, "")
        self.assertIn("date_extension", row.amendment_signals)
        self.assertIsNotNone(row.title_changed_at)
        self.assertFalse(Post.objects.exists())

    def test_unchanged_title_preserves_review(self):
        record_candidate(self.candidate)
        ContentNotification.objects.update(status="dismissed")
        record_candidate(replace(self.candidate, title=" RECRUITMENT   NOTICE "))
        row = ContentNotification.objects.get()
        self.assertEqual(row.status, "dismissed")
        self.assertIsNone(row.title_changed_at)

    def test_new_correction_is_flagged(self):
        record_candidate(replace(self.candidate, title="Corrigendum"))
        self.assertIn("correction", ContentNotification.objects.get().amendment_signals)
