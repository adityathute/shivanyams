import csv
import json
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import SimpleTestCase, TestCase
from django.utils import timezone

from apps.portal.content_quality_checks import (
    category_checks,
    fingerprint,
    similarity_candidates,
    tag_audit,
    tag_catalog,
    tag_report,
)
from apps.portal.management.commands.audit_published_content import (
    audit_rows,
    csv_cell,
    valid_link,
)
from apps.portal.models import Category, Post


class PublishedContentAuditTests(SimpleTestCase):
    def document(self, slug, body, link="https://example.gov.in/"):
        return {
            "slug": slug,
            **{field + "_" + lang: slug for field in ("title", "summary") for lang in ("en", "mr", "hi")},
            "body_en": body,
            "article_guide_details": {"sections": [{"body_mr": "मराठी माहिती", "body_hi": "हिंदी जानकारी"}]},
            "important_links": [{"url": link}],
        }

    def test_shared_passage_detected_across_distinct_posts_only(self):
        body = " ".join("word" + str(index) for index in range(30))
        rows = audit_rows([
            (1, "guides", self.document("first", body + "\n" + body)),
            (2, "guides", self.document("second", body)),
            (3, "guides", self.document("third", "Different advice")),
        ])
        by_id = {row["post_id"]: row for row in rows}
        self.assertEqual(by_id[1]["repeated_passages"], 1)
        self.assertEqual(by_id[1]["repeated_with"], "2")
        self.assertEqual(by_id[2]["repeated_with"], "1")
        self.assertEqual(by_id[3]["repeated_passages"], 0)
        self.assertEqual(by_id[1]["words_en"], 30)
        self.assertGreater(by_id[1]["words_mr"], 0)

    def test_invalid_link_and_missing_translation_are_high_priority(self):
        document = self.document("test", "Body", "not-a-url")
        document["summary_hi"] = ""
        row = audit_rows([(1, "guides", document)])[0]
        self.assertEqual(row["priority"], "High")
        self.assertEqual(row["invalid_links"], 1)
        self.assertIn("Missing summary (hi)", row["issues"])

    def test_valid_links_are_only_syntax_checks(self):
        self.assertTrue(valid_link("https://example.gov.in/path"))
        self.assertFalse(valid_link("https://user:password@example.gov.in/path"))
        self.assertFalse(valid_link(None))
        self.assertEqual(csv_cell("=1+1"), "'=1+1")
        self.assertEqual(csv_cell("Maharashtra"), "Maharashtra")

    def test_metadata_and_similarity_evidence(self):
        body = " ".join("distinct" + str(index) for index in range(90))
        first = self.document("first", body)
        second = self.document("second", body.replace("distinct45", "replacement"))
        first["meta_description_en"] = second["meta_description_en"] = "Same description"
        rows = {row["post_id"]: row for row in audit_rows([
            (1, "guides", first), (2, "guides", second),
        ])}
        self.assertIn("meta_description_en: 2", rows[1]["duplicate_metadata"])
        self.assertIn("2:", rows[1]["similar_posts"])
        self.assertIsInstance(rows[1]["seo_score"], int)
        self.assertGreater(rows[1]["seo_coverage"], 0)
        self.assertFalse(similarity_candidates([(1, "jobs", fingerprint(body)), (2, "guides", fingerprint(body))]))

    def test_category_checks_use_actual_structured_fields(self):
        issues = category_checks("jobs", {}, {
            "posts": [{"post_number": "1", "vacancies": 2}, {"post_number": "1", "vacancies": 3}],
            "total_vacancies": 10, "fee_mode": "per_post",
        }, date(2026, 12, 22))
        self.assertIn("Duplicate job post numbers", issues)
        self.assertIn("Job vacancy total differs from complete post-wise total", issues)
        self.assertTrue(any("fee evidence" in issue for issue in issues))
        issues = category_checks("guides", {}, {"sections": [{"id": "empty", "type": "text"}]}, date(2026, 12, 22))
        self.assertTrue(any(issue.startswith("Invalid guide section") for issue in issues))

    def test_common_fee_and_named_application_link_avoid_false_per_post_flags(self):
        details = {
            "fee_mode": "per_post", "education_mode": "common",
            "application_fee_note_en": "General 500; exempt categories as per notice",
            "application_mode": "online", "applications_open": True,
            "posts": [{"post_number": "01", "post_name_en": "Officer", "fees": []},
                      {"post_number": "02", "post_name_en": "Manager", "fees": []}],
            "official_notification_url": "https://example.gov.in/notice.pdf",
        }
        data = {"important_links": [{"name_en": "Apply Online", "url": "https://example.gov.in/apply"}]}
        issues = category_checks("jobs", data, details, date(2026, 12, 22))
        self.assertFalse(any("fee evidence" in item for item in issues))
        self.assertNotIn("Review missing department / designation", issues)
        self.assertNotIn("Review missing online application URL", issues)
        self.assertIn("Review missing common educational qualification", issues)
        details["application_fee_note_en"] = ""
        details["posts"][0]["fees"] = [{"category_name_en": "All candidates", "fee_amount": "0.00"}]
        issues = category_checks("jobs", data, details, date(2026, 12, 22))
        self.assertFalse(any("fee evidence for job post 01" in item for item in issues))
        self.assertTrue(any("fee evidence for job post 02" in item for item in issues))

    def test_structured_exact_result_and_admit_card_dates_are_valid_evidence(self):
        for category, kind, field in (("results", "result", "result_date"),
                                      ("admit-cards", "admit_card", "release_date")):
            with self.subTest(category=category):
                item = {"date_type": kind, "date_format": "single", "date": "2026-12-18",
                        "label_en": "Release date"}
                data = {"important_dates": [item]}
                self.assertNotIn("Review missing " + field,
                                 category_checks(category, data, {}, date(2026, 12, 29)))
                item["date"] = "invalid"
                self.assertIn("Review missing " + field,
                              category_checks(category, data, {}, date(2026, 12, 29)))
                item.update(date=None, date_format="announced_later")
                self.assertIn("Review missing " + field,
                              category_checks(category, data, {}, date(2026, 12, 29)))

    def test_no_application_mode_does_not_require_application_deadline(self):
        details = {"applications_open": True, "application_mode": "not_applicable"}
        issue = "Review application closing date; may be open-ended"
        self.assertNotIn(issue, category_checks("jobs", {}, details, date(2026, 12, 29)))
        details["application_mode"] = "offline"
        self.assertIn(issue, category_checks("jobs", {}, details, date(2026, 12, 29)))

    def test_v4_reports_editorial_and_unverified_seo_checks(self):
        body = " ".join("word" + str(index) for index in range(30))
        document = self.document("sample", body + "\n" + body)
        document["title_hi"] = "TBD"
        document["faqs"] = [{"question_en": "What to bring?", "answer_en": ""}]
        document["important_links"].append({"url": "invalid"})
        row = audit_rows([(1, "guides", document)])[0]
        self.assertIn("Repeated substantial passage within post (en)", row["issues"])
        self.assertIn("Placeholder title (hi)", row["issues"])
        self.assertIn("Review incomplete FAQ 1 (en)", row["issues"])
        self.assertIn("Invalid link syntax at important_links.2", row["issues"])
        self.assertIn("Factual accuracy", row["seo_unverified_checks"])
        self.assertEqual(row["priority"], "High")
        self.assertFalse(valid_link(123))

    def test_resource_links_and_government_domain_hint(self):
        document = self.document("sample", "Example", "https://example.gov.in")
        document["resources"] = [{"file_url": "https://example.gov.in/a.pdf"}, {"external_url": "https://example.gov.in.fake/path"}]
        row = audit_rows([(1, "guides", document)])[0]
        self.assertEqual(row["source_links"], 3)
        self.assertEqual(row["government_domain_links"], 2)
        self.assertIn("resources.1.file_url", row["link_evidence"])


