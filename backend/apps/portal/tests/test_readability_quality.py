from django.test import SimpleTestCase

from apps.portal.management.commands.audit_published_content import audit_rows
from apps.portal.readability_quality import readability_notes


class ReadabilityQualityTests(SimpleTestCase):
    def test_long_unbroken_multilingual_body(self):
        for lang, word in (("en", "information"), ("mr", "माहिती"), ("hi", "जानकारी")):
            self.assertIn(f"Review long unbroken body blocks ({lang}): 1",
                          readability_notes({f"body_{lang}": " ".join([word] * 180)})[0])

    def test_html_blocks_and_short_notices(self):
        block = " ".join(["information"] * 100)
        self.assertEqual(readability_notes({"body_en": f"<p>{block}</p><p>{block}</p>"}), [])
        self.assertEqual(readability_notes({"body_en": "Result declared. Check the official notice."}), [])

    def test_empty_heading_and_spacing(self):
        notes = readability_notes({"body_en": "##\nApply     online"})
        self.assertTrue(any("empty Markdown heading" in n for n in notes))
        self.assertTrue(any("internal spacing" in n for n in notes))

    def test_table_and_indentation_not_flagged(self):
        self.assertEqual(readability_notes({"body_en": "    Apply online\n| A     B | C |"}), [])

    def test_audit_integration_without_score_change(self):
        row = audit_rows([(1, "guides", {"slug": "example", "body_en": " ".join(["information"] * 180)})])[0]
        self.assertIn("Review long unbroken body blocks (en)", row["editorial_notes"])
        self.assertNotIn("Review long unbroken body blocks (en)", row["issues"])
