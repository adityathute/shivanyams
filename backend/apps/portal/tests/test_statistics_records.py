"""Regression coverage for the dashboard/records contract."""

import json
from datetime import timedelta
from unittest.mock import MagicMock, patch

from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import (
    Category,
    Comment,
    CommentReaction,
    CommentReport,
    ExcludedTrafficEvent,
    NewsletterSubscription,
    Post,
    PostQuestion,
    PostReaction,
    PostReport,
    PostShare,
    PostVersion,
    PostView,
    PostVisitor,
    SavedPost,
    WebsiteView,
    WebsiteVisitor,
)
from apps.portal.statistics import statistics_payload
from apps.portal.statistics_auth import auth_account_page
from apps.portal.statistics_scope import METRICS, SNAPSHOTS
from apps.portal.visitor_analytics import account_key, browser_key


class StatisticsRecordTests(TestCase):
    def setUp(self):
        self.end = timezone.now()
        self.client = APIClient()
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        self.url = reverse("admin-statistics-records")
        self.category = Category.objects.create(name_en="Jobs", slug="jobs")
        self.post = Post.objects.create(
            category=self.category, title_en="Fixture", slug="fixture",
            owner_auth_id="owner", status=Post.Status.DRAFT, meta_keywords=[" Jobs ", "jobs", "Exam"],
        )
        Post.objects.filter(pk=self.post.pk).update(created_at=self.end - timedelta(days=60))
        NewsletterSubscription.objects.create(email="test@example.invalid")
        PostQuestion.objects.create(post=self.post, question="Active question", author_name="Visitor")
        PostQuestion.objects.create(post=self.post, question="Deleted question", status=PostQuestion.Status.DELETED)
        PostQuestion.objects.all().update(created_at=self.end - timedelta(minutes=2))

    def website_event(self, raw, stamp, auth=""):
        key = browser_key(raw)
        visitor, _ = WebsiteVisitor.objects.get_or_create(visitor_id=account_key(auth) if auth else key)
        event = WebsiteView.objects.create(visitor=visitor, browser_key=key, auth_user_id=auth, path="/jobs")
        WebsiteView.objects.filter(pk=event.pk).update(viewed_at=stamp)

    def records(self, metric, **params):
        response = self.client.get(self.url, {
            "metric": metric, "period": "24h", "as_of": self.end.isoformat(), **params,
        })
        self.assertEqual(response.status_code, 200, response.data)
        return response.data

    def test_card_drilldowns_match_displayed_dashboard(self):
        from datetime import datetime
        from zoneinfo import ZoneInfo
        self.end = datetime(2026, 12, 20, 12, tzinfo=ZoneInfo("Asia/Kolkata"))
        for raw, hours in (("repeat", 48), ("repeat", 1), ("new", 2), ("yesterday", 18)):
            self.website_event(raw, self.end - timedelta(hours=hours))
        self.website_event("future", self.end)
        for source, kind, hours in (("website", "admin", 18), ("website", "search_bot", 18),
                                    ("post", "other_bot", 18), ("custom_staff", "staff", 1)):
            event = ExcludedTrafficEvent.objects.create(source=source, kind=kind)
            ExcludedTrafficEvent.objects.filter(pk=event.pk).update(viewed_at=self.end - timedelta(hours=hours))
        url = reverse("admin-statistics-card-details")
        for period in ("today", "yesterday", "24h", "all"):
            payload = statistics_payload(period, now=self.end, include_v2=True)
            dashboard = payload["dashboard_v2"]
            anomaly = dashboard["advanced"]["anomalies"]
            excluded = dashboard["non_public"]["excluded_by_source_and_kind"]
            expected = {"today": dashboard["today_views"], "yesterday": dashboard["yesterday_views"],
                        "new": dashboard["visitors"]["new_visitors"], "returning": dashboard["visitors"]["returning_visitors"],
                        "growth": dashboard["growth"]["percentage"], "median": anomaly["baseline_daily_median"],
                        "yesterday_bots": anomaly["yesterday_bot_events"], "yesterday_admin": anomaly["yesterday_admin_events"],
                        "yesterday_unknown": anomaly["yesterday_unknown_events"],
                        "excluded_all": sum(row["views"] for row in excluded)}
            for kind in ("admin", "staff", "search_bot", "ai_bot", "other_bot", "unknown"):
                expected["excluded_" + kind] = sum(row["views"] for row in excluded if row["kind"] == kind)
            expected["peak_hour"] = dashboard["hours"][0]["views"] if dashboard["hours"] else 0
            expected["peak_day"] = dashboard["weekdays"][0]["views"] if dashboard["weekdays"] else 0
            for card, value in expected.items():
                with self.subTest(period=period, card=card):
                    response = self.client.get(url, {"card": card, "period": period, "as_of": payload["end"].isoformat(), "limit": 1})
                    self.assertEqual(response.status_code, 200, response.data)
                    self.assertEqual(response.data["value"], value)
                    self.assertEqual(response["Cache-Control"], "private, no-store")
                    if card not in ("growth", "median"):
                        self.assertEqual(response.data["total"], value)
                    self.assertEqual(len(response.data["results"]), min(1, response.data["total"]))
        self.assertEqual(self.client.get(url, {"card": "invalid"}).status_code, 400)
        self.client.force_authenticate(user=ExternalAuthUser("visitor", {"roles": []}))
        self.assertEqual(self.client.get(url, {"card": "today"}).status_code, 403)

    def test_all_eighteen_metrics_match_same_window(self):
        lower = self.end - timedelta(days=1)
        self.website_event("browser", lower - timedelta(seconds=1))
        self.website_event("browser", lower)
        self.website_event("browser", self.end - timedelta(minutes=1), auth="account")
        self.website_event("other", self.end - timedelta(minutes=1))
        self.website_event("outside", self.end)
        visitor = PostVisitor.objects.create(post=self.post, visitor_id="browser")
        event = PostView.objects.create(post=self.post, visitor=visitor, auth_user_id="account")
        PostView.objects.filter(pk=event.pk).update(viewed_at=lower)
        excluded = ExcludedTrafficEvent.objects.create(source="website", kind="admin")
        ExcludedTrafficEvent.objects.filter(pk=excluded.pk).update(viewed_at=lower)
        payload = statistics_payload("24h", now=self.end, include_v2=True)
        for metric in METRICS:
            with self.subTest(metric=metric):
                detail = self.records(metric)
                card = payload["metrics"][metric]
                self.assertEqual(detail["total"], card["value"])
                self.assertEqual(detail["snapshot"], metric in SNAPSHOTS)
                self.assertEqual(len(detail["results"]), detail["total"])
        self.assertEqual(payload["metrics"]["website_views"]["value"], 3)
        self.assertEqual(payload["metrics"]["website_visitors"]["value"], 2)
        self.assertEqual(payload["metrics"]["users"]["value"], 1)
        self.assertEqual(payload["metrics"]["tags"]["value"], 2)
        self.assertEqual(payload["metrics"]["questions"]["value"], 1)
        self.assertEqual(payload["metrics"]["subscribers"]["value"], 1)
        self.assertEqual(payload["traffic"]["website"]["views_by_kind"]["admin"], 1)

    def test_final_audit_checks_all_periods_and_omits_record_data(self):
        from apps.portal.statistics_audit import audit_statistics
        from apps.portal.statistics_scope import PERIODS

        for index in range(28):
            self.website_event("audit-browser", self.end - timedelta(minutes=index + 1))
        report = audit_statistics(tuple(PERIODS), now=self.end)
        self.assertTrue(report["read_only"])
        self.assertEqual(report["record_checks"], len(PERIODS) * (len(METRICS) + 2))
        self.assertEqual(report["review_count"], 0)
        self.assertEqual([row["period"] for row in report["periods"]], list(PERIODS))
        for period in report["periods"]:
            self.assertEqual({row["metric"] for row in period["record_checks"]}, set(METRICS) | {"anonymous_visitors", "active_visitors"})
            self.assertEqual(period["record_review"], [])
        serialized = json.dumps(report)
        self.assertNotIn("audit-browser", serialized)
        self.assertNotIn("test@example.invalid", serialized)

    def test_filtered_main_visitor_cards_match_dashboard(self):
        self.website_event("old-anon", self.end - timedelta(hours=1))
        self.website_event("recent-anon", self.end - timedelta(minutes=2))
        self.website_event("account", self.end - timedelta(minutes=3), auth="registered")
        self.website_event("account", self.end - timedelta(minutes=1), auth="registered")
        dashboard = statistics_payload("24h", now=self.end, include_v2=True)["dashboard_v2"]
        anonymous = self.records("website_visitors", visitor_scope="anonymous")
        active = self.records("website_visitors", visitor_scope="active")
        self.assertEqual(anonymous["total"], dashboard["visitors"]["anonymous_visitors"])
        self.assertEqual(active["total"], dashboard["active_last_5_minutes"])
        self.assertEqual(active["total"], 2)
        active_history = self.records("website_views", visitor_scope="active", visitor_id=account_key("registered"))
        self.assertEqual(active_history["total"], 2)
        self.assertTrue(all(not row["auth_user_id"] for row in anonymous["results"]))
        self.assertEqual(self.client.get(self.url, {"metric": "tags", "visitor_scope": "active"}).status_code, 400)

    def test_nested_traffic_history_uses_same_period(self):
        self.website_event("visitor", self.end - timedelta(days=2))
        self.website_event("visitor", self.end - timedelta(minutes=2))
        self.website_event("other", self.end - timedelta(minutes=1))
        result = self.records("website_views", visitor_id=browser_key("visitor"), path="/jobs")
        self.assertEqual(result["total"], 1)
        self.assertEqual(result["results"][0]["visitor_id"], browser_key("visitor"))
        self.assertEqual(result["filters"]["path"], "/jobs")

    def test_nonempty_engagement_and_status_records(self):
        comment = Comment.objects.create(post=self.post, user_auth_id="one", content="Question")
        Comment.objects.create(post=self.post, user_auth_id="two", parent=comment, content="Reply")
        PostReaction.objects.create(post=self.post, user_auth_id="one", reaction="like")
        CommentReaction.objects.create(comment=comment, user_auth_id="two", reaction="like")
        PostReaction.objects.create(post=self.post, user_auth_id="two", reaction="dislike")
        PostReport.objects.create(post=self.post, reporter_auth_id="one", reason="other")
        CommentReport.objects.create(comment=comment, reporter_auth_id="two", reason="other")
        PostShare.objects.create(post=self.post, channel="copy")
        SavedPost.objects.create(post=self.post, user_auth_id="one")
        for model in (Comment, PostReaction, CommentReaction, PostReport, CommentReport, PostShare, SavedPost):
            model.objects.all().update(created_at=self.end - timedelta(minutes=1))
        published = Post.objects.create(
            category=self.category, title_en="Edited fixture", slug="edited-fixture",
            owner_auth_id="owner", status=Post.Status.PUBLISHED,
        )
        PostVersion.objects.create(post=published, version_number=1, is_published=True, created_by_auth_id="owner")
        PostVersion.objects.create(post=published, version_number=2, created_by_auth_id="owner")
        Post.objects.create(category=self.category, title_en="Review", slug="review-fixture",
                            owner_auth_id="owner", status=Post.Status.PENDING_REVIEW)
        payload = statistics_payload("24h", now=self.end)
        expected = {"likes": 2, "dislikes": 1, "comments": 1, "replies": 1,
                    "reports": 2, "shares": 1, "saved": 1, "edited": 1, "drafts": 1, "review": 1}
        for metric, count in expected.items():
            with self.subTest(metric=metric):
                result = self.records(metric, limit=1)
                self.assertEqual(payload["metrics"][metric]["value"], count)
                self.assertEqual(result["total"], count)
                self.assertEqual(len(result["results"]), 1)
                if count > 1:
                    next_result = self.records(metric, limit=1, offset=result["next_offset"])
                    self.assertEqual(len(next_result["results"]), 1)
                    self.assertNotEqual(result["results"][0]["source"], next_result["results"][0]["source"])

    def test_search_filter_sort_and_nested_scope(self):
        other = Post.objects.create(category=self.category, owner_auth_id="owner",
                                    title_en="Different", slug="different", meta_keywords=["JOBs"])
        first = PostShare.objects.create(post=self.post, channel="copy")
        second = PostShare.objects.create(post=self.post, channel="whatsapp")
        third = PostShare.objects.create(post=other, channel="copy")
        for event, minutes in ((first, 3), (second, 2), (third, 1)):
            PostShare.objects.filter(pk=event.pk).update(created_at=self.end - timedelta(minutes=minutes))
        result = self.records("shares", q="Fixture", channel="copy", sort="oldest")
        self.assertEqual(result["scope_total"], 3)
        self.assertEqual(result["total"], 1)
        self.assertEqual(result["results"][0]["id"], first.pk)
        scoped = self.records("shares", post_id=self.post.pk, sort="oldest")
        self.assertEqual(scoped["total"], 2)
        self.assertEqual([row["id"] for row in scoped["results"]], [first.pk, second.pk])
        tags = self.records("tags", q="jobs", sort="name_asc")
        self.assertEqual(tags["total"], 1)
        self.assertEqual(tags["scope_total"], 2)
        self.assertEqual(tags["results"][0]["count"], 2)
        nested = self.records("tags", tag="jObS", sort="newest", limit=1)
        self.assertEqual(nested["total"], 2)
        self.assertEqual(nested["next_offset"], 1)
        self.assertEqual(len(self.records("tags", tag="jobs", offset=1, limit=1)["results"]), 1)

    def test_visitor_filters_and_order_apply_before_pagination(self):
        for minute in (5, 3):
            self.website_event("many", self.end - timedelta(minutes=minute))
        self.website_event("one", self.end - timedelta(minutes=1))
        result = self.records("website_visitors", sort="views_desc", limit=1)
        self.assertEqual(result["total"], 2)
        self.assertEqual(result["results"][0]["total_views"], 2)
        result = self.records("website_views", q="/jobs", sort="oldest", limit=1)
        self.assertEqual(result["total"], 3)
        self.assertEqual(result["scope_total"], 3)
        result = self.records("website_visitors", q="no-such-visitor")
        self.assertEqual(result["total"], 0)
        self.assertEqual(result["scope_total"], 2)

    def test_nested_comment_and_mixed_sources(self):
        parent = Comment.objects.create(post=self.post, user_auth_id="a", content="Parent")
        child = Comment.objects.create(post=self.post, user_auth_id="b", content="Reply", parent=parent)
        reaction = CommentReaction.objects.create(comment=parent, user_auth_id="b", reaction="like")
        PostReaction.objects.create(post=self.post, user_auth_id="a", reaction="like")
        for model in (Comment, CommentReaction, PostReaction):
            model.objects.all().update(created_at=self.end - timedelta(minutes=1))
        result = self.records("replies", comment_id=parent.pk)
        self.assertEqual(result["results"][0]["id"], child.pk)
        result = self.records("likes", comment_id=parent.pk, target="comment")
        self.assertEqual(result["total"], 1)
        self.assertEqual(result["results"][0]["id"], reaction.pk)
        result = self.records("likes", target="post")
        self.assertEqual(result["scope_total"], 2)
        self.assertEqual(result["total"], 1)

    def test_every_primary_metric_supports_full_scope_search(self):
        self.website_event("browser", self.end - timedelta(minutes=1))
        payload = statistics_payload("24h", now=self.end)
        for metric in METRICS:
            with self.subTest(metric=metric):
                result = self.records(metric, q="no-match-xyz-999")
                self.assertEqual(result["scope_total"], payload["metrics"][metric]["value"])
                self.assertEqual(result["total"], 0)
                self.assertEqual(result["results"], [])

    def test_filter_validation(self):
        for params in ({"sort": "invalid"}, {"device": "desktop"}, {"post_id": -1},
                       {"q": "x" * 201}, {"comment_id": 1}, {"tag": ""}):
            self.assertEqual(self.client.get(self.url, {"metric": "tags", **params}).status_code, 400)

    def test_pagination_beyond_legacy_limit(self):
        visitor = WebsiteVisitor.objects.create(visitor_id=browser_key("many"))
        WebsiteView.objects.bulk_create([
            WebsiteView(visitor=visitor, browser_key=visitor.visitor_id, path="/jobs")
            for _ in range(503)
        ])
        WebsiteView.objects.filter(visitor=visitor).update(viewed_at=self.end - timedelta(minutes=1))
        first = self.records("website_views", limit=500)
        second = self.records("website_views", offset=first["next_offset"], limit=500)
        self.assertEqual(first["total"], 503)
        self.assertEqual(len(second["results"]), 3)
        self.assertIsNone(second["next_offset"])
        self.assertFalse({row["id"] for row in first["results"]} & {row["id"] for row in second["results"]})

    def test_validation_and_permissions(self):
        for params in ({"metric": "bad"}, {"period": "bad"}, {"limit": 501},
                       {"offset": -1}, {"offset": 2147483648}, {"as_of": "2026-01-01"}, {"as_of": "bad"},
                       {"metric": "tags", "visitor_id": "x"}):
            with self.subTest(params=params):
                response = self.client.get(self.url, {"metric": "tags", **params})
                self.assertEqual(response.status_code, 400)
        self.client.force_authenticate(user=ExternalAuthUser("visitor", {"roles": ["customer"]}))
        self.assertEqual(self.client.get(self.url, {"metric": "tags"}).status_code, 403)


