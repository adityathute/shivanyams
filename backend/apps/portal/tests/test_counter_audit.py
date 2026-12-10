from django.test import TestCase
from django.utils import timezone

from apps.portal.counter_audit import counter_audit
from apps.portal.models import (
    Category,
    ExcludedTrafficEvent,
    Post,
    PostView,
    PostVisitor,
)


class CounterAuditTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        cls.post = Post.objects.create(
            category=category, title_en="Audit job", slug="audit-job",
            status=Post.Status.PUBLISHED, published_at=timezone.now(), is_active=True,
            views_count=2, unique_visitors_count=2,
        )
        for raw in ("a", "b"):
            visitor = PostVisitor.objects.create(post=cls.post, visitor_id=raw)
            PostView.objects.create(post=cls.post, visitor=visitor, auth_user_id="same-account")
        ExcludedTrafficEvent.objects.create(source="post", kind="admin", post=cls.post)

    def test_identity_difference_is_not_counter_corruption(self):
        result = counter_audit()
        self.assertEqual(result["totals"]["posts_with_counter_discrepancy"], 0)
        self.assertEqual(result["totals"]["posts_with_identity_difference"], 1)
        row = result["differences"][0]
        self.assertEqual(row["resolved_unique_visitors"], 1)
        self.assertEqual(row["excluded_post_events"], 1)
        self.assertFalse(row["counter_discrepancy"])

    def test_counter_difference_is_reported_without_repair(self):
        Post.objects.filter(pk=self.post.pk).update(views_count=9)
        result = counter_audit()
        self.assertEqual(result["totals"]["posts_with_counter_discrepancy"], 1)
        self.assertEqual(result["differences"][0]["stored_views_minus_events"], 7)
        self.post.refresh_from_db()
        self.assertEqual(self.post.views_count, 9)
        self.assertEqual(PostView.objects.count(), 2)

    def test_visitor_event_integrity_difference(self):
        PostVisitor.objects.filter(post=self.post).update(visit_count=5)
        result = counter_audit()
        self.assertEqual(result["integrity"]["visitor_rows_with_event_count_difference"], 2)
        self.assertEqual(result["differences"][0]["browser_visits_minus_events"], 8)

    def test_excluded_history_without_post_is_preserved(self):
        ExcludedTrafficEvent.objects.create(source="post", kind="search_bot")
        result = counter_audit()
        self.assertEqual(result["integrity"]["excluded_post_events_without_post"], 1)
        self.assertEqual(ExcludedTrafficEvent.objects.count(), 2)
