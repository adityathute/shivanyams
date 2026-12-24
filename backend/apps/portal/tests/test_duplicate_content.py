from django.test import SimpleTestCase

from apps.portal.duplicate_content import (
    MAX_EVIDENCE,
    duplicate_evidence,
    narrative_signature,
    title_signature,
)
from apps.portal.management.commands.audit_published_content import audit_rows
from apps.portal.post_table_metadata import normalize


class MultilingualDuplicateTests(SimpleTestCase):
    def record(self, post_id, category, lang, text="", title=""):
        exact, shingles = narrative_signature([normalize(text)])
        return post_id, category, lang, exact, shingles, title_signature(title)

    def test_exact_short_marathi_narrative_across_categories(self):
        body = "अर्ज करण्यापूर्वी पात्रता तपासा आणि आवश्यक कागदपत्रे तयार ठेवा अधिकृत पोर्टलवर नोंदणी पूर्ण करा"
        result = duplicate_evidence([
            self.record(1, "schemes", "mr", body),
            self.record(2, "guides", "mr", body + "।"),
        ])
        self.assertEqual(result[1][0][4], "exact narrative")
        self.assertEqual(result[1][0][3], "mr")
        self.assertEqual(result[1][0][5], "guides")

    def test_near_hindi_narrative_across_categories(self):
        body = " ".join("जानकारी" + str(index) for index in range(70))
        result = duplicate_evidence([
            self.record(1, "schemes", "hi", body),
            self.record(2, "guides", "hi", body.replace("जानकारी35", "दस्तावेज")),
            self.record(3, "guides", "en", body),
        ])
        self.assertEqual(result[1][0][4], "near narrative")
        self.assertGreater(result[1][0][1], .68)
        self.assertNotIn(3, result)

    def test_topic_titles_do_not_confuse_distinct_workflow_stages(self):
        title = "State bank recruitment officer examination 2026"
        result = duplicate_evidence([
            self.record(1, "jobs", "en", title=title),
            self.record(2, "admit-cards", "en", title=title + " admit"),
            self.record(3, "results", "en", title=title + " result"),
        ])
        self.assertEqual(result, {})
        result = duplicate_evidence([
            self.record(1, "schemes", "en", title=title),
            self.record(2, "guides", "en", title=title + " guide"),
        ])
        self.assertEqual(result[1][0][4], "similar topic")

    def test_substantive_shared_workflow_narrative_remains_reviewable(self):
        body = " ".join("notice" + str(index) for index in range(40))
        result = duplicate_evidence([
            self.record(1, "jobs", "en", body),
            self.record(2, "results", "en", body),
        ])
        self.assertEqual(result[1][0][4], "exact narrative")

    def test_generic_short_labels_not_narrative_and_evidence_bounded(self):
        self.assertEqual(narrative_signature(["apply online", "official notice"]), ("", frozenset()))
        body = " ".join("word" + str(index) for index in range(30))
        result = duplicate_evidence([self.record(i, "guides", "en", body) for i in range(1, 40)])
        self.assertEqual(len(result), 39)
        self.assertTrue(all(len(matches) <= MAX_EVIDENCE for matches in result.values()))

    def test_audit_rows_include_language_evidence_and_body_translation_review(self):
        body = " ".join("माहिती" + str(index) for index in range(32))
        def document(slug):
            return {"slug": slug, "title_en": slug, "summary_en": slug,
                    "body_mr": body, "body_hi": body,
                    "featured_image_url": "https://example.com/shared.webp",
                    "important_links": [{"url": "https://example.gov.in/"}]}
        rows = {row["post_id"]: row for row in audit_rows([
            (1, "guides", document("first")), (2, "schemes", document("second")),
        ])}
        self.assertIn("2: 100% (mr; exact narrative; schemes)", rows[1]["similar_posts"])
        self.assertIn("Review identical translations (mr/hi, body)", rows[1]["issues"])
        self.assertIn("Exact normalized narrative across posts", rows[1]["issues"])
        self.assertNotIn("image", rows[1]["similar_posts"])
