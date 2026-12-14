from datetime import timedelta
from uuid import uuid4

from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.portal.activity_tracking import operating_system
from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import (
    Category,
    ExcludedTrafficEvent,
    PortalActivity,
    Post,
    PostDate,
    WebsiteView,
    WebsiteVisitor,
)
from apps.portal.statistics import statistics_payload
from apps.portal.visitor_analytics import account_key, browser_key


class AdvancedStatisticsTests(TestCase):
    def setUp(self):
        self.now = timezone.now()
        self.client = APIClient()
        self.url = reverse("track-portal-activity")

    def activity(self, **values):
        data = {"id": str(uuid4()), "consent": "activity-v1", "visitor_id": "browser", "kind": "page", "path": "/guides/test", **values}
        return self.client.post(self.url, data, format="json", HTTP_USER_AGENT="Mozilla/5.0 Chrome/120")

    def test_consent_exclusion_validation_and_idempotency(self):
        self.assertFalse(self.activity(consent="old").data["tracked"])
        self.assertEqual(PortalActivity.objects.count(), 0)
        sample = str(uuid4())
        self.assertEqual(self.activity(id=sample, elapsed_seconds=10, active_seconds=8, scroll_percent=90).status_code, 200)
        self.assertEqual(self.activity(id=sample, elapsed_seconds=5, active_seconds=3, scroll_percent=40).status_code, 200)
        row = PortalActivity.objects.get(pk=sample)
        self.assertEqual((row.elapsed_seconds, row.active_seconds, row.scroll_percent), (10, 8, 90))
        self.assertEqual(self.activity(id=sample, path="/jobs/other").status_code, 400)
        self.assertEqual(self.activity(path="/admin/statistics").status_code, 400)
        self.assertEqual(self.activity(active_seconds=10, elapsed_seconds=2).status_code, 400)
        self.assertEqual(self.activity(video_percent=100).status_code, 400)
        self.assertEqual(self.activity(password="do-not-send").status_code, 400)
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        self.assertFalse(self.activity().data["tracked"])
        self.assertEqual(PortalActivity.objects.count(), 1)

    def test_tool_and_scheme_events_and_bot_exclusion(self):
        sample = str(uuid4())
        self.assertTrue(self.activity(id=sample, kind="tool", path="", tool_key="age").data["tracked"])
        self.assertTrue(self.activity(id=sample, kind="tool", path="", tool_key="age").data["tracked"])
        self.assertTrue(self.activity(kind="scheme_click", path="/schemes/example").data["tracked"])
        response = self.client.post(self.url, {"consent": "activity-v1"}, format="json", HTTP_USER_AGENT="Googlebot")
        self.assertFalse(response.data["tracked"])
        self.assertEqual(PortalActivity.objects.count(), 2)

    def view(self, raw, stamp, auth=""):
        key = browser_key(raw)
        visitor, _ = WebsiteVisitor.objects.get_or_create(visitor_id=account_key(auth) if auth else key)
        event = WebsiteView.objects.create(visitor=visitor, browser_key=key, path="/jobs", auth_user_id=auth, operating_system="Windows")
        WebsiteView.objects.filter(pk=event.pk).update(viewed_at=stamp)

    @override_settings(PORTAL_GEOIP_CITY_PATH="/missing-test-database.mmdb")
    def test_rolling_retention_geography_and_schedule(self):
        self.view("first", self.now - timedelta(days=15))
        self.view("first", self.now - timedelta(hours=1), auth="member")
        self.view("second", self.now - timedelta(days=3))
        self.view("outside", self.now - timedelta(days=31))
        ExcludedTrafficEvent.objects.create(source="website", kind="admin")
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        post = Post.objects.create(category=category, title_en="Deadline", slug="deadline", owner_auth_id="owner",
                                   status=Post.Status.PUBLISHED, is_active=True, published_at=self.now - timedelta(days=1))
        PostDate.objects.create(post=post, date_type="application_end", date_format="single",
                                label_en="Last date", date=timezone.localtime(self.now).date())
        data = statistics_payload("24h", now=self.now, include_v2=True)["dashboard_v2"]["advanced"]
        self.assertEqual((data["retention"]["dau"], data["retention"]["wau"], data["retention"]["mau"]), (1, 2, 2))
        self.assertFalse(data["geography"]["available"])
        self.assertEqual(data["geography"]["unknown_views"], 1)
        self.assertEqual(data["category_activity"]["schedule"]["jobs_deadline_today"], 1)
        self.assertEqual(data["operating_systems"], [{"operating_system": "Windows", "views": 1}])
        self.assertIsNone(data["activity"]["average_engagement_seconds"])

    def test_exact_day_cohorts_and_immature_denominator(self):
        today = timezone.localtime(self.now).replace(hour=0, minute=0, second=0, microsecond=0)
        self.view("cohort", today - timedelta(days=10))
        self.view("cohort", today - timedelta(days=9))
        self.view("cohort", today - timedelta(days=3))
        self.view("immature", today - timedelta(days=1))
        data = statistics_payload("24h", now=self.now, include_v2=True)["dashboard_v2"]["advanced"]["retention"]["cohorts"]
        self.assertEqual(data[0], {"day": 1, "eligible": 1, "returned": 1, "percentage": 100})
        self.assertEqual(data[1], {"day": 7, "eligible": 1, "returned": 1, "percentage": 100})
        self.assertIsNone(data[2]["percentage"])

    def test_measured_data_and_os(self):
        self.activity(elapsed_seconds=10, active_seconds=8, scroll_percent=95, ended=True)
        self.activity(path="/videos/example", elapsed_seconds=10, active_seconds=6, video_percent=40, ended=True)
        self.activity(kind="tool", path="", tool_key="age")
        PortalActivity.objects.all().update(started_at=self.now - timedelta(minutes=1))
        data = statistics_payload("24h", now=self.now, include_v2=True)["dashboard_v2"]["advanced"]["activity"]
        self.assertEqual(data["measured_page_visits"], 2)
        self.assertEqual(data["average_engagement_seconds"], 7)
        self.assertEqual(data["guide_scroll_90_count"], 1)
        self.assertEqual(data["average_native_video_watched_percent"], 40)
        self.assertEqual(data["tool_runs"], 1)
        self.assertEqual(data["guide_paths"], [{"path": "/guides/test", "samples": 1, "reached_90": 1}])
        self.assertEqual(data["video_paths"], [{"path": "/videos/example", "samples": 1, "average_watched": 40}])
        self.assertEqual(data["scheme_paths"], [])
        self.assertEqual(operating_system("Mozilla Android Linux"), "Android")
        self.assertEqual(operating_system("iPhone like Mac OS X"), "iOS")


    def test_guide_confirmations_and_embedded_samples(self):
        guide = str(uuid4())
        youtube = str(uuid4())
        self.assertTrue(self.activity(id=guide, kind="guide_complete", path="/guides/example").data["tracked"])
        self.assertTrue(self.activity(id=guide, kind="guide_complete", path="/guides/example").data["tracked"])
        self.assertEqual(self.activity(kind="guide_complete", path="/jobs/example").status_code, 400)
        self.assertTrue(self.activity(id=youtube, kind="youtube_sample", path="/videos/example", video_percent=25).data["tracked"])
        self.assertTrue(self.activity(id=youtube, kind="youtube_sample", path="/videos/example", video_percent=10).data["tracked"])
        self.assertEqual(self.activity(kind="youtube_sample", path="/videos/example").status_code, 400)
        PortalActivity.objects.all().update(started_at=self.now - timedelta(minutes=1))
        data = statistics_payload("24h", now=self.now, include_v2=True)["dashboard_v2"]["advanced"]["activity"]
        self.assertEqual(data["guide_completion_confirmations"], 1)
        self.assertEqual(data["youtube_samples"], 1)
        self.assertEqual(data["youtube_average_coverage"], 25)
        self.assertEqual(data["video_samples"], 0)


    def test_low_volume_alert_and_received_sample_coverage(self):
        today = timezone.localtime(self.now).replace(hour=0, minute=0, second=0, microsecond=0)
        for days in range(2, 9):
            self.view("browser", today - timedelta(days=days))
        self.activity()
        PortalActivity.objects.all().update(started_at=self.now - timedelta(seconds=5))
        data = statistics_payload("30", now=self.now, include_v2=True)["dashboard_v2"]["advanced"]
        self.assertEqual(data["activity"]["page_samples_received"], 1)
        self.assertEqual(data["activity"]["page_samples_without_duration"], 1)
        self.assertEqual(data["activity"]["measured_page_visits"], 0)
        self.assertEqual(data["anomalies"]["baseline_daily_median"], 1)
        self.assertIn("no_public_views", [row["code"] for row in data["anomalies"]["alerts"]])
        self.assertEqual(len(data["anomalies"]["daily_baseline"]), 8)
