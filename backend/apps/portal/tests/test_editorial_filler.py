from django.test import SimpleTestCase

from apps.portal.editorial_quality import draft_artifact, filler_observations
from apps.portal.management.commands.audit_published_content import audit_rows
from apps.portal.post_table_metadata import normalize


class EditorialFillerTests(SimpleTestCase):
    def test_local_draft_instructions(self):
        self.assertTrue(draft_artifact("येथे अधिकृत लिंक टाका"))
        self.assertTrue(draft_artifact("यहाँ आधिकारिक लिंक डालें"))
        self.assertTrue(draft_artifact("[insert official URL]"))

    def test_normal_visitor_instructions(self):
        for value in ("अधिकृत संकेतस्थळावर अर्ज करा", "आधिकारिक वेबसाइट पर आवेदन करें",
                      "Check the official notice", "AI tools are available"):
            self.assertFalse(draft_artifact(value))

    def test_generic_sentences_in_three_languages(self):
        for sentence in ("This is a great opportunity for eligible candidates.",
                         "ही पात्र उमेदवारांसाठी एक उत्तम संधी आहे.",
                         "यह पात्र उम्मीदवारों के लिए एक सुनहरा अवसर है।"):
            self.assertEqual(filler_observations({normalize(sentence): ["body paragraph 1"]}),
                             ["body paragraph 1"])

    def test_factual_extensions_not_flagged(self):
        sentence = "This is a great opportunity for eligible candidates with a diploma in civil engineering"
        self.assertEqual(filler_observations({normalize(sentence): ["body"]}), [])

    def test_audit_filler_remains_non_scoring(self):
        row = audit_rows([(1, "guides", {"slug": "example",
                         "body_en": "This is a great opportunity for eligible candidates."})])[0]
        self.assertIn("Review generic standalone narrative (en)", row["editorial_notes"])
        self.assertNotIn("Review generic standalone narrative (en)", row["issues"])
        self.assertIn("body_en paragraph 1", row["quality_evidence"])
