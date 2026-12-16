import hashlib
from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from apps.portal.models import ContentNotification, Post
from apps.portal.notification_ai import assemble_ai_draft
from apps.portal.notification_discovery import NoticeCandidate
from apps.portal.notification_documents import process_document
from apps.portal.notification_inbox import record_candidate
from apps.portal.notification_integrity import (
    notice_revision,
    prune_evidence,
    verify_package_revision,
)


def extract_fixture(path):
    data = path.read_bytes()
    return {
        "sha256": hashlib.sha256(data).hexdigest(), "page_count": 1,
        "pages": [{"page": 1, "text": "Official recruitment notice", "needs_review": False}],
    }


class NotificationIntegrationTests(TestCase):
    def notice(self, suffix="notice"):
        candidate = NoticeCandidate(
            source_key="ssc", title="Official recruitment notice",
            url=f"https://ssc.gov.in/{suffix}.pdf", document_type="pdf",
            possible_categories=("jobs",),
        )
        self.assertTrue(record_candidate(candidate))
        self.assertFalse(record_candidate(candidate))
        return ContentNotification.objects.get(source_url=candidate.url)

    def process(self, notice, data):
        return process_document(
            notice.pk, downloader=lambda source, url: data, extractor=extract_fixture,
        )

    def test_discovery_pdf_ai_amendment_without_post_writes(self):
        notice = self.notice()
        count = Post.objects.count()
        self.assertEqual(self.process(notice, b"%PDF-original")["status"], "processed")
        notice.refresh_from_db()
        package = assemble_ai_draft(notice, "jobs", provider=lambda pages, category: {
            "translations": {
                "en": {"title": "Recruitment notice", "summary": "Official recruitment notice"},
                "mr": {"title": "भरती सूचना", "summary": "अधिकृत भरती सूचना"},
                "hi": {"title": "भर्ती सूचना", "summary": "आधिकारिक भर्ती सूचना"},
            },
            "structured": {},
            "evidence": [
                {"field": field + "_" + lang, "page": 1, "quote": "Official recruitment notice"}
                for field in ("title", "summary") for lang in ("en", "mr", "hi")
            ],
        })
        package["review"]["notice_revision"] = notice_revision(notice)
        verify_package_revision(notice, package)
        self.assertFalse(package["review"]["ready_to_publish"])
        self.assertEqual(self.process(notice, b"%PDF-original")["status"], "unchanged")
        notice.status = ContentNotification.Status.REVIEWED
        notice.reviewed_at = timezone.now()
        notice.save(update_fields=["status", "reviewed_at"])
        previous_digest = notice.pdf_sha256
        self.assertEqual(self.process(notice, b"%PDF-amended")["status"], "changed")
        notice.refresh_from_db()
        self.assertEqual(notice.pdf_previous_sha256, previous_digest)
        self.assertEqual(notice.status, ContentNotification.Status.PENDING)
        self.assertIsNone(notice.reviewed_at)
        with self.assertRaises(ValueError):
            verify_package_revision(notice, package)
        self.assertEqual(Post.objects.count(), count)

    def test_retention_preview_and_apply_protect_pending(self):
        old = timezone.now() - timedelta(days=100)
        reviewed = self.notice("reviewed")
        pending = self.notice("pending")
        recent = self.notice("recent")
        for notice in (reviewed, pending, recent):
            self.process(notice, b"%PDF-original")
        ContentNotification.objects.filter(pk__in=[reviewed.pk, pending.pk]).update(
            last_seen_at=old, pdf_checked_at=old,
        )
        ContentNotification.objects.filter(pk=reviewed.pk).update(
            status=ContentNotification.Status.REVIEWED, reviewed_at=old,
        )
        ContentNotification.objects.filter(pk=recent.pk).update(
            status=ContentNotification.Status.REVIEWED, reviewed_at=old,
        )
        reviewed.refresh_from_db()
        digest = reviewed.pdf_sha256
        self.assertEqual(prune_evidence()["ids"], [reviewed.pk])
        reviewed.refresh_from_db()
        self.assertTrue(reviewed.pdf_evidence)
        self.assertEqual(prune_evidence(apply=True)["ids"], [reviewed.pk])
        reviewed.refresh_from_db()
        pending.refresh_from_db()
        recent.refresh_from_db()
        self.assertEqual(reviewed.pdf_evidence, {})
        self.assertEqual(reviewed.pdf_sha256, digest)
        self.assertTrue(pending.pdf_evidence)
        self.assertTrue(recent.pdf_evidence)
        self.assertEqual(prune_evidence()["eligible_in_batch"], 0)
