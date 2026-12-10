"""Read-only comparison of stored counters, browser rows and event history."""

from django.db.models import Count, F, Sum

from .models import ExcludedTrafficEvent, Post, PostView, PostVisitor
from .visitor_analytics import VisitorAnalytics


def counter_audit():
    event_counts = dict(PostView.objects.order_by().values_list("post_id").annotate(
        total=Count("pk"),
    ))
    visitor_counts = {
        row["post_id"]: row for row in PostVisitor.objects.order_by().values("post_id").annotate(
            browsers=Count("pk"), visits=Sum("visit_count"),
        )
    }
    resolved_counts = VisitorAnalytics().post_identity_counts()
    excluded_counts = dict(ExcludedTrafficEvent.objects.filter(source="post", post__isnull=False)
                           .order_by().values_list("post_id").annotate(total=Count("pk")))
    # A mismatched foreign-key pair is an integrity issue, not a duplicate identity.
    mismatched_events = PostView.objects.exclude(post_id=F("visitor__post_id")).count()
    visitor_mismatches = PostVisitor.objects.annotate(
        actual_events=Count("view_events"),
    ).exclude(visit_count=F("actual_events")).count()
    rows = []
    totals = {
        "posts": 0, "stored_views": 0, "event_views": 0,
        "stored_browser_visitors": 0, "browser_rows": 0,
        "browser_visit_sum": 0, "excluded_post_events": 0,
        "posts_with_counter_discrepancy": 0, "posts_with_identity_difference": 0,
    }
    for post in Post.objects.order_by("pk").values("id", "slug", "views_count", "unique_visitors_count").iterator(chunk_size=1000):
        pk = post["id"]
        event_views = event_counts.get(pk, 0)
        browser = visitor_counts.get(pk, {})
        browsers = browser.get("browsers", 0)
        visits = browser.get("visits", 0)
        resolved = resolved_counts.get(pk, 0)
        excluded = excluded_counts.get(pk, 0)
        differences = {
            "stored_views_minus_events": post["views_count"] - event_views,
            "stored_unique_minus_browser_rows": post["unique_visitors_count"] - browsers,
            "browser_visits_minus_events": visits - event_views,
        }
        discrepancy = any(differences.values())
        identity_difference = browsers != resolved
        totals["posts"] += 1
        totals["stored_views"] += post["views_count"]
        totals["event_views"] += event_views
        totals["stored_browser_visitors"] += post["unique_visitors_count"]
        totals["browser_rows"] += browsers
        totals["browser_visit_sum"] += visits
        totals["excluded_post_events"] += excluded
        totals["posts_with_counter_discrepancy"] += int(discrepancy)
        totals["posts_with_identity_difference"] += int(identity_difference)
        if discrepancy or identity_difference:
            rows.append({
                "post_id": pk, "slug": post["slug"],
                "stored_views": post["views_count"], "event_views": event_views,
                "stored_browser_visitors": post["unique_visitors_count"],
                "browser_rows": browsers, "browser_visit_sum": visits,
                "resolved_unique_visitors": resolved, "excluded_post_events": excluded,
                "counter_discrepancy": discrepancy,
                "identity_definition_difference": identity_difference,
                **differences,
            })
    return {
        "read_only": True,
        "totals": totals,
        "integrity": {
            "mismatched_post_visitor_events": mismatched_events,
            "visitor_rows_with_event_count_difference": visitor_mismatches,
            "excluded_post_events_without_post": ExcludedTrafficEvent.objects.filter(
                source="post", post__isnull=True,
            ).count(),
        },
        "differences": rows,
    }
