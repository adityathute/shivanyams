"""All recorded traffic, with human-only public metrics kept separate."""

from django.db.models import Count, Q

from .models import ExcludedTrafficEvent, PostView, WebsiteView
from .visitor_analytics import VisitorAnalytics, browser_key


def traffic_scope(query, lower=None, upper=None):
    if lower is not None:
        query = query.filter(viewed_at__gte=lower)
    if upper is not None:
        query = query.filter(viewed_at__lt=upper)
    return query


def traffic_totals(identities=None, *, lower=None, upper=None):
    identities = identities if identities is not None else VisitorAnalytics()
    result = {}
    all_public_keys = set()
    all_admin_keys = set()
    for source, model in (("website", WebsiteView), ("post", PostView)):
        post = source == "post"
        events = traffic_scope(model.objects.all(), lower, upper)
        if lower is None and upper is None:
            keys = identities.identity_keys(post=post)
        elif post:
            pairs = events.order_by().values_list("visitor__visitor_id", "auth_user_id").distinct()
            keys = {identities.identity(browser_key(raw), auth)[0] for raw, auth in pairs}
        else:
            pairs = events.order_by().values_list("browser_key", "visitor__visitor_id", "auth_user_id").distinct()
            keys = {
                identities.identity(identities.web_browser(stored, raw, auth), auth)[0]
                for stored, raw, auth in pairs
            }
        public = events.aggregate(
            registered=Count("pk", filter=~Q(auth_user_id="")),
            anonymous=Count("pk", filter=Q(auth_user_id="")),
        )
        excluded = traffic_scope(ExcludedTrafficEvent.objects.filter(source=source), lower, upper)
        breakdown = {kind: 0 for kind in ("admin", "search_bot", "ai_bot", "other_bot", "unknown")}
        unidentified = 0
        for row in excluded.order_by().values("kind").annotate(
            views=Count("pk"), unidentified=Count("pk", filter=Q(identity_key="")),
        ):
            breakdown[row["kind"]] = row["views"]
            unidentified += row["unidentified"]
        admin_keys = set(excluded.filter(kind="admin").exclude(identity_key="").order_by().values_list(
            "identity_key", flat=True,
        ).distinct())
        all_public_keys.update(keys)
        all_admin_keys.update(admin_keys)
        public_views = sum(public.values())
        result[source] = {
            "total_views": public_views + sum(breakdown.values()),
            "public_views": public_views,
            "public_unique_visitors": len(keys),
            "registered_unique_visitors": sum(key.startswith("user:") for key in keys),
            "anonymous_unique_visitors": sum(not key.startswith("user:") for key in keys),
            "admin_unique_visitors": len(admin_keys),
            "total_measurable_identities": len(keys | admin_keys),
            "unidentified_non_public_views": unidentified,
            "views_by_kind": {**public, **breakdown},
            "bot_verification": list(excluded.exclude(kind="admin").exclude(kind="unknown")
                                     .order_by().values("kind", "agent", "verification")
                                     .annotate(views=Count("pk"))),
        }
    panel = traffic_scope(
        ExcludedTrafficEvent.objects.filter(source="admin_panel", kind="admin"), lower, upper,
    )
    result["admin_panel"] = {
        "total_views": panel.count(),
        "unique_local_admin_accounts": panel.exclude(identity_key="").order_by()
        .values("identity_key").distinct().count(),
    }
    custom = traffic_scope(
        ExcludedTrafficEvent.objects.filter(source="custom_admin", kind="admin"), lower, upper,
    )
    custom_keys = set(custom.exclude(identity_key="").order_by().values_list(
        "identity_key", flat=True,
    ).distinct())
    result["custom_admin"] = {
        "total_views": custom.count(),
        "unique_admin_accounts": len(custom_keys),
    }
    result["external_admin_unique_accounts"] = len(all_admin_keys | custom_keys)
    # Local Django accounts and external Auth accounts are separate namespaces.
    # Do not infer a person-level link between them.
    result["combined_public_unique_visitors"] = len(all_public_keys)
    result["combined_measurable_identities"] = len(all_public_keys | all_admin_keys)
    return result


def classified_traffic_details(source, kind, *, lower=None, upper=None, offset=0, limit=100):
    """Paginated non-public event history. Unknown identities remain blank."""
    events = traffic_scope(
        ExcludedTrafficEvent.objects.filter(source=source, kind=kind), lower, upper,
    )
    return {
        "source": source,
        "kind": kind,
        "total": events.count(),
        "offset": offset,
        "limit": limit,
        "events": list(events.order_by("-viewed_at", "-pk").values(
            "id", "kind", "source", "agent", "verification", "identity_key",
            "path", "post_id", "viewed_at",
        )[offset:offset + limit]),
    }
