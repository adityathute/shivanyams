"""Read-only PostgreSQL planner diagnostics; never execute EXPLAIN ANALYZE."""
import json
from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction
from django.db.models import Count, Max, Min
from django.db.models.functions import TruncDate
from django.utils import timezone

from apps.portal.models import (
    ExcludedTrafficEvent,
    PortalActivity,
    PostView,
    WebsiteView,
)


def diagnostic_queries(now):
    start = now - timedelta(days=1)
    web = WebsiteView.objects.filter(viewed_at__lt=now)
    recent = web.filter(viewed_at__gte=start)
    post = PostView.objects.filter(viewed_at__lt=now)
    activity = PortalActivity.objects.filter(started_at__gte=start, started_at__lt=now)
    return {
        "website_identity_all": web.order_by().values_list("browser_key", "visitor__visitor_id", "auth_user_id").distinct(),
        "website_identity_24h": recent.order_by().values_list("browser_key", "visitor__visitor_id", "auth_user_id").distinct(),
        "post_identity_all": post.order_by().values_list("visitor__visitor_id", "auth_user_id").distinct(),
        "post_identity_24h": post.filter(viewed_at__gte=start).order_by().values_list("visitor__visitor_id", "auth_user_id").distinct(),
        "website_daily_retention": web.filter(viewed_at__gte=now-timedelta(days=30)).annotate(day=TruncDate("viewed_at", tzinfo=timezone.get_current_timezone())).order_by().values("browser_key", "visitor__visitor_id", "auth_user_id", "day").annotate(latest=Max("viewed_at")),
        "website_first_seen": web.order_by().values("browser_key", "visitor__visitor_id", "auth_user_id").annotate(first=Min("viewed_at")),
        "website_session_order": recent.order_by("viewed_at", "pk").values_list("browser_key", "visitor__visitor_id", "auth_user_id", "path", "viewed_at"),
        "traffic_classification": ExcludedTrafficEvent.objects.filter(source="website", viewed_at__gte=start, viewed_at__lt=now).order_by().values("kind").annotate(total=Count("pk")),
        "activity_window": activity.order_by().values("kind").annotate(total=Count("pk")),
    }


def plan_nodes(plan):
    """Retain structural estimates only, not filters, constants or raw records."""
    row = {key: plan[key] for key in ("Node Type", "Relation Name", "Index Name", "Plan Rows", "Plan Width", "Startup Cost", "Total Cost") if key in plan}
    if plan.get("Plans"):
        row["children"] = [plan_nodes(child) for child in plan["Plans"]]
    return row


class Command(BaseCommand):
    help = "Inspect estimated analytics query plans and existing indexes without executing the analytics queries."

    def handle(self, *args, **options):
        if connection.vendor != "postgresql":
            raise CommandError("PostgreSQL is required.")
        now = timezone.now()
        indexes = {}
        plans = {}
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
                cursor.execute("SET LOCAL statement_timeout = '10s'")
                for model in (WebsiteView, PostView, ExcludedTrafficEvent, PortalActivity):
                    table = model._meta.db_table
                    constraints = connection.introspection.get_constraints(cursor, table)
                    indexes[table] = {name: {"columns": info["columns"], "unique": info["unique"]}
                                      for name, info in constraints.items() if info["index"]}
            for name, query in diagnostic_queries(now).items():
                raw = json.loads(query.explain(format="JSON", analyze=False))
                plans[name] = plan_nodes(raw[0]["Plan"])
        self.stdout.write(json.dumps({
            "read_only": True, "analyze": False, "as_of": now.isoformat(),
            "indexes": indexes, "plans": plans,
            "limitations": ["Estimated planner costs are not elapsed seconds.",
                            "Sequential scans may be optimal for small tables or broad windows.",
                            "No index recommendation is confirmed without representative runtime measurements."],
        }, indent=2))
