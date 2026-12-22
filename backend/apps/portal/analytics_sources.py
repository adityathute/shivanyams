"""Recorded page attribution, not inferred GA4 sessions."""
from collections import Counter
from urllib.parse import urlsplit

from django.db.models import Count, Q
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .models import Post, WebsiteView
from .statistics_records import pagination
from .analytics_window import record_window
from .statistics_scope import scoped

UTM = ("utm_source", "utm_medium", "utm_campaign", "utm_content")
FIELDS = {"page": "path", "device": "device", "language": "language"}
PROVIDERS = (
    ("Google", ("google.com", "google.co.in")),
    ("Bing", ("bing.com",)),
    ("WhatsApp", ("whatsapp.com", "wa.me")),
    ("Facebook", ("facebook.com", "fb.com")),
    ("Instagram", ("instagram.com",)),
    ("YouTube", ("youtube.com", "youtu.be")),
    ("Telegram", ("telegram.org", "t.me")),
    ("X", ("x.com", "twitter.com", "t.co")),
    ("Internal", ("shivanyams.com",)),
)


def provider(url):
    if not url:
        return "No referrer"
    try:
        host = (urlsplit(url).hostname or "").lower().rstrip(".")
    except ValueError:
        return "Unknown"
    if not host:
        return "Unknown"
    for name, domains in PROVIDERS:
        if any(host == domain or host.endswith("." + domain) for domain in domains):
            return name
    return "Other external"


def campaign_value(attribution, key):
    value = attribution.get(key) if isinstance(attribution, dict) else None
    return value[:200] if isinstance(value, str) and value else "Not recorded"


def source_report(request, *, staff_level=None):
    params = request.query_params
    dimensions = {"provider", *FIELDS, *UTM}
    if staff_level is not None:
        if staff_level < 2:
            raise PermissionDenied("Level 2 website statistics required.")
        # Campaign values are arbitrary visitor-supplied strings, potentially PII.
        dimensions.difference_update(UTM)
    group = params.get("group", "provider")
    if group not in dimensions:
        raise ValidationError({"group": "Unsupported source grouping."})
    allowed = {"source", "group", "period", "as_of", "offset", "limit", *dimensions}
    if set(params) - allowed or any(len(params.getlist(key)) != 1 for key in params):
        raise ValidationError({"filters": "Unsupported or repeated source filter."})
    for key in dimensions & set(params):
        if not params[key] or len(params[key]) > (1000 if key == "page" else 200):
            raise ValidationError({key: "Invalid source filter."})
    period, lower, upper = record_window(params)
    offset, limit = pagination({"offset": params.get("offset", "0"), "limit": params.get("limit", "25")})
    if limit > 100:
        raise ValidationError({"limit": "Maximum 100 rows."})
    events = scoped(WebsiteView.objects.all(), lower, upper, "viewed_at")
    if staff_level is not None:
        events = events.exclude(Q(path__in=("/admin", "/staff")) |
                                Q(path__startswith="/admin/") | Q(path__startswith="/staff/"))
        if group == "page" or "page" in params:
            posts = Post.objects.filter(status=Post.Status.PUBLISHED, is_active=True,
                                       published_at__isnull=False, category__is_active=True)
            paths = {"/", "/jobs", "/schemes", "/exams", "/admit-cards", "/results", "/guides", "/videos", "/tools"}
            paths.update("/" + category + "/" + slug for category, slug in
                         posts.values_list("category__slug", "slug"))
            events = events.filter(path__in=paths)
    for name, field in FIELDS.items():
        if name in params:
            events = events.filter(**{field: params[name]})
    fields = ["referrer_url"]
    needs_utm = group in UTM or any(key in params for key in UTM)
    if needs_utm:
        fields.append("attribution")
    if group in FIELDS:
        fields.append(FIELDS[group])
    counts = Counter()
    for row in events.order_by().values(*fields).annotate(total=Count("pk")).iterator(chunk_size=2000):
        name = provider(row["referrer_url"])
        if "provider" in params and name != params["provider"]:
            continue
        if any(campaign_value(row.get("attribution"), key) != params[key] for key in UTM if key in params):
            continue
        bucket = name if group == "provider" else campaign_value(row.get("attribution"), group) if group in UTM else row[FIELDS[group]]
        counts[bucket] += row["total"]
    ranked = sorted(((key, count) for key, count in counts.items()
                     if staff_level is None or count >= 5), key=lambda item: (-item[1], item[0]))
    response = Response({
        "source": "sources", "group": group, "period": period,
        "start": lower, "end": upper, "offset": offset, "limit": limit,
        "total_groups": len(ranked), "next_offset": offset + limit if offset + limit < len(ranked) else None,
        "results": [{"key": key, "views": count} for key, count in ranked[offset:offset + limit]],
        "small_groups_suppressed": staff_level is not None,
        "definition": "Recorded website referrers and UTM values; no referrer does not establish direct traffic.",
    })
    response["Cache-Control"] = "private, no-store"
    return response
