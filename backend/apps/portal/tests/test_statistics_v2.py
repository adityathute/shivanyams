from datetime import timedelta

from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import (
    Category,
    ExcludedTrafficEvent,
    NewsletterSubscription,
    NewsletterSubscriptionEvent,
    Post,
    WebsiteView,
    WebsiteVisitor,
)
from apps.portal.statistics import PERIODS, statistics_payload
from apps.portal.visitor_analytics import account_key, browser_key


class StatisticsV2Tests(TestCase):
    def setUp(self):
        self.now = timezone.now()
        self.url = reverse("admin-dashboard-stats")

    def view(self, browser, minutes, path="/jobs", auth="", referrer=""):
        key = browser_key(browser)
        visitor, _ = WebsiteVisitor.objects.get_or_create(
            visitor_id=account_key(auth) if auth else key,
        )
        event = WebsiteView.objects.create(
            visitor=visitor, browser_key=key, auth_user_id=auth,
            path=path, referrer_url=referrer,
        )
        WebsiteView.objects.filter(pk=event.pk).update(
            viewed_at=self.now - timedelta(minutes=minutes),
        )

    def dashboard(self, period="24h"):
        return statistics_payload(period, now=self.now, include_v2=True)["dashboard_v2"]

    def test_empty_all_periods(self):
        for period in PERIODS:
            with self.subTest(period=period):
                data = self.dashboard(period)
                self.assertEqual(data["schema_version"], 2)
                self.assertEqual(data["visitors"]["unique_visitors"], 0)
                self.assertEqual(data["visitor_behaviour"]["estimated_sessions"], 0)
                self.assertIsNone(data["growth"]["percentage"])
                self.assertIsNone(data["visitor_behaviour"]["views_per_visitor"])

    def test_api_permissions_and_versions(self):
        client = APIClient()
        params = {"type": "statistics", "version": "2", "period": "30"}
        self.assertIn(client.get(self.url, params).status_code, (401, 403))
        client.force_authenticate(user=ExternalAuthUser("visitor", {"roles": ["customer"]}))
        self.assertEqual(client.get(self.url, params).status_code, 403)
        client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        response = client.get(self.url, params)
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertIn("dashboard_v2", response.json())
        legacy = client.get(self.url, {"type": "statistics"})
        self.assertEqual(legacy.status_code, 200)
        self.assertNotIn("dashboard_v2", legacy.data)
        self.assertEqual(client.get(self.url, {**params, "version": "3"}).status_code, 400)
        self.assertEqual(client.get(self.url, {**params, "period": "bad"}).status_code, 400)

    def test_resolved_visitors_growth_and_exclusions(self):
        self.view("first", 1500)
        self.view("first", 10, auth="user1")
        self.view("second", 2, auth="user1")
        self.view("third", 1)
        excluded = ExcludedTrafficEvent.objects.create(
            source="website", kind="admin", identity_key=account_key("admin"),
        )
        ExcludedTrafficEvent.objects.filter(pk=excluded.pk).update(
            viewed_at=self.now - timedelta(minutes=1),
        )
        bot = ExcludedTrafficEvent.objects.create(
            source="website", kind="search_bot", agent="googlebot",
        )
        ExcludedTrafficEvent.objects.filter(pk=bot.pk).update(
            viewed_at=self.now - timedelta(minutes=1),
        )
        data = self.dashboard()
        self.assertEqual(data["visitors"]["unique_visitors"], 2)
        self.assertEqual(data["visitors"]["registered_visitors"], 1)
        self.assertEqual(data["visitors"]["anonymous_visitors"], 1)
        self.assertEqual(data["visitors"]["new_visitors"], 1)
        self.assertEqual(data["visitors"]["returning_visitors"], 1)
        self.assertEqual(data["growth"]["percentage"], 200)
        self.assertEqual(data["active_last_5_minutes"], 2)
        self.assertEqual(sum(row["views"] for row in data["daily"]), 3)
        self.assertEqual(sum(row["views"] for row in data["non_public"]["excluded_by_source_and_kind"]), 2)

    def test_estimated_sessions(self):
        self.view("browser", 90, "/")
        self.view("browser", 80, "/jobs")
        self.view("browser", 10, "/tools")
        data = self.dashboard()["visitor_behaviour"]
        self.assertEqual(data["estimated_sessions"], 2)
        self.assertEqual(data["estimated_single_view_session_rate"], 50)
        self.assertEqual(data["estimated_mean_observed_span_seconds"], 600)
        self.assertEqual(data["views_per_visitor"], 3)
        self.assertEqual(data["estimated_views_per_session"], 1.5)

    def test_content_newsletter_and_referrals(self):
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        Post.objects.create(
            category=category, owner_auth_id="owner", title_en="Fixture",
            slug="fixture", status=Post.Status.PUBLISHED,
            published_at=self.now - timedelta(minutes=1),
        )
        subscriber = NewsletterSubscription.objects.create(email="fixture@example.invalid")
        NewsletterSubscriptionEvent.objects.create(
            subscription=subscriber, event_type="subscribed",
            created_at=self.now - timedelta(minutes=1),
        )
        self.view("browser", 3, referrer="https://example.org/path?secret=value")
        self.view("browser", 2, referrer="https://shivanyams.com/jobs")
        self.view("browser", 1)
        data = self.dashboard()
        self.assertEqual(data["content_engagement"]["inventory"]["active_published_posts"], 1)
        self.assertEqual(data["content_engagement"]["newsletter"]["active_subscribers"], 1)
        self.assertEqual(data["reports"]["newsletter_events"]["subscriptions"], 1)
        refs = data["reports"]["referrals"]
        self.assertEqual(refs["website_views_by_referrer_type"], {
            "external": 1, "internal": 1, "no_referrer": 1,
        })
        self.assertEqual(refs["top_external_referrer_domains"], [
            {"domain": "example.org", "total": 1},
        ])


    def test_quality_report_matches_and_detects_mismatch(self):
        from apps.portal.statistics_quality import quality_report

        self.view("browser", 2)
        self.view("browser", 1, auth="member")
        payload = statistics_payload("24h", now=self.now, include_v2=True)
        quality = payload["dashboard_v2"]["quality_report"]
        self.assertGreater(len(quality["checks"]), 25)
        self.assertEqual(quality["review_checks"], 0)
        self.assertEqual(quality["matched_checks"], len(quality["checks"]))
        self.assertEqual(quality["coverage"]["public_website_views"], 2)
        payload["dashboard_v2"]["growth"]["current_views"] += 1
        changed = quality_report(payload)
        self.assertEqual(changed["review_checks"], 1)
        self.assertEqual([row["code"] for row in changed["checks"] if row["status"] == "review"], ["website_growth"])

    def test_quality_report_empty_has_no_false_mismatches(self):
        quality = self.dashboard()["quality_report"]
        self.assertEqual(quality["review_checks"], 0)
        self.assertEqual(quality["coverage"]["public_website_views"], 0)
