from django.test import SimpleTestCase

from apps.portal.management.commands.audit_published_content import audit_rows, csv_cell, valid_link


class PublishedContentAuditTests(SimpleTestCase):
    def document(self, slug, body, link="https://example.gov.in/"):
        return {
            "slug": slug,
            **{field + "_" + lang: slug for field in ("title", "summary") for lang in ("en", "mr", "hi")},
            "body_en": body,
            "article_guide_details": {"sections": [{"body_mr": "मराठी माहिती", "body_hi": "हिंदी जानकारी"}]},
            "important_links": [{"url": link}],
        }

    def test_shared_passage_detected_across_distinct_posts_only(self):
        body = " ".join("word" + str(index) for index in range(30))
        rows = audit_rows([
            (1, "guides", self.document("first", body + "\n" + body)),
            (2, "guides", self.document("second", body)),
            (3, "guides", self.document("third", "Different advice")),
        ])
        by_id = {row["post_id"]: row for row in rows}
        self.assertEqual(by_id[1]["repeated_passages"], 1)
        self.assertEqual(by_id[1]["repeated_with"], "2")
        self.assertEqual(by_id[2]["repeated_with"], "1")
        self.assertEqual(by_id[3]["repeated_passages"], 0)
        self.assertEqual(by_id[1]["words_en"], 30)
        self.assertGreater(by_id[1]["words_mr"], 0)

    def test_invalid_link_and_missing_translation_are_high_priority(self):
        document = self.document("test", "Body", "not-a-url")
        document["summary_hi"] = ""
        row = audit_rows([(1, "guides", document)])[0]
        self.assertEqual(row["priority"], "High")
        self.assertEqual(row["invalid_links"], 1)
        self.assertIn("Missing summary (hi)", row["issues"])

    def test_valid_links_are_only_syntax_checks(self):
        self.assertTrue(valid_link("https://example.gov.in/path"))
        self.assertFalse(valid_link("https://user:password@example.gov.in/path"))
        self.assertFalse(valid_link(None))
        self.assertEqual(csv_cell("=1+1"), "'=1+1")
        self.assertEqual(csv_cell("Maharashtra"), "Maharashtra")
