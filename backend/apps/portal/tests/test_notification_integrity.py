from datetime import timedelta
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

from django.utils import timezone

from apps.portal.notification_integrity import (
    check_post_matches,
    notice_revision,
    verify_notice,
    verify_package_revision,
)


class NotificationIntegrityTests(TestCase):
    def notice(self):
        return SimpleNamespace(
            pk=23, source_key="ssc", source_url="https://ssc.gov.in/notice.pdf",
            title="Recruitment notice", possible_categories=["jobs"], pdf_sha256="a" * 64,
            amendment_signals=[], pdf_error="", pdf_checked_at=timezone.now(),
            pdf_evidence={"pages": [{"page": 1, "text": "Notice"}]},
        )

    def test_stale_pdf_rejected(self):
        notice = self.notice()
        notice.pdf_checked_at -= timedelta(hours=25)
        with self.assertRaises(ValueError):
            verify_notice(notice, "jobs")

    def test_amendment_invalidates_package(self):
        notice = self.notice()
        package = {"document": {"category": "jobs"}, "review": {
            "notice_id": notice.pk, "pdf_sha256": notice.pdf_sha256,
            "notice_revision": notice_revision(notice),
        }}
        self.assertEqual(verify_package_revision(notice, package), notice_revision(notice))
        notice.title = "Corrected recruitment notice"
        with self.assertRaises(ValueError):
            verify_package_revision(notice, package)

    def test_duplicate_requires_explicit_matching_target(self):
        notice = self.notice()
        with patch("apps.portal.notification_integrity.load_duplicate_index") as loader:
            loader.return_value.match.return_value = [{"post_id": 7, "same_category": True}]
            with self.assertRaises(ValueError):
                check_post_matches(notice, "jobs")
            with self.assertRaises(ValueError):
                check_post_matches(notice, "jobs", 8)
            self.assertEqual(len(check_post_matches(notice, "jobs", 7)), 1)