class StatisticsAuthTests(TestCase):
    @override_settings(AUTH_ME_URL="https://auth.example.invalid/api/v1/auth/me/")
    @patch("apps.portal.statistics_auth.urlopen")
    def test_authoritative_count_and_forwarding(self, opened):
        result = MagicMock()
        result.__enter__.return_value.read.return_value = json.dumps({
            "count": 120, "next": "https://untrusted.example.invalid/", "results": [{"id": "one"}],
        }).encode()
        opened.return_value = result
        page = auth_account_page("verified-token", 2)
        self.assertTrue(page["available"])
        self.assertEqual(page["total"], 120)
        request = opened.call_args.args[0]
        self.assertEqual(request.full_url, "https://auth.example.invalid/api/v1/users/?page=2")
        self.assertEqual(request.get_header("Authorization"), "Bearer verified-token")
        self.assertIsNone(auth_account_page(None)["total"])


    @override_settings(AUTH_ME_URL="https://auth.example.invalid/api/v1/auth/me/")
    @patch("apps.portal.statistics_auth.urlopen")
    def test_registration_statistics_contract(self, opened):
        from apps.portal.statistics_auth import auth_statistics

        end = timezone.now()
        start = end - timedelta(days=7)
        result = MagicMock()
        result.__enter__.return_value.read.return_value = json.dumps({
            "schema_version": 1, "total_registered_users": 10, "new_registrations": 2,
        }).encode()
        opened.return_value = result
        payload = auth_statistics("verified-token", start, end)
        self.assertEqual(payload["new_registrations"], 2)
        self.assertIn("/api/v1/users/statistics/?", opened.call_args.args[0].full_url)
        self.assertIn("start=", opened.call_args.args[0].full_url)


    @override_settings(AUTH_ME_URL="https://auth.example.invalid/api/v1/auth/me/")
    @patch("apps.portal.statistics_auth.urlopen")
    def test_filtered_registration_records_contract(self, opened):
        from apps.portal.statistics_auth import filtered_auth_account_page

        end = timezone.now()
        start = end - timedelta(days=7)
        result = MagicMock()
        result.__enter__.return_value.read.return_value = json.dumps({
            "schema_version": 1, "scope": "registrations", "count": 1, "scope_total": 3,
            "page": 1, "limit": 25, "has_next": False, "results": [{"id": "one"}],
        }).encode()
        opened.return_value = result
        payload = filtered_auth_account_page("verified-token", 1, 25,
            {"scope": "registrations", "q": "one", "sort": "oldest"}, start, end)
        self.assertEqual((payload["total"], payload["scope_total"]), (1, 3))
        self.assertIn("/api/v1/users/statistics/records/?", opened.call_args.args[0].full_url)
        self.assertIn("scope=registrations", opened.call_args.args[0].full_url)


    @override_settings(AUTH_ME_URL="https://auth.example.invalid/api/v1/auth/me/")
    @patch("apps.portal.statistics_auth.urlopen")
    def test_legacy_registration_count_requires_complete_directory(self, opened):
        from urllib.error import HTTPError

        from apps.portal.statistics_auth import auth_statistics

        end = timezone.now()
        start = end - timedelta(days=7)
        missing = HTTPError("https://auth.example.invalid/", 404, "Missing", {}, None)
        result = MagicMock()
        result.__enter__.return_value.read.return_value = json.dumps({
            "count": 2, "next": None, "results": [
                {"id": "one", "date_joined": start.isoformat()},
                {"id": "two", "date_joined": end.isoformat()},
            ],
        }).encode()
        opened.side_effect = [missing, result]
        self.assertEqual(auth_statistics("verified-token", start, end)["new_registrations"], 1)
        result.__enter__.return_value.read.return_value = json.dumps({
            "count": 3, "next": "next", "results": [{"id": "one", "date_joined": start.isoformat()}],
        }).encode()
        opened.side_effect = [missing, result]
        self.assertIsNone(auth_statistics("verified-token", start, end)["new_registrations"])
