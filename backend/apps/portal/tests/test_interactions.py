# File Location: shivanyams/backend/apps/portal/tests/test_interactions.py
# References: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2), read-only.
# Repository Commit: d613340b91c030a8f7082824dc21d13c0e7b9cc6
# Cleanup Status: Cleanup Pending
# Cleanup Info: Visitor grouping, ambiguity, preserved snapshots, dashboard totals and scoped history regression; UI/SDK/custom/CSS: 0. Runtime pending.
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient, APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import (
    Category,
    ImportantLink,
    NewsletterSubscription,
    OutboundLinkClick,
    Post,
    PostView,
    SavedPost,
    ToolDetails,
    WebsiteView,
)


class BrowserAPIClient(APIClient):
    def __init__(self, **defaults):
        defaults.setdefault("HTTP_USER_AGENT", "Mozilla/5.0 Chrome/130.0")
        super().__init__(**defaults)


class BrowserAPITestCase(APITestCase):
    client_class = BrowserAPIClient


class SharedInteractionTests(BrowserAPITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.posts = []
        for kind in ("jobs", "videos"):
            category = Category.objects.create(name_en=kind.title(), slug=kind)
            cls.posts.append(Post.objects.create(
                category=category, owner_auth_id="admin", title_en=kind.title(),
                slug=kind, status=Post.Status.PUBLISHED, published_at=timezone.now(),
                comments_enabled=True, reactions_enabled=True,
            ))

    def setUp(self):
        self.login("member")

    def login(self, identity):
        self.client.force_authenticate(user=ExternalAuthUser(identity, {
            "roles": ["user"], "email": f"{identity}@example.com", "first_name": "Member",
        }))

    def url(self, name, post):
        return reverse(name, kwargs={"post_id": post.pk})

    def test_save_and_unsave(self):
        url = reverse("saved-posts")
        for post in self.posts:
            for _ in range(2):
                self.assertEqual(self.client.post(url, {"post_id": post.pk}, format="json").status_code, 201)
        self.assertEqual(SavedPost.objects.count(), 2)
        self.assertEqual(self.client.get(url).data["count"], 2)
        for post in self.posts:
            self.assertEqual(self.client.delete(self.url("unsave-post", post)).status_code, 204)
        self.assertEqual(self.client.get(url).data["count"], 0)

    def test_saved_posts_are_private(self):
        url = reverse("saved-posts")
        post = self.posts[0]
        self.assertEqual(self.client.post(url, {"post_id": post.pk}, format="json").status_code, 201)
        self.login("other")
        self.assertEqual(self.client.get(url).data["count"], 0)
        self.assertEqual(self.client.delete(self.url("unsave-post", post)).status_code, 204)
        self.assertEqual(SavedPost.objects.count(), 1)

    def test_cannot_save_draft(self):
        post = self.posts[0]
        Post.objects.filter(pk=post.pk).update(status=Post.Status.DRAFT, published_at=None)
        self.assertEqual(self.client.post(reverse("saved-posts"), {"post_id": post.pk}, format="json").status_code, 404)

    def test_reaction_lifecycle(self):
        for post in self.posts:
            url = self.url("post-reactions", post)
            for reaction, likes, dislikes in (("like", 1, 0), ("like", 1, 0), ("dislike", 0, 1)):
                response = self.client.post(url, {"reaction": reaction}, format="json")
                self.assertEqual(response.status_code, 200, response.data)
                self.assertEqual(response.data["likes_count"], likes)
                self.assertEqual(response.data["dislikes_count"], dislikes)
            response = self.client.delete(url)
            self.assertEqual(response.status_code, 200)
            self.assertIsNone(response.data["reaction"])
            self.assertEqual(response.data["likes_count"], 0)
            self.assertEqual(response.data["dislikes_count"], 0)

    def test_invalid_reaction(self):
        self.assertEqual(self.client.post(self.url("post-reactions", self.posts[0]), {"reaction": "invalid"}, format="json").status_code, 400)

    def test_disabled_reactions(self):
        post = self.posts[0]
        Post.objects.filter(pk=post.pk).update(reactions_enabled=False)
        self.assertEqual(self.client.post(self.url("post-reactions", post), {"reaction": "like"}, format="json").status_code, 404)

    def test_comment_lifecycle(self):
        for post in self.posts:
            url = self.url("post-comments", post)
            response = self.client.post(url, {"content": "Thank you for the information."}, format="json")
            self.assertEqual(response.status_code, 201, response.data)
            detail = reverse("comment-detail", kwargs={"comment_id": response.data["id"]})
            self.assertEqual(len(self.client.get(url).data), 1)
            response = self.client.patch(detail, {"content": "Thank you for this helpful information."}, format="json")
            self.assertEqual(response.status_code, 200, response.data)
            self.assertTrue(response.data["edited"])
            self.assertEqual(self.client.delete(detail).status_code, 204)
            post.refresh_from_db()
            self.assertEqual(post.comments_count, 0)

    def test_other_user_cannot_edit_or_delete_comment(self):
        response = self.client.post(self.url("post-comments", self.posts[0]), {"content": "Thank you."}, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        detail = reverse("comment-detail", kwargs={"comment_id": response.data["id"]})
        self.login("other")
        self.assertEqual(self.client.patch(detail, {"content": "Changed"}, format="json").status_code, 404)
        self.assertEqual(self.client.delete(detail).status_code, 404)

    def test_empty_comment_rejected(self):
        self.assertEqual(self.client.post(self.url("post-comments", self.posts[0]), {"content": " "}, format="json").status_code, 400)

    def test_disabled_comments(self):
        post = self.posts[0]
        Post.objects.filter(pk=post.pk).update(comments_enabled=False)
        url = self.url("post-comments", post)
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.client.post(url, {"content": "Thank you."}, format="json").status_code, 404)

    def test_report_limit_per_user(self):
        for post in self.posts:
            url = self.url("post-reports", post)
            self.login("member")
            for _ in range(3):
                self.assertEqual(self.client.post(url, {"reason": "incorrect"}, format="json").status_code, 201)
            response = self.client.post(url, {"reason": "incorrect"}, format="json")
            self.assertEqual(response.status_code, 400)
            self.assertTrue(response.data["report_limit_reached"])
            self.login("other")
            self.assertEqual(self.client.get(url).data["user_report_count"], 0)
            self.assertEqual(self.client.post(url, {"reason": "incorrect"}, format="json").status_code, 201)

    def test_empty_report_reason(self):
        self.assertEqual(self.client.post(self.url("post-reports", self.posts[0]), {}, format="json").status_code, 400)

    def test_question_privacy_and_deletion(self):
        for post in self.posts:
            self.login("member")
            url = self.url("post-questions", post)
            response = self.client.post(url, {"question": "Where can I find more information?"}, format="json")
            self.assertEqual(response.status_code, 201, response.data)
            detail = reverse("post-question-detail", kwargs={"post_id": post.pk, "question_id": response.data["id"]})
            self.assertEqual(len(self.client.get(url).data), 1)
            self.login("other")
            self.assertEqual(self.client.get(url).data, [])
            self.assertEqual(self.client.delete(detail).status_code, 404)
            self.login("member")
            self.assertEqual(self.client.delete(detail).status_code, 204)
            self.assertEqual(self.client.get(url).data, [])

    def test_empty_question_rejected(self):
        self.assertEqual(self.client.post(self.url("post-questions", self.posts[0]), {"question": " "}, format="json").status_code, 400)

    def test_newsletter_account_email_cannot_be_overridden(self):
        url = reverse("newsletter-subscribe")
        response = self.client.post(url, {"email": "other@example.com"}, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["email"], "member@example.com")
        self.assertTrue(self.client.get(url).data["subscribed"])
        self.assertEqual(self.client.delete(url, format="json").status_code, 200)
        self.assertFalse(self.client.get(url).data["subscribed"])

    def test_guest_newsletter_token_and_duplicate_subscription(self):
        self.client.force_authenticate(user=None)
        url = reverse("newsletter-subscribe")
        payload = {"email": "guest@example.com"}
        response = self.client.post(url, payload, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        token = response.data["unsubscribe_token"]
        response = self.client.post(url, payload, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["already_subscribed"])
        self.assertEqual(NewsletterSubscription.objects.count(), 1)
        for invalid in ({**payload, "unsubscribe_token": "invalid"}, {"email": "other@example.com", "unsubscribe_token": token}):
            self.assertEqual(self.client.delete(url, invalid, format="json").status_code, 400)
        self.assertTrue(NewsletterSubscription.objects.get().is_active)
        self.assertEqual(self.client.delete(url, {**payload, "unsubscribe_token": token}, format="json").status_code, 200)
        self.assertFalse(NewsletterSubscription.objects.get().is_active)


class ToolViewTests(BrowserAPITestCase):
    def test_quick_use_and_page_share_post_counter(self):
        category = Category.objects.create(name_en="Tools", slug="tools")
        post = Post.objects.create(category=category, owner_auth_id="admin", title_en="Age Calculator", slug="age-calculator", status=Post.Status.PUBLISHED, published_at=timezone.now(), is_active=True)
        ToolDetails.objects.create(post=post, tool_key="age", is_interactive=True, configuration={"display_mode": "both"})
        url = reverse("track-post-view", kwargs={"post_id": post.pk})
        for source in ("page", "quick_use", "quick_use"):
            response = self.client.post(url, {"visitor_id": "same-browser", "view_type": source}, format="json")
            self.assertEqual(response.status_code, 201, response.data)
        post.refresh_from_db()
        self.assertEqual(post.views_count, 3)
        self.assertEqual(post.unique_visitors_count, 1)
        self.assertEqual(PostView.objects.filter(post=post, view_type="quick_use").count(), 2)
        self.assertEqual(WebsiteView.objects.count(), 0)
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        analytics = reverse("admin-website-analytics")
        result = self.client.get(analytics, {"type": "posts"}).data
        self.assertEqual(result["posts"][0]["views"], 3)
        self.assertEqual(result["posts"][0]["category"], "tools")
        events = self.client.get(analytics, {"type": "posts", "post_id": post.pk}).data["events"]
        self.assertEqual([event["view_type"] for event in events].count("quick_use"), 2)

    def test_quick_use_rejected_for_non_tools(self):
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        post = Post.objects.create(category=category, owner_auth_id="admin", title_en="Job", slug="job", status=Post.Status.PUBLISHED, published_at=timezone.now(), is_active=True)
        url = reverse("track-post-view", kwargs={"post_id": post.pk})
        self.assertEqual(self.client.post(url, {"visitor_id": "browser", "view_type": "quick_use"}, format="json").status_code, 400)
        self.assertEqual(self.client.post(url, {"visitor_id": "browser", "view_type": "invalid"}, format="json").status_code, 400)
        self.assertEqual(self.client.post(url, {"visitor_id": "browser"}, format="json").status_code, 201)
        self.assertEqual(PostView.objects.get(post=post).view_type, "page")


class OutboundAnalyticsTests(BrowserAPITestCase):
    def test_link_clicks_are_separate_and_rankable(self):
        link = ImportantLink.objects.create(name_en="Official site", name_mr="Official site", name_hi="Official site", url="https://example.org/apply", sort_order=2)
        url = reverse("track-outbound-link")
        response = self.client.post(url, {"target_url": link.url + "?token=private", "source_path": "/tools", "useful_link_id": link.pk, "attribution": {"utm_source": "test", "secret": "ignored"}}, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        click = OutboundLinkClick.objects.get()
        self.assertEqual(click.useful_link, link)
        self.assertEqual(click.target_url, link.url)
        self.assertEqual(click.attribution, {"utm_source": "test"})
        self.assertEqual(WebsiteView.objects.count(), 0)
        self.assertEqual(self.client.get(reverse("important-links")).data[0]["click_count"], 1)
        self.assertEqual(self.client.post(url, {"target_url": "javascript:alert(1)", "source_path": "/"}, format="json").status_code, 400)

    def test_website_attribution_allowlist(self):
        response = self.client.post(reverse("track-website-view"), {"visitor_id": "browser", "path": "/", "referrer_url": "https://example.org/?secret=1", "attribution": {"utm_campaign": "launch", "private": "ignore"}}, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        event = WebsiteView.objects.get()
        self.assertEqual(event.referrer_url, "https://example.org/")
        self.assertEqual(event.attribution, {"utm_campaign": "launch"})


class ClientIPTests(BrowserAPITestCase):
    def test_trusted_proxy_and_spoofing(self):
        from django.test import RequestFactory, override_settings

        from apps.portal.client_ip import get_client_ip
        factory = RequestFactory()
        with override_settings(PORTAL_TRUSTED_PROXY_NETWORKS=["172.18.0.1/32"]):
            self.assertEqual(get_client_ip(factory.get("/", REMOTE_ADDR="172.18.0.1", HTTP_X_REAL_IP="2001:db8::1")), "2001:db8::1")
            self.assertEqual(get_client_ip(factory.get("/", REMOTE_ADDR="203.0.113.2", HTTP_X_REAL_IP="198.51.100.4")), "203.0.113.2")
            self.assertIsNone(get_client_ip(factory.get("/", REMOTE_ADDR="172.18.0.1", HTTP_X_REAL_IP="1.2.3.4, 5.6.7.8")))

    def test_anonymous_browser_identity_and_event_ip(self):
        from django.test import override_settings
        with override_settings(PORTAL_TRUSTED_PROXY_NETWORKS=["172.18.0.1/32"]):
            for browser, ip in [("one", "203.0.113.1"), ("two", "203.0.113.1"), ("one", "203.0.113.2")]:
                response = self.client.post(reverse("track-website-view"), {"visitor_id": browser, "path": "/"}, format="json", REMOTE_ADDR="172.18.0.1", HTTP_X_REAL_IP=ip)
                self.assertEqual(response.status_code, 201)
            self.assertEqual(WebsiteView.objects.values("visitor").distinct().count(), 2)
            self.assertEqual(WebsiteView.objects.order_by("-viewed_at").first().ip_address, "203.0.113.2")
            response = self.client.post(reverse("track-outbound-link"), {"target_url": "https://example.org/", "source_path": "/"}, format="json", REMOTE_ADDR="172.18.0.1", HTTP_X_REAL_IP="2001:db8::2")
            self.assertEqual(response.status_code, 201)
            self.assertEqual(OutboundLinkClick.objects.get().ip_address, "2001:db8::2")


class AdminIdentityTests(BrowserAPITestCase):
    def test_verified_name_and_email_fallback(self):
        from apps.portal.admin_identity import (
            capture_admin_identity,
            enrich_admin_identities,
        )
        user = ExternalAuthUser("member", {"email": "member@example.com", "first_name": " ", "last_name": ""})
        capture_admin_identity(user)
        row = {"auth_user_id": "member", "full_name": ""}
        enrich_admin_identities(row)
        self.assertEqual(row["full_name"], "member@example.com")
        self.assertEqual(row["user_email"], "member@example.com")
        capture_admin_identity(ExternalAuthUser("member", {"email": "member@example.com", "first_name": "Asha", "last_name": "Patil"}))
        enrich_admin_identities(row)
        self.assertEqual(row["full_name"], "Asha Patil")

    def test_admin_response_and_public_access(self):
        from apps.portal.admin_identity import capture_admin_identity
        user = ExternalAuthUser("member", {"email": "member@example.com", "roles": ["user"]})
        capture_admin_identity(user)
        self.client.force_authenticate(user=user)
        self.client.post(reverse("track-website-view"), {"visitor_id": "browser", "path": "/"}, format="json")
        url = reverse("admin-website-analytics")
        self.assertEqual(self.client.get(url, {"type": "visitors"}).status_code, 403)
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        result = self.client.get(url, {"type": "visitors"}).data
        self.assertEqual(result["visitors"][0]["full_name"], "member@example.com")


class VisitorGroupingTests(BrowserAPITestCase):
    def test_login_combines_browser_history_without_merging_shared_ip_accounts(self):
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        post = Post.objects.create(category=category, title_en="Job", slug="grouping-job",
                                   status=Post.Status.PUBLISHED, published_at=timezone.now(), is_active=True)
        web = reverse("track-website-view")
        track = reverse("track-post-view", kwargs={"post_id": post.pk})
        analytics = reverse("admin-website-analytics")
        admin = ExternalAuthUser("admin", {"roles": ["admin"]})
        first = ExternalAuthUser("first", {"roles": ["user"], "full_name": "First Member"})
        second = ExternalAuthUser("second", {"roles": ["user"], "full_name": "Second Member"})

        def visit(browser, user=None, path="/"):
            self.client.force_authenticate(user=user)
            self.assertEqual(self.client.post(web, {"visitor_id": browser, "path": path}, format="json", REMOTE_ADDR="127.0.0.1").status_code, 201)
            self.assertEqual(self.client.post(track, {"visitor_id": browser}, format="json", REMOTE_ADDR="127.0.0.1").status_code, 201)

        visit("browser-one")
        visit("browser-one", first, "/jobs")
        visit("browser-one")
        visit("browser-two", second)
        self.client.force_authenticate(user=admin)
        for post_history in (False, True):
            query = {"type": "visitors", **({"post_visitors": "true"} if post_history else {})}
            rows = self.client.get(analytics, query).data["visitors"]
            self.assertEqual(len(rows), 2)
            row = next(row for row in rows if row["auth_user_id"] == "first")
            self.assertEqual(row["total_views"], 3)
            self.assertEqual(row["full_name"], "First Member")
            detail = self.client.get(analytics, {**query, "visitor_id": row["visitor_id"]}).data
            self.assertEqual(detail["visitor"]["total_views"], 3)
            self.assertEqual(sum(page["views"] for page in detail["pages"]), 3)
            page = detail["pages"][0]
            events = self.client.get(analytics, {"path": page["path"], "visitor_id": row["visitor_id"],
                                               **({"post_visitors": "true"} if post_history else {})}).data
            self.assertEqual(events["views"], page["views"])

        # Multiple accounts on one browser make its anonymous history ambiguous.
        visit("browser-one", second)
        self.client.force_authenticate(user=admin)
        for post_history in (False, True):
            query = {"type": "visitors", **({"post_visitors": "true"} if post_history else {})}
            rows = self.client.get(analytics, query).data["visitors"]
            self.assertEqual({row["auth_user_id"]: row["total_views"] for row in rows},
                             {"": 2, "first": 1, "second": 2})
        self.assertEqual(WebsiteView.objects.filter(auth_user_id="").count(), 2)
        self.assertEqual(PostView.objects.filter(auth_user_id="").count(), 2)
        stats = self.client.get(reverse("admin-dashboard-stats")).data
        self.assertEqual(stats["website_visitors_count"], 3)
        self.assertEqual(stats["post_visitors_count"], 3)


class ImportantLinkFreshnessTests(BrowserAPITestCase):
    def test_public_directory_reflects_database_changes(self):
        url = reverse("important-links")
        self.assertEqual(self.client.get(url).data, [])
        link = ImportantLink.objects.create(
            name_en="Official portal", name_mr="Official portal",
            name_hi="Official portal", url="https://example.org/", active=True,
        )
        response = self.client.get(url, HTTP_AUTHORIZATION="Bearer expired-token")
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertEqual(response.data[0]["id"], link.id)
        link.name_en = "Updated portal"
        link.save(update_fields=["name_en"])
        self.assertEqual(self.client.get(url).data[0]["name_en"], "Updated portal")
        link.active = False
        link.save(update_fields=["active"])
        self.assertEqual(self.client.get(url).data, [])
        link.active = True
        link.save(update_fields=["active"])
        self.assertEqual(len(self.client.get(url).data), 1)
        link.delete()
        self.assertEqual(self.client.get(url).data, [])


class PeriodStatisticsTests(BrowserAPITestCase):
    def test_period_counts_and_current_status(self):
        from datetime import timedelta

        from apps.portal.models import WebsiteVisitor

        now = timezone.now()
        visitor = WebsiteVisitor.objects.create(visitor_id="stats-browser")
        for age in (0.25, 1, 2, 8, 20, 31):
            view = WebsiteView.objects.create(visitor=visitor, path="/")
            WebsiteView.objects.filter(pk=view.pk).update(viewed_at=now - timedelta(days=age))
        url = reverse("admin-dashboard-stats")
        self.assertIn(self.client.get(url, {"type": "statistics"}).status_code, (401, 403))
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        seven = self.client.get(url, {"type": "statistics", "period": "7"})
        self.assertEqual(seven.status_code, 200)
        self.assertEqual(seven.data["metrics"]["website_views"]["value"], 3)
        daily = self.client.get(url, {"type": "statistics", "period": "24h"}).data["metrics"]
        self.assertEqual(daily["website_views"]["value"], 1)
        self.assertEqual(daily["website_views"]["previous"], 1)
        self.assertEqual(seven.data["metrics"]["website_views"]["previous"], 1)
        self.assertTrue(seven.data["metrics"]["drafts"]["snapshot"])
        self.assertIsNone(seven.data["metrics"]["drafts"]["previous"])
        thirty = self.client.get(url, {"type": "statistics", "period": "30"}).data["metrics"]
        self.assertEqual(thirty["website_views"]["value"], 5)
        self.assertEqual(thirty["website_views"]["previous"], 1)
        all_time = self.client.get(url, {"type": "statistics", "period": "all"}).data["metrics"]
        self.assertEqual(all_time["website_views"]["value"], 6)
        self.assertIsNone(all_time["website_views"]["previous"])
        self.assertEqual(self.client.get(url, {"type": "statistics", "period": "invalid"}).status_code, 400)
