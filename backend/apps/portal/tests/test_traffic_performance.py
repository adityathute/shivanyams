from django.db import connection
from django.test import TestCase

from apps.portal.models import ExcludedTrafficEvent, PostView, WebsiteView
from apps.portal.traffic_statistics import traffic_totals
from apps.portal.visitor_analytics import VisitorAnalytics


class TrafficPerformanceTests(TestCase):
    def test_analytics_indexes_exist(self):
        with connection.cursor() as cursor:
            for model, name in (
                (PostView, "portal_post_time_idx"),
                (WebsiteView, "portal_website_time_idx"),
                (ExcludedTrafficEvent, "portal_traffic_detail_idx"),
            ):
                constraints = connection.introspection.get_constraints(cursor, model._meta.db_table)
                self.assertTrue(constraints[name]["index"])

    def test_summary_query_budget(self):
        identities = VisitorAnalytics()
        # Two sources: public aggregate, excluded aggregate, admin keys, bot groups.
        # Django panel and custom panel: two queries each.
        with self.assertNumQueries(12):
            data = traffic_totals(identities)
        self.assertEqual(data["website"]["total_views"], 0)
        self.assertEqual(data["post"]["total_views"], 0)
