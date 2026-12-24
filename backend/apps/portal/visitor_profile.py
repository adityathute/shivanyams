"""Administrator-only, paginated visitor activity using verified identity evidence."""
import re

from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import PortalActivity
from .permissions import IsPortalAdmin
from .statistics_records import pagination, record_window
from .statistics_scope import StatisticsScope, scoped

IDENTITY = re.compile(r"(?:user:|anon-client:)[0-9a-f]{64}")
INTERACTIONS = ("likes", "dislikes", "saved", "shares", "comments", "replies", "questions", "reports")
SECTIONS = ("website", "posts", "usage", *INTERACTIONS)


class AdminVisitorProfile(APIView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request):
        params = request.query_params
        if set(params) - {"visitor_id", "period", "as_of", "section", "offset", "limit"} or any(
            len(params.getlist(key)) != 1 for key in params
        ):
            raise ValidationError("Unsupported or repeated profile parameter.")
        key = params.get("visitor_id", "")
        section = params.get("section", "website")
        if not IDENTITY.fullmatch(key) or section not in SECTIONS:
            raise ValidationError("Invalid visitor identity or activity section.")
        period, lower, upper = record_window(params)
        offset, limit = pagination(params)
        if limit > 100:
            raise ValidationError("Maximum 100 records per page.")
        scope = StatisticsScope(lower, upper)
        identities = scope.identities
        if key not in identities.identity_keys() and key not in identities.identity_keys(post=True):
            raise NotFound("Visitor not found in recorded identity history.")
        auth = identities.account_ids.get(key)
        # Usage is matched only to the stored identity, never to an IP or an
        # anonymous browser's subsequent account owner.
        if section == "website":
            query = scoped(identities.event_query(key), lower, upper, "viewed_at")
            fields = ("id", "path", "viewed_at", "device", "browser", "operating_system", "language")
            total = query.count()
            rows = list(query.order_by("-viewed_at", "-pk").values(*fields)[offset:offset + limit])
        elif section == "posts":
            query = scoped(identities.event_query(key, post=True), lower, upper, "viewed_at")
            total = query.count()
            rows = list(query.order_by("-viewed_at", "-pk").values(
                "id", "post_id", "post__title_en", "viewed_at", "view_type", "device", "language"
            )[offset:offset + limit])
        elif section == "usage":
            query = scoped(PortalActivity.objects.filter(identity_key=key), lower, upper, "started_at")
            total = query.count()
            rows = list(query.order_by("-started_at", "-pk").values(
                "id", "kind", "path", "tool_key", "started_at", "active_seconds",
                "scroll_percent", "video_percent"
            )[offset:offset + limit])
        else:
            # Retained interactions have verified account ownership only.
            # Anonymous share identifiers are not treated as verified ownership.
            sources = []
            if auth:
                for source, query in scope.sources(section):
                    field = "reporter_auth_id" if source.endswith("report") else "user_auth_id"
                    sources.append((source, query.filter(**{field: auth})))
            total = sum(query.count() for _, query in sources) if auth else None
            rows = []
            # Each metric has at most two sources. Merge only bounded prefixes;
            # deeper pages use the existing paginated records endpoint strategy.
            from heapq import merge
            from itertools import islice
            def stream(source, query):
                post_field = "comment__post__title_en" if source.startswith("comment_") else "post__title_en"
                for row in query.order_by("-created_at", "-pk").values("id", "created_at", post_field).iterator(chunk_size=100):
                    yield {"id": row["id"], "created_at": row["created_at"], "title": row[post_field], "source": source}
            if len(sources) == 1:
                source, query = sources[0]
                post_field = "comment__post__title_en" if source.startswith("comment_") else "post__title_en"
                rows = [{"id": row["id"], "created_at": row["created_at"], "title": row[post_field], "source": source}
                        for row in query.order_by("-created_at", "-pk").values("id", "created_at", post_field)[offset:offset + limit]]
            elif sources:
                rows = list(islice(merge(*(stream(source, query) for source, query in sources),
                    key=lambda row: (row["created_at"], row["source"], row["id"]), reverse=True), offset, offset + limit))
        response = Response({"section": section, "period": period, "start": lower, "end": upper,
            "total": total, "offset": offset, "next_offset": offset + limit if total is not None and offset + limit < total else None,
            "results": rows, "available": total is not None,
            "definition": "Recorded activity in the selected period. Retained interactions are account-linked; optional usage uses the identity recorded at collection. Outbound clicks lack verified visitor ownership and are not included."})
        response["Cache-Control"] = "private, no-store"
        return response
