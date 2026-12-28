# File Location: shivanyams/backend/apps/portal/tests/test_admin_command_summary.py
# References: existing Portal models and aggregate snapshots (read-only SDK/Auth).
# Cleanup Status: Not Reviewed; focused KPI aggregate and cache regression coverage.
from datetime import datetime, timedelta
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.admin_command_summary import (
    AUDIENCE_CACHE_KEY,
    CACHE_KEY,
    SEARCH_CACHE_KEY,
)
from apps.portal.admin_content_audit import REPORT_ORIGIN, REPORT_SERVICE
from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import (
    AchievementState,
    Category,
    ExcludedTrafficEvent,
    Post,
    PostView,
    PostVisitor,
    SeoMeasurement,
    StaffSubmission,
    StaffSubmissionEvent,
    WebsiteView,
    WebsiteVisitor,
)
from apps.portal.seo_metrics import COMMAND_COVERAGE_CACHE_KEY
from apps.portal.visitor_analytics import account_key, browser_key


class AdminCommandSummaryTests(APITestCase):
    def setUp(self):
        for key in (CACHE_KEY, AUDIENCE_CACHE_KEY, SEARCH_CACHE_KEY, COMMAND_COVERAGE_CACHE_KEY):
            cache.delete(key)
            self.addCleanup(cache.delete, key)
        self.now = datetime(2026, 12, 27, 14, 0, tzinfo=ZoneInfo("Asia/Kolkata"))
        self.url = reverse("admin-command-summary")

    def admin(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))

    def view(self, raw, minutes, auth=""):
        key = browser_key(raw)
        visitor, _ = WebsiteVisitor.objects.get_or_create(visitor_id=account_key(auth) if auth else key)
        event = WebsiteView.objects.create(visitor=visitor, browser_key=key, auth_user_id=auth, path="/jobs")
        WebsiteView.objects.filter(pk=event.pk).update(viewed_at=self.now - timedelta(minutes=minutes))

    def test_permissions_even_when_cached(self):
        self.assertIn(self.client.get(self.url).status_code, (401, 403))
        self.admin()
        self.assertEqual(self.client.get(self.url).status_code, 200)
        self.client.force_authenticate(user=ExternalAuthUser("reader", {"roles": ["user"]}))
        self.assertEqual(self.client.get(self.url).status_code, 403)

    def test_public_summary_uses_canonical_identities_and_saved_audit(self):
        self.admin()
        self.view("first", 1500)
        self.view("first", 10, auth="user1")
        self.view("second", 2, auth="user1")
        self.view("third", 1)
        ExcludedTrafficEvent.objects.create(source="website", kind="search_bot", agent="googlebot")
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        Post.objects.create(category=category, owner_auth_id="admin", title_en="Draft", slug="draft")
        Post.objects.create(category=category, owner_auth_id="admin", title_en="Published", slug="published",
                            status=Post.Status.PUBLISHED, is_active=True, published_at=self.now)
        SeoMeasurement.objects.create(origin=REPORT_ORIGIN, service=REPORT_SERVICE, latest={
            "checked_at": self.now.isoformat(), "audit_version": "V8", "compared_published_posts": 1,
            "priorities": {"No flags": 1}, "rows": [{"not_for_dashboard": True}],
        })
        with patch("apps.portal.admin_command_summary.timezone.now", return_value=self.now):
            response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        data = response.data
        self.assertEqual(data["periods"]["today"], {"views": 3, "visitors": 2})
        self.assertEqual(data["periods"]["yesterday"], {"views": 1, "visitors": 1})
        self.assertEqual(data["yesterday_same_time"], {"views": 1, "visitors": 1})
        self.assertEqual(data["periods"]["7"], {"views": 4, "visitors": 2})
        self.assertEqual(data["active_last_5_minutes"], 2)
        self.assertEqual(len(data["daily"]), 7)
        self.assertEqual(sum(row["views"] for row in data["daily"]), 4)
        self.assertEqual(data["inventory"], {"total": 2, "published": 1, "drafts": 1, "pending": 0, "edited": 0})
        self.assertEqual(data["audit"]["priorities"], {"No flags": 1})
        self.assertNotIn("rows", data["audit"])

    def test_all_team_inventory_and_saved_sources_are_cached(self):
        self.admin()
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        published = Post.objects.create(category=category, owner_auth_id="admin", title_en="Live", slug="live",
                                        status=Post.Status.PUBLISHED, is_active=True, published_at=self.now)
        Post.objects.create(category=category, owner_auth_id="admin", title_en="Draft", slug="draft")
        Post.objects.create(category=category, owner_auth_id="admin", title_en="Pending", slug="pending",
                            status=Post.Status.PENDING_REVIEW)
        for author, status, target in (("staff1", "draft", None), ("staff2", "changes_requested", None),
                                       ("staff1", "pending_review", None), ("staff1", "draft", published.pk),
                                       ("staff2", "pending_review", published.pk)):
            StaffSubmission.objects.create(author_auth_id=author, title="Proposal", slug="proposal",
                                           category_slug="jobs", status=status, target_post_id=target)
        visitor = PostVisitor.objects.create(post=published, visitor_id="post-only")
        for minutes in (1, 1500):
            event = PostView.objects.create(post=published, visitor=visitor)
            PostView.objects.filter(pk=event.pk).update(viewed_at=self.now - timedelta(minutes=minutes))
        self.view("returning", 8 * 1440)
        self.view("returning", 10)
        self.view("new", 5)
        AchievementState.objects.create(scope="website", owner="", checked_at=self.now, measurements={
            "registered_accounts": {"value": 42, "measured_at": self.now.isoformat()},
        })
        origin = "https://www.example.com"
        SeoMeasurement.objects.create(origin=origin, service="search-console", latest={
            "available": True, "start": "2026-11-24", "end": "2026-12-23",
            "retrieved_at": self.now.isoformat(), "metrics": {"clicks": 10, "impressions": 100, "ctr": 0.1, "position": 12},
        })
        with patch("apps.portal.admin_command_summary.timezone.now", return_value=self.now), patch(
            "apps.portal.admin_command_summary.safe_origin", return_value=origin,
        ):
            data = self.client.get(self.url).data
        self.assertEqual(data["inventory"], {"total": 3, "published": 1, "drafts": 3, "pending": 3, "edited": 1})
        self.assertEqual(data["audience"]["registered_users"], 42)
        self.assertEqual(data["audience"]["visitors"], 2)
        self.assertEqual(data["audience"]["previous_visitors"], 1)
        self.assertEqual(data["audience"]["returning_percent"], 50)
        self.assertEqual(data["post_views_today"], 1)
        self.assertEqual(data["google_search"]["clicks"], 10)
        self.assertEqual(data["google_search"]["ctr"], 0.1)
        with patch("apps.portal.admin_command_summary.command_summary", side_effect=AssertionError("Cache miss")):
            self.assertEqual(self.client.get(self.url).data, data)

        cache.delete(CACHE_KEY)
        with patch("apps.portal.admin_command_summary.timezone.now", return_value=self.now), patch(
            "apps.portal.admin_command_summary.safe_origin", side_effect=AssertionError("Search cache miss"),
        ), patch(
            "apps.portal.admin_command_summary.VisitorAnalytics.window_identity_keys",
            side_effect=AssertionError("Audience cache miss"),
        ):
            self.assertEqual(self.client.get(self.url).data, data)

    def test_equal_elapsed_day_comparison_excludes_later_yesterday_events(self):
        self.admin()
        self.view("early", 1500)
        self.view("late", 1430)
        self.view("today", 10)
        with patch("apps.portal.admin_command_summary.timezone.now", return_value=self.now):
            data = self.client.get(self.url).data
        self.assertEqual(data["periods"]["yesterday"], {"views": 2, "visitors": 2})
        self.assertEqual(data["yesterday_same_time"], {"views": 1, "visitors": 1})

    def test_saved_manual_indexing_counts_are_in_summary(self):
        self.admin()
        origin = "https://www.example.com"
        prop = "sc-domain:example.com"
        SeoMeasurement.objects.create(origin=origin, service="index-coverage", latest={
            "available": True, "source": "manual-gsc", "scope": "all-known-pages",
            "property": prop, "report_date": "2026-12-23", "indexed": 300,
            "not_indexed": 50, "retrieved_at": self.now.isoformat(),
        })
        config = {"SEO_METRICS_SITE_URL": origin, "GOOGLE_SEARCH_CONSOLE_PROPERTY": prop}
        with patch("apps.portal.seo_metrics.setting", side_effect=lambda name: config.get(name, "")):
            response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["google_coverage"]["indexed"], 300)
        self.assertEqual(response.data["google_coverage"]["not_indexed"], 50)
        self.assertIsNone(response.data["google_search"])

    def test_inventory_records_match_command_counts_and_permissions(self):
        from apps.portal.admin_command_inventory import inventory_counts

        url = reverse("admin-command-inventory")
        self.assertIn(self.client.get(url, {"metric": "drafts"}).status_code, (401, 403))
        self.client.force_authenticate(user=ExternalAuthUser("reader", {"roles": ["user"]}))
        self.assertEqual(self.client.get(url, {"metric": "drafts"}).status_code, 403)
        self.admin()
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        live = Post.objects.create(category=category, owner_auth_id="admin", title_en="Live", slug="live",
                                   status=Post.Status.PUBLISHED, is_active=True, published_at=self.now)
        Post.objects.create(category=category, owner_auth_id="admin", title_en="Inactive", slug="inactive",
                            status=Post.Status.PUBLISHED, is_active=False, published_at=self.now)
        for status in (Post.Status.DRAFT, Post.Status.CHANGES_REQUESTED, Post.Status.PENDING_REVIEW):
            Post.objects.create(category=category, owner_auth_id="admin", title_en=str(status), slug=str(status), status=status)
        discarded = StaffSubmission.objects.create(author_auth_id="staff", title="Discarded", slug="discarded",
                                                    category_slug="jobs", status="draft")
        StaffSubmissionEvent.objects.create(submission=discarded, actor_auth_id="staff", action="discard", revision=1)
        for status, target in (("draft", None), ("changes_requested", None), ("pending_review", None),
                               ("draft", live.pk), ("pending_review", live.pk), ("approved", live.pk)):
            StaffSubmission.objects.create(author_auth_id="staff", title="Proposal", slug="proposal",
                                           category_slug="jobs", status=status, target_post_id=target)
        counts = inventory_counts()
        self.assertEqual({key: counts[key] for key in ("drafts", "pending", "edited", "published")},
                         {"drafts": 4, "pending": 3, "edited": 1, "published": 1})
        for metric in ("drafts", "pending", "edited", "published"):
            response = self.client.get(url, {"metric": metric, "limit": 1})
            self.assertEqual(response.status_code, 200)
            self.assertIn("no-store", response["Cache-Control"])
            self.assertEqual(response.data["total"], counts[metric])
            rows = list(response.data["results"])
            while response.data["next_offset"] is not None:
                response = self.client.get(url, {"metric": metric, "limit": 1,
                                                 "offset": response.data["next_offset"]})
                self.assertEqual(response.status_code, 200)
                rows.extend(response.data["results"])
            self.assertEqual(len({(row["row_source"], row["row_id"]) for row in rows}), counts[metric])
            self.assertNotIn("Discarded", [row["row_title"] for row in rows])
            self.assertNotIn("document", rows[0])
            if metric == "edited":
                self.assertEqual(rows[0]["row_id"], live.pk)
        self.assertEqual(self.client.get(url, {"metric": "invalid"}).status_code, 400)
        self.assertEqual(self.client.get(url, {"metric": "drafts", "limit": 101}).status_code, 400)
        self.assertEqual(self.client.get(url, {"metric": "drafts", "unexpected": "1"}).status_code, 400)
