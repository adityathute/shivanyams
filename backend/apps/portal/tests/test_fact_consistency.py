from django.test import SimpleTestCase

from apps.portal.fact_consistency import consistency_notes
from apps.portal.management.commands.audit_published_content import audit_rows


class FactConsistencyTests(SimpleTestCase):
    def test_vacancy_mismatch(self):
        notes = consistency_notes({"title_en": "145 posts", "title_mr": "१५४ पदे", "title_hi": "140 पद"})
        self.assertEqual(len(notes), 1)
        self.assertIn("EN=145, MR=154, HI=140", notes[0])

    def test_equivalent_local_digits_and_currency(self):
        self.assertEqual(consistency_notes({"summary_en": "₹1,500", "summary_mr": "₹१,५००",
                                           "summary_hi": "₹1500.00"}), [])

    def test_missing_or_multiple_numbers_not_compared(self):
        self.assertEqual(consistency_notes({"title_en": "145 posts and 25 posts",
                                           "title_mr": "१५४ पदे"}), [])
        self.assertEqual(consistency_notes({"body_en": "2026 recruitment", "body_hi": "2027 भर्ती"}), [])

    def test_percentage_and_rupee_discrepancy(self):
        notes = consistency_notes({"summary_en": "₹500 and 40%", "summary_hi": "₹६०० और ५०%"})
        self.assertEqual(len(notes), 2)

    def test_non_scoring_audit_integration(self):
        row = audit_rows([(1, "jobs", {"slug": "example", "title_en": "145 posts",
                                     "title_mr": "१५४ पदे"})])[0]
        self.assertIn("Review title vacancy/post count across languages", row["editorial_notes"])
        self.assertNotIn("Review title vacancy/post count across languages", row["issues"])
