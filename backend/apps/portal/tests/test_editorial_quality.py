from django.test import SimpleTestCase

from apps.portal.adsense_readiness import post_readiness
from apps.portal.content_quality_checks import review_fields
from apps.portal.editorial_quality import draft_artifact, editorial_priority
from apps.portal.management.commands.audit_published_content import audit_rows


class EditorialQualityTests(SimpleTestCase):
    def document(self, slug):
        return {
            "slug": slug,
            **{f"title_{lang}": f"Certificate procedure {slug} {lang}" for lang in ("en", "mr", "hi")},
            **{f"summary_{lang}": f"Complete application instructions {slug} {lang}" for lang in ("en", "mr", "hi")},
            **{f"body_{lang}": f"Eligibility for this service {lang} {slug}. Apply using the designated official office." for lang in ("en", "mr", "hi")},
            "article_guide_details": {"source_name": "Authority", "source_url": "https://example.gov.in/notice"},
            "important_links": [{"url": "https://example.gov.in/notice"}],
        }

    def test_optional_seo_tag_and_title_suggestions_are_not_content_failures(self):
        rows = {row["post_id"]: row for row in audit_rows([
            (1, "guides", self.document("first")), (2, "guides", self.document("second")),
        ])}
        # These short guides still need manual verification, not padding.
        self.assertEqual(rows[1]["priority"], "No flags", rows[1]["issues"])
        self.assertEqual(rows[1]["audit_score"], 100)
        self.assertTrue(rows[1]["editorial_notes"])
        self.assertEqual(post_readiness(rows[1], "current")["status"], "manual_review_required")

    def test_artifacts_are_observable_and_do_not_claim_ai_authorship(self):
        self.assertTrue(draft_artifact("Here is the requested JSON:"))
        self.assertTrue(draft_artifact("Apply at [insert official link here]."))
        self.assertFalse(draft_artifact("AI tools may help prepare an application."))
        self.assertFalse(draft_artifact("The fee is not specified; check the official notice."))
        doc = self.document("sample")
        doc["body_en"] += "\nHere is the requested JSON:"
        row = audit_rows([(1, "guides", doc)])[0]
        self.assertEqual(row["priority"], "High")
        self.assertIn("possible draft artifact", row["issues"])
        self.assertIn("body_en paragraph 2", row["quality_evidence"])
        self.assertTrue(any(f["priority"] == "high" for f in post_readiness(row, "current")["findings"]))

    def test_repeated_locations_and_inactive_rows(self):
        paragraph = " ".join("word" + str(i) for i in range(30))
        doc = self.document("sample")
        doc["body_en"] = paragraph + "\n" + paragraph
        doc["faqs"] = [{"is_active": False, "answer_en": "Here is the requested JSON:"}]
        row = audit_rows([(1, "guides", doc)])[0]
        self.assertIn("body_en paragraph 1", row["quality_evidence"])
        self.assertIn("body_en paragraph 2", row["quality_evidence"])
        self.assertNotIn("draft artifact", row["issues"])

    def test_concentrated_shared_passages_not_a_plagiarism_verdict(self):
        shared = " ".join("official" + str(i) for i in range(100))
        documents = []
        for index in range(1, 4):
            doc = self.document(str(index))
            doc["body_en"] += "\n" + shared
            documents.append((index, "guides", doc))
        rows = audit_rows(documents)
        self.assertTrue(all(row["shared_narrative_pct_en"] == 100 for row in rows))
        self.assertTrue(all("Review concentrated shared narrative" in row["issues"] for row in rows))
        self.assertTrue(all(row["priority"] == "Review" for row in rows))

    def test_deadline_risk_and_no_application_scheme(self):
        flag = "Review expired application deadline while applications are marked open"
        self.assertEqual(editorial_priority([flag]), "High")
        self.assertEqual(post_readiness({"issues": flag}, "current")["findings"][0]["priority"], "high")
        self.assertNotIn("Review missing application_process", review_fields("schemes", {"application_mode": "not_required"}))

    def test_metadata_only_matches_are_advice_but_exact_text_is_high_review(self):
        self.assertEqual(editorial_priority(["Shared title, summary or SEO metadata; review distinct search intent"]), "No flags")
        self.assertEqual(editorial_priority(["Similar topic titles; review distinct search intent"]), "No flags")
        self.assertEqual(editorial_priority(["Exact normalized narrative across posts; verify distinct facts and purpose"]), "High")
