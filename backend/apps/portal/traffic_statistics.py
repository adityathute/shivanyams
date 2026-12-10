"""All recorded traffic, with human-only public metrics kept separate."""

from django.db.models import Count

from .models import ExcludedTrafficEvent, PostView, WebsiteView
from .visitor_analytics import VisitorAnalytics


def traffic_totals(identities=None):
    identities = identities if identities is not None else VisitorAnalytics()
    result = {}
    for source, model in (("website", WebsiteView), ("post", PostView)):
        post = source == "post"
        keys = identities.identity_keys(post=post)
        public = {
            "registered": model.objects.exclude(auth_user_id="").count(),
            "anonymous": model.objects.filter(auth_user_id="").count(),
        }
        excluded = ExcludedTrafficEvent.objects.filter(source=source)
        breakdown = {kind: 0 for kind in ("admin", "search_bot", "ai_bot", "other_bot", "unknown")}
        for row in excluded.order_by().values("kind").annotate(views=Count("pk")):
            breakdown[row["kind"]] = row["views"]
        admin_keys = set(excluded.filter(kind="admin").exclude(identity_key="").order_by().values_list(
            "identity_key", flat=True,
        ).distinct())
        public_views = sum(public.values())
        result[source] = {
            "total_views": public_views + sum(breakdown.values()),
            "public_views": public_views,
            "public_unique_visitors": len(keys),
            "registered_unique_visitors": sum(key.startswith("user:") for key in keys),
            "anonymous_unique_visitors": sum(not key.startswith("user:") for key in keys),
            "admin_unique_visitors": len(admin_keys),
            "total_measurable_identities": len(keys | admin_keys),
            "unidentified_non_public_views": excluded.filter(identity_key="").count(),
            "views_by_kind": {**public, **breakdown},
            "bot_verification": list(excluded.exclude(kind="admin").exclude(kind="unknown")
                                     .order_by().values("kind", "agent", "verification")
                                     .annotate(views=Count("pk"))),
        }
    admin_keys = set(ExcludedTrafficEvent.objects.filter(kind="admin").exclude(identity_key="")
                     .order_by().values_list("identity_key", flat=True).distinct())
    public_keys = identities.identity_keys() | identities.identity_keys(post=True)
    result["combined_public_unique_visitors"] = len(public_keys)
    result["combined_measurable_identities"] = len(public_keys | admin_keys)
    return result
