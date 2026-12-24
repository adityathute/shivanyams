from django.test import SimpleTestCase

from apps.portal.management.commands.audit_published_content import audit_rows
from apps.portal.proofreading_quality import proofreading_hints, proofreading_notes


class ProofreadingQualityTests(SimpleTestCase):
    def test_english_known_typos(self):
        self.assertIn("Possible spelling error: aplication → application",
                      proofreading_hints("Submit your aplication.", "en"))

    def test_repeated_words_in_three_languages(self):
        for lang, text in (("en", "submit submit"), ("mr", "माहिती माहिती"),
                           ("hi", "आवेदन आवेदन")):
            self.assertTrue(any("repeated word" in hint for hint in proofreading_hints(text, lang)))

    def test_urls_names_and_punctuation_are_not_word_errors(self):
        self.assertEqual(proofreading_hints("Visit https://example.org/aplication or contact UIDAI. Apply, apply.", "en"), [])
        self.assertEqual(proofreading_hints("OTP वापरून अर्ज करा", "mr"), [])

    def test_encoding_and_punctuation(self):
        self.assertEqual(len(proofreading_hints("सूचना � !!!", "hi")), 2)

    def test_advice_is_non_scoring_and_field_specific(self):
        data = {"slug": "sample", "title_en": "Aplication guide"}
        self.assertTrue(any("EN title:" in note for note in proofreading_notes(data)))
        row = audit_rows([(1, "guides", data)])[0]
        self.assertIn("EN title: Possible spelling error", row["editorial_notes"])
        self.assertNotIn("EN title: Possible spelling error", row["issues"])
