from django.test import TestCase

from apps.portal.models import ExcludedTrafficEvent, WebsiteView, WebsiteVisitor
from apps.portal.traffic_statistics import traffic_totals
from apps.portal.visitor_analytics import account_key, browser_key


class TrafficTotalsTests(TestCase):
    def test_all_and_public_totals_are_separate(self):
        visitor = WebsiteVisitor.objects.create(visitor_id=browser_key("browser"))
        WebsiteView.objects.create(visitor=visitor, browser_key=visitor.visitor_id, path="/jobs")
        for _ in range(2):
            ExcludedTrafficEvent.objects.create(
                kind="admin", source="website", identity_key=account_key("admin"),
            )
        ExcludedTrafficEvent.objects.create(kind="search_bot", source="website", agent="googlebot")
        ExcludedTrafficEvent.objects.create(
            kind="admin", source="post", identity_key=account_key("admin"),
        )
        data = traffic_totals()
        web = data["website"]
        self.assertEqual(web["total_views"], 4)
        self.assertEqual(web["public_views"], 1)
        self.assertEqual(web["public_unique_visitors"], 1)
        self.assertEqual(web["admin_unique_visitors"], 1)
        self.assertEqual(web["unidentified_non_public_views"], 1)
        self.assertEqual(web["total_measurable_identities"], 2)
        self.assertEqual(sum(web["views_by_kind"].values()), 4)
        self.assertEqual(data["post"]["total_views"], 1)
        self.assertEqual(data["combined_measurable_identities"], 2)

    def test_historical_bot_events_are_not_invented_identities(self):
        ExcludedTrafficEvent.objects.create(kind="ai_bot", source="website")
        web = traffic_totals()["website"]
        self.assertEqual(web["total_views"], 1)
        self.assertEqual(web["total_measurable_identities"], 0)
        self.assertEqual(web["unidentified_non_public_views"], 1)
