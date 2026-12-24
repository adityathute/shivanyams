from django.test import SimpleTestCase

from apps.portal.management.commands.audit_published_content import audit_rows
from apps.portal.template_quality import template_repeats


class TemplateQualityTests(SimpleTestCase):
    def test_near_repeat_preserves_changed_number_and_locations(self):
        a = "Applicants must submit the completed registration form together with identity proof and supporting documents before the notified closing date using the official portal and retain the acknowledgement number for future reference 2026"
        b = a.replace("2026", "2027")
        matches = template_repeats({a: ["body_en paragraph 1"], b: ["body_en paragraph 2"]})
        self.assertEqual(len(matches), 1)
        self.assertEqual(matches[0][1:3], ("body_en paragraph 1", "body_en paragraph 2"))

    def test_short_labels_and_exact_repeats_not_reclassified(self):
        self.assertEqual(template_repeats({"apply online": ["a", "b"], "apply offline": ["c"]}), [])
        text = " ".join("word" + str(i) for i in range(30))
        self.assertEqual(template_repeats({text: ["a", "b"]}), [])

    def test_unrelated_passages_are_not_matches(self):
        a = " ".join("alpha" + str(i) for i in range(30))
        b = " ".join("beta" + str(i) for i in range(30))
        self.assertEqual(template_repeats({a: ["a"], b: ["b"]}), [])

    def test_audit_exposes_advice_without_new_scoring_flag(self):
        a = " ".join("word" + str(i) for i in range(35))
        b = a.replace("word34", "different")
        row = audit_rows([(1, "guides", {"slug": "example", "body_en": a + "\n\n" + b})])[0]
        self.assertIn("Review near-repeated narrative (en)", row["editorial_notes"])
        self.assertIn("body_en paragraph 1", row["quality_evidence"])
        self.assertNotIn("Review near-repeated narrative (en)", row["issues"])

    def test_unicode_multilingual_matching(self):
        a = "अर्ज करण्यापूर्वी उमेदवारांनी अधिकृत सूचना काळजीपूर्वक वाचून आवश्यक कागदपत्रे तयार ठेवावीत आणि संकेतस्थळावर नोंदणी पूर्ण करून अर्जाची पावती पुढील संदर्भासाठी जतन करावी"
        b = a.replace("पावती", "प्रत")
        # 17 shared trigrams out of 23 is below the 75% review threshold.
        self.assertEqual(template_repeats({a: ["a"], b: ["b"]}), [])
        a += " तसेच अर्जाची स्थिती नियमितपणे तपासून संबंधित अधिकृत सूचनांचे पालन करावे"
        b = a.replace("पावती", "प्रत")
        matches = template_repeats({a: ["a"], b: ["b"]})
        self.assertEqual(len(matches), 1)
        self.assertAlmostEqual(matches[0][0], 27 / 33)

    def test_hindi_multilingual_matching(self):
        a = "आवेदन करने से पहले उम्मीदवार आधिकारिक सूचना ध्यान से पढ़ें और सभी आवश्यक दस्तावेज तैयार रखें फिर वेबसाइट पर पंजीकरण पूरा करके आवेदन की रसीद भविष्य के संदर्भ के लिए सुरक्षित रखें"
        b = a.replace("रसीद", "प्रति")
        self.assertEqual(len(template_repeats({a: ["a"], b: ["b"]})), 1)
