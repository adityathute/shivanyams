import csv
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory

from django.core.management import call_command
from django.test import SimpleTestCase, TestCase
from django.utils import timezone

from apps.portal.content_quality_checks import category_checks, fingerprint, similarity_candidates
from apps.portal.models import Category, Post

from apps.portal.management.commands.audit_published_content import audit_rows, csv_cell, valid_link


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
            self.assertIn("Missing category-specific details", rows[0]["issues"])
        self.assertEqual(before, list(Post.objects.order_by("pk").values()))
