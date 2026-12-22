from datetime import timedelta

from django.db import connection
from django.test import TestCase
from django.utils import timezone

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
        # Django panel and staff: one aggregate each; custom admin: two queries.
        with self.assertNumQueries(12):
            data = traffic_totals(identities)
        self.assertEqual(data["website"]["total_views"], 0)
        self.assertEqual(data["post"]["total_views"], 0)

    def test_panel_and_staff_aggregates_preserve_distinct_accounts_and_scope(self):
        now = timezone.now()
        for source, kind in (("admin_panel", "admin"), ("custom_staff", "staff")):
            for key in ("user:one", "user:one", "user:two", ""):
                ExcludedTrafficEvent.objects.create(source=source, kind=kind, identity_key=key)
            old = ExcludedTrafficEvent.objects.create(source=source, kind=kind, identity_key="user:old")
            ExcludedTrafficEvent.objects.filter(pk=old.pk).update(viewed_at=now - timedelta(days=2))
        ExcludedTrafficEvent.objects.create(source="custom_staff", kind="admin", identity_key="user:wrong-kind")
        ExcludedTrafficEvent.objects.create(source="admin_panel", kind="staff", identity_key="user:wrong-kind")
        identities = VisitorAnalytics()
        with self.assertNumQueries(12):
            data = traffic_totals(identities)
        self.assertEqual(data["admin_panel"], {"total_views": 5, "unique_local_admin_accounts": 3})
        self.assertEqual(data["custom_staff"], {"total_views": 5, "unique_staff_accounts": 3})
        scoped = traffic_totals(lower=now - timedelta(days=1), upper=timezone.now())
        self.assertEqual(scoped["admin_panel"], {"total_views": 4, "unique_local_admin_accounts": 2})
        self.assertEqual(scoped["custom_staff"], {"total_views": 4, "unique_staff_accounts": 2})
        self.assertEqual(scoped["external_admin_unique_accounts"], 0)
        self.assertEqual(scoped["combined_public_unique_visitors"], 0)
