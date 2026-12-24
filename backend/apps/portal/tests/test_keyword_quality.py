from django.test import SimpleTestCase

from apps.portal.keyword_quality import keyword_notes
from apps.portal.management.commands.audit_published_content import audit_rows


class KeywordQualityTests(SimpleTestCase):
    def test_repeated_phrase(self):
        data = {"meta_keywords": ["Aadhaar update"], "title_en": "Aadhaar update Aadhaar update Aadhaar update"}
        self.assertIn("aadhaar update appears 3 consecutive times", keyword_notes(data)[0])

    def test_localized_keywords(self):
        data = {"meta_keywords": ["आधार कार्ड", "अर्ज प्रक्रिया"],
                "body_hi": "आधार कार्ड आधार कार्ड आधार कार्ड",
                "body_mr": "अर्ज प्रक्रिया अर्ज प्रक्रिया अर्ज प्रक्रिया"}
        self.assertEqual(len(keyword_notes(data)), 2)

    def test_natural_repetition_and_substrings(self):
        self.assertEqual(keyword_notes({"meta_keywords": ["card"], "body_en": "Card holders can update their card using the card number."}), [])
        self.assertEqual(keyword_notes({"meta_keywords": ["card"], "title_en": "cardholder cardholder cardholder"}), [])

    def test_urls_and_missing_tags(self):
        self.assertEqual(keyword_notes({"meta_keywords": ["apply"], "body_en": "https://example.org/apply/apply/apply"}), [])
        self.assertEqual(keyword_notes({"title_en": "apply apply apply"}), [])

    def test_non_scoring_integration(self):
        row = audit_rows([(1, "guides", {"slug": "example", "meta_keywords": ["aadhaar update"],
                          "title_en": "aadhaar update aadhaar update aadhaar update"})])[0]
        self.assertIn("Review keyword repetition (en, title)", row["editorial_notes"])
        self.assertNotIn("Review keyword repetition (en, title)", row["issues"])
