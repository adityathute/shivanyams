from datetime import datetime, timedelta, timezone

from django.test import SimpleTestCase

from apps.portal.content_verification import (
    local_evidence_current,
    unchanged_factual_document,
)
from apps.portal.duplicate_content import AUDIT_VERSION


class LocalEvidenceFreshnessTests(SimpleTestCase):
    def test_same_revision_preserved(self):
        revision = datetime(2026, 12, 29, tzinfo=timezone.utc)
        self.assertTrue(local_evidence_current(revision, revision.isoformat(), AUDIT_VERSION))

    def test_changed_revision_or_version_not_preserved(self):
        revision = datetime(2026, 12, 29, tzinfo=timezone.utc)
        self.assertFalse(local_evidence_current(revision, revision - timedelta(seconds=1), AUDIT_VERSION))
        self.assertFalse(local_evidence_current(revision, revision, AUDIT_VERSION - 1))
        self.assertFalse(local_evidence_current(revision, None, AUDIT_VERSION))

    def test_tag_only_change_preserves_factual_document(self):
        before = {"title_en": "Notice", "meta_keywords": ["old"], "important_dates": [{"date": "2026-12-30"}]}
        self.assertTrue(unchanged_factual_document(before, {**before, "meta_keywords": ["new"]}))
        self.assertFalse(unchanged_factual_document(before, {**before, "important_dates": [{"date": "2026-12-31"}]}))
        self.assertFalse(unchanged_factual_document(before, {**before, "title_en": "Different notice"}))
