"""Read-only, in-process profile of real anonymous compact public API requests."""
import json
from collections import Counter
from time import perf_counter

from django.conf import settings
from django.test.utils import override_settings
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction
from rest_framework.test import APIRequestFactory

from apps.portal.views import PublicContent, PublicContentRevision

KINDS = ("jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools")


class QueryTimer:
    def __init__(self):
        self.count = 0
        self.seconds = 0.0
        self.patterns = Counter()

    def __call__(self, execute, sql, params, many, context):
        started = perf_counter()
        try:
            return execute(sql, params, many, context)
        finally:
            self.count += 1
            elapsed = perf_counter() - started
            self.seconds += elapsed
            # Count parameterized SQL shapes without emitting SQL or parameters.
            self.patterns[sql] += 1


def profile_request(factory, kind, mode):
    params = {"compact": "1", "page_size": 50 if kind == "jobs" else 20}
    if mode == "ssr":
        params["ssr"] = "1"
    if kind == "revision":
        view = PublicContentRevision.as_view()
        request = factory.get("/api/v1/portal/content-revision/", HTTP_ACCEPT="application/json")
        kwargs = {}
    else:
        view = PublicContent.as_view({"get": "list"})
        request = factory.get("/api/v1/portal/content/" + kind + "/", params, HTTP_ACCEPT="application/json")
        kwargs = {"kind": kind}
    timer = QueryTimer()
    with connection.execute_wrapper(timer):
        started = perf_counter()
        response = view(request, **kwargs)
        view_seconds = perf_counter() - started
        started = perf_counter()
        response.render()
        render_seconds = perf_counter() - started
    if response.status_code != 200:
        raise CommandError(f"{kind}/{mode}: HTTP {response.status_code}")
    payload = response.data
    count = len(payload.get("results", [])) if isinstance(payload, dict) else len(payload)
    return {
        "endpoint": kind, "mode": mode, "rows": count if kind != "revision" else None,
        "queries": timer.count, "distinct_sql_shapes": len(timer.patterns),
        "max_repeated_sql_shape": max(timer.patterns.values(), default=0),
        "sql_execute_ms": round(timer.seconds * 1000, 2),
        "view_ms": round(view_seconds * 1000, 2),
        "render_ms": round(render_seconds * 1000, 2),
        "total_ms": round((view_seconds + render_seconds) * 1000, 2),
        "decoded_kib": round(len(response.content) / 1024, 2),
    }


class Command(BaseCommand):
    help = "Profile anonymous public API query execution, view processing and JSON rendering without writes."

    def add_arguments(self, parser):
        parser.add_argument("--kind", choices=(*KINDS, "all"), default="all")
        parser.add_argument("--repeat", type=int, choices=range(1, 6), default=2)

    def handle(self, *args, **options):
        if connection.vendor != "postgresql":
            raise CommandError("PostgreSQL is required to enforce a read-only transaction.")
        kinds = KINDS if options["kind"] == "all" else (options["kind"],)
        factory = APIRequestFactory()
        rows = []
        # APIRequestFactory uses testserver for synthetic pagination URLs.
        # Permit it only inside this management command, not deployed settings.
        with override_settings(ALLOWED_HOSTS=[*settings.ALLOWED_HOSTS, "testserver"]), transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
                cursor.execute("SET LOCAL statement_timeout = '15s'")
            for run in range(1, options["repeat"] + 1):
                rows.append({"run": run, **profile_request(factory, "revision", "revision")})
                for kind in kinds:
                    for mode in ("ssr", "compact"):
                        rows.append({"run": run, **profile_request(factory, kind, mode)})
        self.stdout.write(json.dumps({
            "read_only": True, "rows": rows,
            "limitations": [
                "In-process DRF views, no network, middleware, Gunicorn or concurrent traffic.",
                "SQL execute time excludes some cursor fetching and ORM model construction.",
                "View time includes database fetching, ORM, serializer and other processing; it is not pure serializer time.",
                "JSON rendering measured separately. Repeated SQL shapes are candidates, not proof of N+1 queries.",
                "No raw SQL, parameters or post content emitted.",
            ],
        }, indent=2))
