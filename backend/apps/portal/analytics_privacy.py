"""Strict public scope and fixed audience labels for staff analytics."""
from django.db.models import Case, CharField, F, Value, When
from django.db.models.functions import Cast, Concat

from .models import Post

ROOTS = ("/", "/jobs", "/schemes", "/exams", "/admit-cards", "/results",
         "/guides", "/videos", "/tools", "/search", "/about", "/contact",
         "/privacy", "/terms", "/disclaimer")
SAFE_LABELS = {
    "device": ("desktop", "mobile", "tablet", "unknown"),
    "language": ("en", "mr", "hi"),
    "browser": ("Facebook in-app", "Instagram in-app", "Google app", "Edge", "Opera",
                "Samsung Internet", "UC Browser", "Vivaldi", "DuckDuckGo", "Yandex Browser",
                "Brave", "Firefox", "Android WebView", "Chrome", "Safari", "iOS WebView",
                "Internet Explorer", "Amazon Silk", "Huawei Browser", "Mi Browser", "Puffin", "QQ Browser", "Other", "Unknown"),
    "operating_system": ("iOS", "Android", "ChromeOS", "Windows", "macOS", "Linux",
                         "Windows Phone", "HarmonyOS", "Fire OS", "Tizen", "webOS",
                         "BlackBerry", "KaiOS", "Symbian", "PlayStation", "Xbox", "Nintendo",
                         "FreeBSD", "OpenBSD", "NetBSD", "Solaris", "Unknown"),
    "view_type": ("page", "quick_use"),
}


def public_posts():
    return Post.objects.filter(status=Post.Status.PUBLISHED, is_active=True,
                               published_at__isnull=False, category__is_active=True)


def public_routes(query, field="path"):
    from django.db.models import Q
    paths = public_posts().annotate(public_route=Concat(
        Value("/"), Cast(F("category__slug"), CharField()),
        Value("/"), Cast(F("slug"), CharField()), output_field=CharField(),
    )).values("public_route")
    return query.filter(Q(**{field + "__in": ROOTS}) | Q(**{field + "__in": paths}))


def safe_dimensions(query, dimensions):
    """Map unexpected historical values to a fixed unknown bucket before filtering."""
    mapped = dict(dimensions)
    annotations = {}
    for name, field in dimensions.items():
        if field in SAFE_LABELS:
            alias = "safe_" + field
            annotations[alias] = Case(
                When(**{field + "__in": SAFE_LABELS[field]}, then=F(field)),
                default=Value("Unknown"), output_field=CharField(),
            )
            mapped[name] = alias
    return query.annotate(**annotations), mapped
