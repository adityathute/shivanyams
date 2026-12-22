from unittest.mock import patch

from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.portal.activity_tracking import browser_name
from apps.portal.advanced_statistics import geographic
from apps.portal.models import WebsiteView, WebsiteVisitor


class AnalyticsAudienceTests(TestCase):
    def test_browser_classification_precedence(self):
        cases = (
            ("Mozilla/5.0 Chrome/120 Edg/120", "Edge"),
            ("Mozilla/5.0 Android Chrome/120 EdgA/120", "Edge"),
            ("Mozilla/5.0 iPhone AppleWebKit/605 EdgiOS/120 Safari/605", "Edge"),
            ("Mozilla/5.0 iPhone AppleWebKit/605 FxiOS/120 Safari/605", "Firefox"),
            ("Mozilla/5.0 Android Chrome/120 SamsungBrowser/23", "Samsung Internet"),
            ("Mozilla/5.0 (Linux; Android 13; wv) Version/4.0 Chrome/120 Safari/537", "Android WebView"),
            ("Mozilla/5.0 Chrome/120 [FBAN/FB4A;FBAV/1]", "Facebook in-app"),
            ("Mozilla/5.0 Chrome/120 Instagram 300", "Instagram in-app"),
            ("Mozilla/5.0 iPhone AppleWebKit/605", "iOS WebView"),
            ("Mozilla/5.0 iPhone AppleWebKit/605 Version/17.0 Safari/605", "Safari"),
            ("Mozilla/5.0 Chrome/120 OPR/100", "Opera"),
            ("Mozilla/5.0 Chrome/120", "Chrome"),
            ("Mozilla/5.0", "Other"),
            ("", "Unknown"),
        )
        for agent, expected in cases:
            with self.subTest(agent=agent):
                self.assertEqual(browser_name(agent), expected)

    def test_new_event_stores_recognized_browser(self):
        response = APIClient().post(reverse("track-website-view"), {
            "visitor_id": "test-audience", "path": "/jobs",
        }, format="json", HTTP_USER_AGENT="Mozilla/5.0 iPhone AppleWebKit/605 FxiOS/120 Safari/605")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(WebsiteView.objects.get().browser, "Firefox")
        self.assertEqual(WebsiteVisitor.objects.get().browser, "Firefox")

    def test_geographic_names_and_unknown_counts(self):
        visitor = WebsiteVisitor.objects.create(visitor_id="geo-test")
        for address in ("8.8.8.8", "8.8.4.4", "192.0.2.1"):
            WebsiteView.objects.create(visitor=visitor, path="/", ip_address=address)
        records = {
            "8.8.8.8": {"country": {"iso_code": "IN", "names": {"en": "India"}},
                        "subdivisions": [{"iso_code": "MH", "names": {"en": "Maharashtra"}}]},
            "8.8.4.4": {"country": {"iso_code": "US", "names": {"en": "United States"}},
                        "subdivisions": [{"iso_code": "CA", "names": {"en": "California"}}]},
        }
        with patch("apps.portal.advanced_statistics.maxminddb.open_database") as open_database:
            open_database.return_value.__enter__.return_value.get.side_effect = records.get
            report = geographic(WebsiteView.objects.all())
        self.assertTrue(report["available"])
        self.assertEqual(report["located_views"], 2)
        self.assertEqual(report["unknown_views"], 1)
        self.assertEqual({row["country"]: row["views"] for row in report["countries"]},
                         {"India": 1, "United States": 1, "Unknown": 1})
        self.assertEqual({row["region"]: row["views"] for row in report["regions"]},
                         {"Maharashtra, India": 1, "California, United States": 1, "Unknown": 1})