class PublishedContentAuditCommandTests(TestCase):
    def test_command_reads_published_only_without_modifying_posts(self):
        category = Category.objects.create(name_en="Guides", slug="guides", is_active=True)
        published = Post.objects.create(category=category, slug="published", title_en="Published",
                                        status=Post.Status.PUBLISHED, published_at=timezone.now())
        Post.objects.create(category=category, slug="draft", title_en="Draft")
        Post.objects.create(category=category, slug="inactive", title_en="Inactive",
                            status=Post.Status.PUBLISHED, published_at=timezone.now(), is_active=False)
        before = list(Post.objects.order_by("pk").values())
        with TemporaryDirectory() as directory:
            output = Path(directory) / "audit.csv"
            call_command("audit_published_content", output=str(output))
            with output.open(encoding="utf-8-sig", newline="") as stream:
                rows = list(csv.DictReader(stream))
            self.assertEqual([int(row["post_id"]) for row in rows], [published.pk])
            self.assertIn("seo_coverage", rows[0])
            self.assertEqual(rows[0]["audit_version"], "8")
            self.assertIn("Missing category-specific details", rows[0]["issues"])
        self.assertEqual(before, list(Post.objects.order_by("pk").values()))

    def test_selected_reports_compare_against_full_published_corpus(self):
        category = Category.objects.create(name_en="Guides", slug="guides", is_active=True)
        body = " ".join("unique" + str(index) for index in range(35))
        a = Post.objects.create(category=category, slug="aadhaar-one", title_en="Aadhaar Update",
                                body_en=body, meta_keywords=["Aadhaar"], status=Post.Status.PUBLISHED,
                                published_at=timezone.now())
        b = Post.objects.create(category=category, slug="aadhaar-two", title_en="Aadhaar Update Steps",
                                body_en=body, meta_keywords=["Aadhaar Update"], status=Post.Status.PUBLISHED,
                                published_at=timezone.now())
        with TemporaryDirectory() as directory:
            output = Path(directory) / "single.json"
            tags = Path(directory) / "tags.csv"
            call_command("audit_published_content", "--post-id", str(a.pk), "--format", "json",
                         output=str(output), tags_output=str(tags))
            report = json.loads(output.read_text(encoding="utf-8"))
            self.assertEqual(report["audit_version"], 8)
            self.assertEqual(report["rows"][0]["audit_version"], 8)
            self.assertEqual(report["compared_published_posts"], 2)
            self.assertEqual(report["selected_posts"], 1)
            self.assertEqual(report["rows"][0]["repeated_with"], str(b.pk))
            self.assertIn("Aadhaar Update", report["rows"][0]["suggested_existing_tags"])
            with tags.open(encoding="utf-8-sig", newline="") as stream:
                self.assertEqual(len(list(csv.DictReader(stream))), 2)
            inferred = Path(directory) / "inferred.json"
            call_command("audit_published_content", output=str(inferred))
            self.assertEqual(json.loads(inferred.read_text(encoding="utf-8"))["audit_version"], 8)
            with self.assertRaises(CommandError):
                call_command("audit_published_content", "--format", "csv", output=str(Path(directory) / "wrong.json"))
            multi = Path(directory) / "multi.json"
            call_command("audit_published_content", "--slug", a.slug, "--post-id", str(b.pk),
                         "--category", "guides", "--format", "json", output=str(multi))
            self.assertEqual(json.loads(multi.read_text(encoding="utf-8"))["selected_posts"], 2)
            with self.assertRaises(CommandError):
                call_command("audit_published_content", "--slug", "missing",
                             output=str(Path(directory) / "missing.csv"))

    def test_tag_suggestions_are_relevant_existing_same_category_phrases(self):
        catalog = tag_catalog([
            (1, "guides", ["Aadhaar Update", " aadhaar update ", "Jobs"]),
            (2, "jobs", ["Recruitment"]),
            (3, "guides", ["PAN Card"]),
        ])
        result = tag_audit("guides", ["Jobs", "jobs"], "Aadhaar Update Recruitment", "", catalog)
        self.assertIn("Duplicate normalized tag", result["tag_issues"])
        self.assertIn("generic-only", result["tag_issues"])
        self.assertEqual(result["suggested_existing_tags"], "Aadhaar Update")
        row = next(row for row in tag_report(catalog) if row["normalized_tag"] == "aadhaar update")
        self.assertEqual(row["published_posts"], 1)
        self.assertIn("spelling variants", row["review"])
