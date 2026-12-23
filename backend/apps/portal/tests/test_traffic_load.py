"""Synthetic analytics workload; executed only by the isolated Django test runner."""

from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Barrier
from time import perf_counter

from django.db import close_old_connections, connection
from django.test import TestCase, TransactionTestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.portal.models import (
    Category,
    ExcludedTrafficEvent,
    Post,
    PostView,
    PostVisitor,
    WebsiteView,
    WebsiteVisitor,
)
from apps.portal.traffic_statistics import classified_traffic_details, traffic_totals
from apps.portal.visitor_analytics import VisitorAnalytics, account_key, browser_key


class LargeTrafficTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        cls.post = Post.objects.create(
            category=category, title_en="Synthetic job", slug="synthetic-load",
            status=Post.Status.PUBLISHED, published_at=timezone.now(), is_active=True,
        )
        raw_ids = [f"load-browser-{i}" for i in range(10000)]
        web = WebsiteVisitor.objects.bulk_create([
            WebsiteVisitor(visitor_id=browser_key(raw)) for raw in raw_ids
        ], batch_size=1000)
        post = PostVisitor.objects.bulk_create([
            PostVisitor(post=cls.post, visitor_id=raw) for raw in raw_ids
        ], batch_size=1000)
        for start in range(0, len(raw_ids), 500):
            stop = start + 500
            WebsiteView.objects.bulk_create([
                WebsiteView(
                    visitor=web[i], browser_key=web[i].visitor_id, path="/jobs",
                    auth_user_id=f"member-{i}" if i < 2000 and visit >= 5 else "",
                )
                for i in range(start, stop) for visit in range(10)
            ], batch_size=1000)
            PostView.objects.bulk_create([
                PostView(
                    post=cls.post, visitor=post[i],
                    auth_user_id=f"member-{i}" if i < 2000 and visit >= 5 else "",
                )
                for i in range(start, stop) for visit in range(10)
            ], batch_size=1000)
        ExcludedTrafficEvent.objects.bulk_create([
            ExcludedTrafficEvent(
                source="website" if i < 5000 else "post",
                kind="admin" if i % 5 == 0 else "search_bot",
                identity_key=account_key(f"admin-{i % 25}") if i % 5 == 0 else "",
                agent="" if i % 5 == 0 else "googlebot",
            )
            for i in range(10000)
        ], batch_size=1000)

    def test_large_volume_accuracy_and_query_budget(self):
        start = perf_counter()
        with self.assertNumQueries(14):
            identities = VisitorAnalytics()
            data = traffic_totals(identities)
        print(f"Analytics benchmark: 210000 events, all-time summary {perf_counter() - start:.3f}s")
        for source in ("website", "post"):
            row = data[source]
            self.assertEqual(row["total_views"], 105000)
            self.assertEqual(row["public_views"], 100000)
            self.assertEqual(row["public_unique_visitors"], 10000)
            self.assertEqual(row["registered_unique_visitors"], 2000)
            self.assertEqual(row["anonymous_unique_visitors"], 8000)
            self.assertEqual(row["admin_unique_visitors"], 5)
            self.assertEqual(row["total_measurable_identities"], 10005)
            self.assertEqual(row["unidentified_non_public_views"], 4000)
            self.assertEqual(sum(row["views_by_kind"].values()), 105000)
        self.assertEqual(data["combined_public_unique_visitors"], 10000)
        self.assertEqual(data["combined_measurable_identities"], 10005)
        self.assertEqual(identities.post_identity_counts(), {self.post.pk: 10000})

    def test_period_and_paginated_history(self):
        now = timezone.now()
        start = perf_counter()
        timings = []

        def profile(execute, sql, params, many, context):
            began = perf_counter()
            try:
                return execute(sql, params, many, context)
            finally:
                timings.append((perf_counter() - began, sql, params))

        with connection.execute_wrapper(profile):
            data = traffic_totals(lower=now - timedelta(days=1), upper=now)
        elapsed = perf_counter() - start
        print(f"Analytics benchmark: 24h summary {elapsed:.3f}s")
        print(f"Analytics benchmark: {len(timings)} SQL executions, {sum(row[0] for row in timings):.3f}s inside execute")
        for number, (seconds, sql, params) in enumerate(timings, 1):
            print(f"Analytics query {number:02d}: {seconds:.3f}s | {' '.join(sql.split())}")
        if connection.vendor == "postgresql":
            # Explain only slow SELECT statements, after the timed run.
            # No ANALYZE here: avoid running a known slow query a second time.
            with connection.cursor() as cursor:
                for number, (seconds, sql, params) in enumerate(timings, 1):
                    if seconds >= 0.5 and sql.lstrip().upper().startswith("SELECT"):
                        cursor.execute("EXPLAIN (FORMAT TEXT) " + sql, params)
                        print(f"Analytics query {number:02d} estimated plan:")
                        for row in cursor.fetchall():
                            print(row[0])
        self.assertEqual(data["website"]["total_views"], 105000)
        self.assertEqual(data["post"]["public_unique_visitors"], 10000)
        start = perf_counter()
        first = classified_traffic_details("website", "search_bot", limit=100)
        second = classified_traffic_details("website", "search_bot", offset=100, limit=100)
        print(f"Analytics benchmark: two classified detail pages {perf_counter() - start:.3f}s")
        self.assertEqual(first["total"], 4000)
        self.assertEqual(len(first["events"]), 100)
        self.assertEqual(len(second["events"]), 100)
        self.assertFalse({row["id"] for row in first["events"]} & {row["id"] for row in second["events"]})
        self.assertEqual(WebsiteView.objects.count(), 100000)
        self.assertEqual(PostView.objects.count(), 100000)
        self.assertEqual(ExcludedTrafficEvent.objects.count(), 10000)


class ConcurrentTrafficTests(TransactionTestCase):
    def test_concurrent_same_browser_post_views(self):
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        post = Post.objects.create(
            category=category, title_en="Concurrent job", slug="concurrent-load",
            status=Post.Status.PUBLISHED, published_at=timezone.now(), is_active=True,
        )
        url = reverse("track-post-view", kwargs={"post_id": post.pk})
        workers = 4
        barrier = Barrier(workers, timeout=15)

        def track(_):
            close_old_connections()
            try:
                barrier.wait()
                response = APIClient().post(
                    url, {"visitor_id": "concurrent-browser"},
                    format="json", HTTP_USER_AGENT="Mozilla/5.0",
                )
                return response.status_code
            finally:
                connection.close()

        with ThreadPoolExecutor(max_workers=workers) as executor:
            self.assertEqual(list(executor.map(track, range(workers))), [201] * workers)
        post.refresh_from_db()
        self.assertEqual(post.views_count, workers)
        self.assertEqual(post.unique_visitors_count, 1)
        self.assertEqual(PostVisitor.objects.filter(post=post).count(), 1)
        self.assertEqual(PostVisitor.objects.get(post=post).visit_count, workers)
        self.assertEqual(PostView.objects.filter(post=post).count(), workers)
