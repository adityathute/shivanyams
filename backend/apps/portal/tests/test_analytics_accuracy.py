from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import (
    Category,
    Post,
    PostView,
    PostVisitor,
    WebsiteView,
    WebsiteVisitor,
)
from apps.portal.traffic_statistics import traffic_totals
from apps.portal.visitor_analytics import VisitorAnalytics, account_key, browser_key


class AnalyticsAccuracyTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        cls.post = Post.objects.create(
            category=category, title_en="Accuracy job", slug="accuracy-job",
            status=Post.Status.PUBLISHED, published_at=timezone.now(), is_active=True,
        )
        guest = WebsiteVisitor.objects.create(visitor_id=browser_key("browser-a"))
        member = WebsiteVisitor.objects.create(visitor_id=account_key("member"), auth_user_id="member")
        for visitor, raw, auth in (
            (guest, "browser-a", ""),
            (member, "browser-a", "member"),
            (member, "browser-b", "member"),
        ):
            WebsiteView.objects.create(
                visitor=visitor, browser_key=browser_key(raw), auth_user_id=auth, path="/jobs",
            )
            post_visitor, _ = PostVisitor.objects.get_or_create(post=cls.post, visitor_id=raw)
            PostView.objects.create(post=cls.post, visitor=post_visitor, auth_user_id=auth)
        other = WebsiteVisitor.objects.create(visitor_id=browser_key("other"))
        WebsiteView.objects.create(visitor=other, browser_key=other.visitor_id, path="/guides")

    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        self.url = reverse("admin-website-analytics")

    def test_page_summary_and_details_use_resolved_identities(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        pages = {row["path"]: row for row in response.data["pages"]}
        self.assertEqual(pages["/jobs"]["views"], 3)
        self.assertEqual(pages["/jobs"]["unique_visitors"], 1)
        self.assertEqual(response.data["visitors_count"], 2)
        detail = self.client.get(self.url, {"path": "/jobs"})
        self.assertEqual(detail.data["views"], 3)
        self.assertEqual(detail.data["unique_visitors"], 1)
        self.assertEqual(len({row["visitor_id"] for row in detail.data["events"]}), 1)

    def test_post_summary_and_details_use_resolved_identities(self):
        summary = self.client.get(self.url, {"type": "posts"})
        detail = self.client.get(self.url, {"type": "posts", "post_id": self.post.pk})
        self.assertEqual(summary.data["posts"][0]["unique_visitors"], 1)
        self.assertEqual(detail.data["unique_visitors"], 1)
        self.assertEqual(detail.data["views"], 3)
        self.assertEqual(traffic_totals()["post"]["public_unique_visitors"], 1)

    def test_reads_preserve_historical_events_and_counters(self):
        before = list(WebsiteView.objects.order_by("pk").values())
        post_before = list(PostView.objects.order_by("pk").values())
        counters = (self.post.views_count, self.post.unique_visitors_count)
        self.client.get(self.url)
        self.client.get(self.url, {"type": "posts"})
        self.client.get(self.url, {"type": "traffic"})
        self.assertEqual(list(WebsiteView.objects.order_by("pk").values()), before)
        self.assertEqual(list(PostView.objects.order_by("pk").values()), post_before)
        self.post.refresh_from_db()
        self.assertEqual((self.post.views_count, self.post.unique_visitors_count), counters)

    def test_member_cannot_access_analytics(self):
        self.client.force_authenticate(user=ExternalAuthUser("member", {"roles": ["user"]}))
        for kind in ("views", "posts", "traffic", "traffic-details"):
            self.assertEqual(self.client.get(self.url, {"type": kind}).status_code, 403)

    def test_identity_counts_match_visitor_history(self):
        identities = VisitorAnalytics()
        self.assertEqual(identities.count(), len(identities.rows()))
        self.assertEqual(identities.count(post=True), len(identities.rows(post=True)))
        self.assertEqual(identities.combined_count(), 2)


    def test_window_identity_reuse_respects_cutoff(self):
        from datetime import timedelta
        cutoff = timezone.now()
        identities = VisitorAnalytics(upper=cutoff)
        for post, model in ((False, WebsiteView), (True, PostView)):
            expected = identities.event_identity_keys(model.objects.filter(viewed_at__lt=cutoff), post=post)
            with self.assertNumQueries(0):
                self.assertEqual(identities.window_identity_keys(None, cutoff, post=post), expected)
            lower = cutoff - timedelta(days=1)
            expected = identities.event_identity_keys(model.objects.filter(viewed_at__gte=lower, viewed_at__lt=cutoff), post=post)
            self.assertEqual(identities.window_identity_keys(lower, cutoff, post=post), expected)

    def test_shared_identity_sets_preserve_summary_counts(self):
        from apps.portal.statistics_scope import StatisticsScope
        cutoff = timezone.now()
        identities = VisitorAnalytics(upper=cutoff)
        keys = {post: identities.window_identity_keys(None, cutoff, post=post) for post in (False, True)}
        scope = StatisticsScope(None, cutoff, identities)
        self.assertEqual(scope.counts(identity_keys=keys), scope.counts())
        self.assertEqual(traffic_totals(identities, upper=cutoff, identity_keys=keys),
                         traffic_totals(identities, upper=cutoff))


    def test_request_local_identity_hashes_preserve_results(self):
        identities = VisitorAnalytics()
        other = VisitorAnalytics()
        for raw in ("browser-a", "browser-b", "other"):
            self.assertEqual(identities._browser_key(raw), browser_key(raw))
        for auth in ("member", "another"):
            self.assertEqual(identities._account_key(auth), account_key(auth))
        before = identities._browser_key.cache_info().hits
        identities._browser_key("browser-a")
        self.assertEqual(identities._browser_key.cache_info().hits, before + 1)
        self.assertIsNot(identities._browser_key, other._browser_key)
        self.assertEqual(identities._browser_key.cache_info().maxsize, 8192)
        self.assertEqual(identities._account_key.cache_info().maxsize, 8192)

    def test_visitor_metadata_projection_preserves_rows(self):
        identities = VisitorAnalytics()
        for post in (False, True):
            rows = identities.rows(post=post)
            self.assertEqual(len(rows), identities.count(post=post))
            for row in rows:
                for field in ("ip_address", "device", "language", "browser", "full_name"):
                    self.assertIn(field, row)
