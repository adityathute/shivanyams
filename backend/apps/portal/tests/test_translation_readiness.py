from django.test import SimpleTestCase

from apps.portal.translation_readiness import translation_notes


class TranslationReadinessTests(SimpleTestCase):
    def test_missing_and_copied_fields(self):
        notes = translation_notes({"title_en": "PAN card", "summary_en": "Apply online",
                                   "title_mr": "PAN कार्ड", "summary_mr": "Apply online"})
        self.assertIn("MR: summary matches English; review possible fallback", notes)
        self.assertIn("HI: missing translated title; review before localized indexing", notes)

    def test_technical_words_and_short_notices(self):
        self.assertEqual(translation_notes({"title_en": "PAN card", "title_mr": "PAN कार्ड",
                                           "title_hi": "PAN कार्ड", "summary_en": "Apply",
                                           "summary_mr": "OTP वापरून अर्ज करा",
                                           "summary_hi": "OTP से आवेदन करें"}), [])

    def test_empty_html_and_no_script(self):
        notes = translation_notes({"title_en": "Result", "title_mr": "<p>&nbsp;</p>",
                                   "title_hi": "Exam result"})
        self.assertIn("MR: missing translated title; review before localized indexing", notes)
        self.assertIn("HI: title lacks Devanagari text; review language", notes)
