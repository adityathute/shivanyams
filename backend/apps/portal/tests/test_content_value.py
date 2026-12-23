from django.test import SimpleTestCase
from apps.portal.content_value import value_notes
from apps.portal.management.commands.audit_published_content import audit_rows


class ContentValueTests(SimpleTestCase):
    def test_placeholder_only_populated_fields(self):
        notes = value_notes("schemes", {}, {"benefits_en": "TBD", "eligibility_en": "<p>&nbsp;</p>"}, {})
        self.assertIn("Review empty or placeholder-only structured evidence: benefits / benefit_rows", notes)
        self.assertIn("Review empty or placeholder-only structured evidence: eligibility", notes)

    def test_real_structured_values_and_zero_fee(self):
        self.assertEqual(value_notes("jobs", {}, {"application_fee": 0, "posts": [{"post_name_en": "Clerk"}]}, {}), [])
        self.assertEqual(value_notes("schemes", {}, {"benefits_en": "TBD", "benefits_mr": "वार्षिक अनुदान"}, {}), [])

    def test_inactive_or_empty_rows_are_not_evidence(self):
        notes = value_notes("schemes", {}, {"benefit_rows": [{"id": 1, "is_active": False, "name_en": "Grant"}]}, {})
        self.assertIn("Review empty or placeholder-only structured evidence: benefits / benefit_rows", notes)

    def test_short_notice_and_distinct_guide_are_not_penalized(self):
        data = {"title_en": "Result announced", "summary_en": "Result announced"}
        self.assertEqual(value_notes("results", data, {}, {"en": ["result announced"]}), [])
        self.assertEqual(value_notes("guides", data, {}, {"en": ["enter registration number"]}), [])
        self.assertIn("Review guide narrative (en): repeats title or summary without additional explanation",
                      value_notes("guides", data, {}, {"en": ["result announced"]}))

    def test_audit_reports_observation_without_scoring_it(self):
        data = {"slug": "example", "title_en": "Application guide", "summary_en": "Apply online",
                "body_en": "Apply online", "article_guide_details": {}}
        row = audit_rows([(1, "guides", data)])[0]
        self.assertIn("Review guide narrative (en): repeats title or summary", row["editorial_notes"])
        self.assertNotIn("Review guide narrative (en): repeats title or summary", row["issues"])
