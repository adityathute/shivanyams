"""Small database fixtures verify actual indexed and catalogue scoring."""
from unittest.mock import patch

from django.test import TestCase
from django.utils import timezone

from apps.portal.content_index import CandidateSignatures, index_post, compare_document
from apps.portal.incremental_audit import calculate, refresh_post, current_results
from apps.portal.management.commands.audit_published_content import audit_rows
from apps.portal.models import Category, Post, ContentComparisonInvalidation


class IncrementalParityTests(TestCase):
    def setUp(self):
        self.category = Category.objects.create(slug="guides", name_en="Guides")
        self.posts = []
        self.documents = {}

    def add_document(self, slug, body):
        post = Post.objects.create(category=self.category, slug=slug, title_en=slug,
                                   status=Post.Status.PUBLISHED, published_at=timezone.now())
        self.posts.append(post)
        self.documents[post.pk] = {
            "slug": slug, "title_en": slug, "summary_en": slug + " summary",
            "body_en": body, "important_links": [{"url": "https://example.gov.in/"}],
        }
        return post

    def document(self, post):
        return self.documents[post.pk]

    def test_exact_passage_and_concentration_parity(self):
        body = " ".join("word" + str(i) for i in range(100))
        first = self.add_document("first", body)
        self.add_document("second", body)
        self.add_document("third", body)
        self.add_document("distinct", "Unrelated information about a different service")
        with patch("apps.portal.management.commands.audit_published_content.audit_post_document", side_effect=self.document):
            for post in self.posts:
                index_post(post.pk)
            full = {row["post_id"]: row for row in audit_rows([
                (post.pk, "guides", self.documents[post.pk]) for post in self.posts
            ])}
            for post in self.posts:
                result = calculate(post)
                row = result["row"]
                with self.subTest(post=post.pk):
                    self.assertTrue(result["indexed_comparison"]["coverage_complete"])
                    self.assertEqual(set(row["issues"].split(" | ")), set(full[post.pk]["issues"].split(" | ")))
                    self.assertEqual(row["audit_score"], full[post.pk]["audit_score"])
                    self.assertEqual(row["repeated_passages"], full[post.pk]["repeated_passages"])
                    self.assertEqual(row["shared_narrative_pct_en"], full[post.pk]["shared_narrative_pct_en"])
            refresh_post(first)
            self.assertIn(first.pk, current_results([first.pk]))
            ContentComparisonInvalidation.objects.filter(post=first).update(changed_at=timezone.now())
            self.assertNotIn(first.pk, current_results([first.pk]))

    def test_near_narrative_and_incomplete_index(self):
        body = " ".join("word" + str(i) for i in range(70))
        first = self.add_document("first", body)
        second = self.add_document("second", body.replace("word35", "replacement"))
        with patch("apps.portal.management.commands.audit_published_content.audit_post_document", side_effect=self.document):
            index_post(first.pk)
            result = compare_document("guides", self.documents[first.pk], first.pk)
            self.assertFalse(result["coverage_complete"])
            index_post(second.pk)
            result = calculate(first)
            full = next(row for row in audit_rows([
                (post.pk, "guides", self.documents[post.pk]) for post in self.posts
            ]) if row["post_id"] == first.pk)
            self.assertTrue(result["indexed_comparison"]["near_narrative_found"])
            self.assertEqual(set(result["row"]["issues"].split(" | ")), set(full["issues"].split(" | ")))


    def test_cached_candidates_preserve_comparison(self):
        body = " ".join("word" + str(i) for i in range(70))
        first = self.add_document("first", body)
        self.add_document("second", body.replace("word35", "replacement"))
        with patch("apps.portal.management.commands.audit_published_content.audit_post_document", side_effect=self.document) as reader:
            for post in self.posts:
                index_post(post.pk)
            cache = CandidateSignatures()
            first_result = compare_document("guides", self.documents[first.pk], first.pk, signature_cache=cache)
            reader.reset_mock()
            second_result = compare_document("guides", self.documents[first.pk], first.pk, signature_cache=cache)
            self.assertEqual(first_result, second_result)
            reader.assert_not_called()
