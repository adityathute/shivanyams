from django.test import TestCase
from django.utils import timezone

from apps.portal.models import (
    Category,
    Post,
    PostView,
    PostVisitor,
    WebsiteView,
    WebsiteVisitor,
)
from apps.portal.visitor_analytics import VisitorAnalytics, account_key, browser_key


class VisitorIdentityTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        cls.post = Post.objects.create(
            category=category, title_en="Job", slug="identity-job",
            status=Post.Status.PUBLISHED, published_at=timezone.now(), is_active=True,
        )

    def website(self, raw, auth=""):
        key = account_key(auth) if auth else browser_key(raw)
        visitor, _ = WebsiteVisitor.objects.get_or_create(visitor_id=key, defaults={"auth_user_id": auth})
        WebsiteView.objects.create(
            visitor=visitor, browser_key=browser_key(raw), auth_user_id=auth,
            path="/jobs", ip_address="1.1.1.1",
        )

    def post_view(self, raw, auth=""):
        visitor, _ = PostVisitor.objects.get_or_create(post=self.post, visitor_id=raw)
        PostView.objects.create(post=self.post, visitor=visitor, auth_user_id=auth, ip_address="1.1.1.1")

    def test_repeat_and_cross_source_union(self):
        for _ in range(10):
            self.website("browser-a")
            self.post_view("browser-a")
        self.post_view("post-only")
        analytics = VisitorAnalytics()
        self.assertEqual(analytics.count(), 1)
        self.assertEqual(analytics.count(post=True), 2)
        self.assertEqual(analytics.combined_count(), 2)
        self.assertEqual(analytics.post_identity_counts(), {self.post.pk: 2})

    def test_same_account_multiple_devices_and_anonymous_history(self):
        self.website("browser-a")
        self.post_view("browser-a")
        self.website("browser-a", "member")
        self.post_view("browser-b", "member")
        self.website("browser-b", "member")
        analytics = VisitorAnalytics()
        self.assertEqual(analytics.combined_count(), 1)
        self.assertEqual(analytics.post_identity_counts(), {self.post.pk: 1})

    def test_shared_browser_with_two_accounts_remains_ambiguous(self):
        self.website("shared")
        self.website("shared", "member-a")
        self.post_view("shared", "member-b")
        analytics = VisitorAnalytics()
        self.assertEqual(analytics.identity(browser_key("shared"), ""), (browser_key("shared"), ""))
        self.assertEqual(analytics.combined_count(), 3)

    def test_same_ip_different_browsers_and_accounts(self):
        self.website("browser-a")
        self.website("browser-b")
        self.post_view("browser-c", "member-a")
        self.post_view("browser-d", "member-b")
        self.assertEqual(VisitorAnalytics().combined_count(), 4)
