from django.test import SimpleTestCase

from apps.portal.management.commands.audit_published_content import audit_rows
from apps.portal.source_quality import source_observations


class SourceQualityTests(SimpleTestCase):
    def test_direct_government_document_candidate(self):
        self.assertEqual(source_observations("jobs", ["https://example.gov.in/notice.pdf"]), [])

    def test_internal_and_indirect_not_primary(self):
        notes = source_observations("schemes", ["https://www.shivanyams.com/schemes/example",
                                                "https://bit.ly/example"])
        self.assertTrue(any("no direct external" in note for note in notes))
        self.assertTrue(any("indirect source" in note for note in notes))

    def test_domain_suffix_and_legitimate_external_sources(self):
        notes = source_observations("exams", ["https://example.gov.in.fake/notice"])
        self.assertTrue(any("no government-domain candidate" in note for note in notes))
        self.assertFalse(any("no direct external" in note for note in notes))
        self.assertEqual(source_observations("guides", ["https://university.example/notice"]), [])

    def test_homepage_and_http(self):
        notes = source_observations("jobs", ["http://example.gov.in/"])
        self.assertTrue(any("only homepage" in note for note in notes))
        self.assertTrue(any("HTTP source" in note for note in notes))
        self.assertEqual(source_observations("tools", []), [])

    def test_audit_integrates_non_scoring_advice(self):
        row = audit_rows([(1, "guides", {"slug": "example",
                          "important_links": [{"url": "https://bit.ly/example"}]})])[0]
        self.assertIn("Review primary source evidence", row["editorial_notes"])
        self.assertNotIn("Review primary source evidence", row["issues"])
