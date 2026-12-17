# File Location: shivanyams/backend/apps/portal/tests/test_notification_inbox.py
# Repository baseline: 6fff28ccd64380e827b3b17901a3d06ae88d77ad
# Cleanup Status: Cleanup Pending
# Cleanup Info: API permission, deduplication and status tests; execution pending.

from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import ContentNotification, Post
from apps.portal.notification_discovery import NoticeCandidate
from apps.portal.notification_inbox import record_candidate


class NotificationInboxTests(APITestCase):
    def setUp(self):
        self.url = reverse("admin-content-notifications")
        self.candidate = NoticeCandidate("ssc", "Recruitment notice", "https://ssc.gov.in/notice.pdf", "pdf", ("jobs",))
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))

    def test_duplicate_scan_preserves_review(self):
        self.assertTrue(record_candidate(self.candidate))
        row = ContentNotification.objects.get()
        response = self.client.patch(self.url, {"id": row.pk, "status": "reviewed"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertFalse(record_candidate(self.candidate))
        row.refresh_from_db()
        self.assertEqual(row.status, "reviewed")
        self.assertEqual(row.reviewed_by_auth_id, "admin")
        self.assertFalse(Post.objects.exists())

    def test_list_counts_and_filter(self):
        record_candidate(self.candidate)
        response = self.client.get(self.url, {"status": "pending"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["counts"]["pending"], 1)
        self.assertEqual(response.data["total"], 1)
        self.assertEqual(response["Cache-Control"], "private, no-store")

    def test_non_admin_denied(self):
        self.client.force_authenticate(user=ExternalAuthUser("user", {"roles": ["user"]}))
        self.assertEqual(self.client.get(self.url).status_code, 403)
        self.assertEqual(self.client.patch(self.url, {"id": 1, "status": "reviewed"}, format="json").status_code, 403)

    def test_invalid_candidate_rejected(self):
        candidate = NoticeCandidate("ssc", "Notice", "https://example.org/notice.pdf", "pdf", ("jobs",))
        with self.assertRaises(ValueError):
            record_candidate(candidate)
        self.assertFalse(ContentNotification.objects.exists())

    def test_invalid_review_status(self):
        record_candidate(self.candidate)
        response = self.client.patch(self.url, {"id": ContentNotification.objects.get().pk, "status": "published"}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_inbox_paginates_fifteen_records(self):
        for index in range(19):
            record_candidate(NoticeCandidate(
                "ssc", f"Recruitment notice {index}",
                f"https://ssc.gov.in/notice-{index}.pdf", "pdf", ("jobs",),
            ))
        first = self.client.get(self.url, {"status": "pending", "page": 1})
        second = self.client.get(self.url, {"status": "pending", "page": 2})
        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(first.data["page_size"], 15)
        self.assertEqual(first.data["total"], 19)
        self.assertEqual(len(first.data["rows"]), 15)
        self.assertEqual(len(second.data["rows"]), 4)
        self.assertFalse(
            {row["id"] for row in first.data["rows"]}
            & {row["id"] for row in second.data["rows"]}
        )
