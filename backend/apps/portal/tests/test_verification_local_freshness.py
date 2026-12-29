from datetime import datetime, timedelta, timezone
from django.test import SimpleTestCase

from apps.portal.content_verification import local_evidence_current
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
