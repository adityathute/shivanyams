from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

from rest_framework.exceptions import ValidationError

from apps.portal.notification_ai import (
    assemble_ai_draft,
    evidence_pages,
    provider_generate,
    structured_schema,
)


class NotificationAITests(TestCase):
    def notice(self):
        return SimpleNamespace(
            pk=23, pdf_error="", pdf_sha256="a" * 64,
            pdf_evidence={"sha256": "a" * 64, "pages": [
                {"page": 1, "text": "Official recruitment notice", "needs_review": False},
            ]},
            possible_categories=["jobs"], source_key="ssc", source_url="https://ssc.gov.in/notice.pdf",
        )

    def test_disabled_provider(self):
        with patch("apps.portal.notification_ai.config", return_value=False):
            with patch("apps.portal.notification_ai.build_opener") as opener:
                with self.assertRaises(ValueError):
                    provider_generate([], "jobs")
                opener.assert_not_called()

    def test_reject_stale_or_unreadable_evidence(self):
        notice = self.notice()
        notice.pdf_error = "Unavailable"
        with self.assertRaises(ValueError):
            evidence_pages(notice)
        notice.pdf_error = ""
        notice.pdf_evidence["pages"][0]["needs_review"] = True
        with self.assertRaises(ValueError):
            evidence_pages(notice)

    def output(self):
        return {
            "translations": {
                "en": {"title": "Recruitment notice", "summary": "Official recruitment notice"},
                "mr": {"title": "भरती सूचना", "summary": "अधिकृत भरती सूचना"},
                "hi": {"title": "भर्ती सूचना", "summary": "आधिकारिक भर्ती सूचना"},
            },
            "structured": {},
            "evidence": [{"field": field + "_" + lang, "quote": "Official recruitment notice", "page": 1}
                         for lang in ("en", "mr", "hi") for field in ("title", "summary")],
        }

    def test_valid_package_requires_review(self):
        result = assemble_ai_draft(self.notice(), "jobs", provider=lambda pages, category: self.output())
        self.assertTrue(result["review"]["translation_generated"])
        self.assertFalse(result["review"]["ready_to_publish"])
        self.assertFalse(result["review"]["source_facts_verified"])

    def test_reject_fabricated_quote(self):
        result = self.output()
        result["evidence"][0]["quote"] = "Invented fact"
        with self.assertRaises(ValueError):
            assemble_ai_draft(self.notice(), "jobs", provider=lambda pages, category: result)

    def test_all_six_category_contracts(self):
        for category, detail in (
            ("jobs", "job_details"), ("exams", "examination_details"),
            ("admit-cards", "admit_card_details"), ("results", "result_details"),
            ("schemes", "scheme_details"), ("guides", "article_guide_details"),
        ):
            with self.subTest(category=category):
                properties = structured_schema(category)["properties"]
                self.assertIn(detail, properties)
                self.assertNotIn("related_posts", properties)
                self.assertNotIn("is_active", properties)
                self.assertNotIn("slug", properties)

    def test_structured_nested_evidence_required(self):
        result = self.output()
        result["structured"] = {"job_details": {"total_vacancies": 12}}
        notice = self.notice()
        notice.pdf_evidence["pages"][0]["text"] += " — 12 vacancies"
        with self.assertRaises(ValueError):
            assemble_ai_draft(notice, "jobs", provider=lambda pages, category: result)
        result["evidence"].append({
            "field": "job_details.total_vacancies", "quote": "12 vacancies", "page": 1,
        })
        package = assemble_ai_draft(notice, "jobs", provider=lambda pages, category: result)
        self.assertEqual(package["document"]["post"]["job_details"]["total_vacancies"], 12)
        self.assertFalse(package["review"]["structured_complete"])

    def test_reject_other_category_and_admin_fields(self):
        for structured in ({"scheme_details": {}}, {"is_active": True}):
            result = self.output()
            result["structured"] = structured
            with self.assertRaises(ValidationError):
                assemble_ai_draft(self.notice(), "jobs", provider=lambda pages, category: result)

    def test_reject_wrong_structured_value_type(self):
        result = self.output()
        result["structured"] = {"job_details": {"total_vacancies": "12"}}
        with self.assertRaises(ValidationError):
            assemble_ai_draft(self.notice(), "jobs", provider=lambda pages, category: result)
