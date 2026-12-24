"""Read-only final verification of dashboard and detailed-record contracts."""

from time import perf_counter

from django.db.models import Count
from django.utils import timezone

from .analytics_privacy import public_routes
from .models import Post
from .statistics import statistics_payload
from .statistics_records import metric_records
from .statistics_scope import METRICS, StatisticsScope, period_bounds


def audit_statistics(periods, now=None):
    """Return counts and timings only, never account, visitor or record data.

    The management command supplies one read-only PostgreSQL snapshot.
    Sample the first and second record pages, not the complete record history.
    """
    now = now or timezone.now()
    reports = []
    for period in periods:
        started = perf_counter()
        payload = statistics_payload(period, now=now, include_v2=True)
        dashboard_ms = round((perf_counter() - started) * 1000, 1)
        lower, upper = period_bounds(period, now)
        scope = StatisticsScope(lower, upper)
        dashboard = payload["dashboard_v2"]
        cases = [(metric, metric, {}, payload["metrics"][metric]["value"]) for metric in METRICS]
        cases.extend([
            ("anonymous_visitors", "website_visitors", {"visitor_scope": "anonymous"},
             dashboard["visitors"]["anonymous_visitors"]),
            ("active_visitors", "website_visitors", {"visitor_scope": "active"},
             dashboard["active_last_5_minutes"]),
        ])
        checks = []
        for label, metric, params, expected in cases:
            started = perf_counter()
            total, first, scope_total = metric_records(scope, metric, 0, 25, params)
            matched = total == scope_total == expected and len(first) == min(total, 25)
            if total > 25:
                next_total, second, next_scope = metric_records(scope, metric, 25, 25, params)

                def identity(row):
                    return (row.get("source", ""), row.get("id", row.get("visitor_id", row.get("name"))))

                matched = (matched and next_total == total == next_scope
                           and len(second) == min(total - 25, 25)
                           and not ({identity(row) for row in first} & {identity(row) for row in second}))
            checks.append({"metric": label, "dashboard": expected, "records": total,
                           "scope_total": scope_total, "status": "match" if matched else "review",
                           "duration_ms": round((perf_counter() - started) * 1000, 1)})
        # Compare exact supported record filters with independent Explorer-style
        # groupings. Only aggregate counts leave the audit.
        explorer_checks = []
        for metric, dimensions in (
            ("website_views", {"device": "device", "language": "language"}),
            ("post_views", {"device": "device", "language": "language", "category": "post__category__slug", "view_type": "view_type"}),
        ):
            query = scope.views(post=metric == "post_views")
            for name, field in dimensions.items():
                groups = query.order_by().values(field).annotate(count=Count("pk")).order_by("-count", field)[:10]
                for group in groups:
                    value = group[field]
                    if not value or (name == "device" and value not in ("desktop", "mobile", "tablet", "unknown")) or (name == "language" and value not in ("en", "mr", "hi")) or (name == "view_type" and value not in ("page", "quick_use")):
                        continue
                    total, _, _ = metric_records(scope, metric, 0, 1, {name: value})
                    explorer_checks.append({"metric": metric, "dimension": name, "expected": group["count"],
                                            "actual": total, "status": "match" if total == group["count"] else "review"})
        staff_web = public_routes(scope.views())
        staff_post = scope.views(post=True).filter(post_id__in=Post.objects.filter(
            status=Post.Status.PUBLISHED, is_active=True, published_at__isnull=False,
            category__is_active=True).values("pk"))
        staff_scope = {"public_route_views": staff_web.count(), "published_post_views": staff_post.count(),
                       "website_views_outside_staff_scope": payload["metrics"]["website_views"]["value"] - staff_web.count(),
                       "post_views_outside_staff_scope": payload["metrics"]["post_views"]["value"] - staff_post.count()}
        quality = dashboard["quality_report"]
        activity = dashboard["advanced"]["activity"]
        geography = dashboard["advanced"]["geography"]
        networks = dashboard["advanced"]["anonymous_networks"]
        reports.append({
            "period": period, "dashboard_ms": dashboard_ms, "record_checks": checks,
            "aggregate_checks": len(quality["checks"]),
            "explorer_checks": explorer_checks, "staff_scope": staff_scope,
            "explorer_review": sum(row["status"] == "review" for row in explorer_checks),
            "aggregate_review": [row["code"] for row in quality["checks"] if row["status"] == "review"],
            "record_review": [row["metric"] for row in checks if row["status"] == "review"],
            "coverage": {
                "activity_samples": activity["page_samples_received"],
                "duration_samples": activity["measured_page_visits"],
                "known_os_views": quality["coverage"]["known_os_views"],
                "unknown_os_views": quality["coverage"]["unknown_os_views"],
                "geoip_available": geography["available"],
                "located_views": geography["located_views"],
                "anonymous_database_available": networks["available"],
                "checked_network_views": networks["checked_views"],
            },
        })
    return {
        "read_only": True, "as_of": now.isoformat(), "periods": reports,
        "record_checks": sum(len(row["record_checks"]) for row in reports),
        "explorer_checks": sum(len(row["explorer_checks"]) for row in reports),
        "review_count": sum(len(row["record_review"]) + len(row["aggregate_review"]) + row["explorer_review"] for row in reports),
        "limitations": [
            "Samples the first two pages; does not exhaustively read all records.",
            "Auth service, browser interactions and production proxy configuration need separate live verification.",
            "Timings are observations on this database, not a load-test benchmark.",
            "Matching counts do not establish completeness of historical or non-consented traffic.",
        ],
    }
