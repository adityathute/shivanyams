"""Bounded, private navigation stream. Never add independent post-tracking events."""
import hashlib
import re
import unicodedata
from datetime import timedelta
from urllib.parse import unquote, urlsplit

from django.core.cache import cache
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework.response import Response

from .models import ExcludedTrafficEvent, Post, WebsiteView
from .permissions import IsPortalAdmin
from .staff_dashboard import PrivateStaffView
from .statistics_scope import tag_rows
from .visitor_analytics import account_key, browser_key

LIMIT = 100
SOURCES = ("website", "custom_admin", "custom_staff", "admin_panel")
CATEGORIES = {"jobs": "Job", "schemes": "Scheme", "exams": "Exam",
              "admit-cards": "Admit Card", "results": "Result", "guides": "Guide",
              "tools": "Tool", "videos": "Video"}
PAGES = {"/": "Homepage", "/tags": "Tags", "/saved": "Saved Posts",
         "/search": "Search", "/ledger": "Ledger", "/admin": "Admin Dashboard",
         "/staff": "Staff — Manage Site", "/contact": "Contact Us",
         "/about": "About Us", "/privacy": "Privacy Policy", "/terms": "Terms",
         "/disclaimer": "Disclaimer", "/examination": "Examination",
         "/batch-examination": "Batch Examination", "/useful-links": "Useful Links",
         "/feedback": "Feedback", "/sitemap": "Sitemap", "/updates": "Updates",
         "/unsubscribe": "Unsubscribe", **{"/" + key: "All " + label + ("s" if key != "results" else "s")
                                        for key, label in CATEGORIES.items()}}
PAGES["/admit-cards"] = "All Admit Cards"
PAGES.update({"/admin/staff/review": "Admin — Staff Review", "/admin/staff/statistics": "Admin — Staff Statistics", "/admin/seo/content-audit": "Admin — Content Quality Audit", "/admin/seo/adsense-readiness": "Admin — AdSense Readiness", "/admin/seo/review": "Admin — SEO Review", "/staff/seo/content-audit": "Staff — Content Quality Audit", "/staff/seo/adsense-readiness": "Staff — AdSense Readiness", "/staff/seo/corrections": "Staff — SEO Corrections", "/ledger/accounts": "Ledger — Accounts", "/ledger/setup": "Ledger — Setup", "/ledger/transactions": "Ledger — Transactions"})
ADMIN_NAMES = {"staff": "Staff Management", "posts": "Manage Posts", "seo": "SEO",
               "achievements": "Achievements", "other": "Unrecorded Section",
               "statistics": "Statistics", "vps-health": "VPS Health",
               "add-post": "Add New Post", "edit-post": "Edit Post"}
STAFF_NAMES = {"editor": "Editor", "submissions": "My Submissions", "content-hub": "Content Hub",
               "other": "Unrecorded Section", "seo": "SEO"}


def slug_key(value):
    value = unicodedata.normalize("NFKD", value).lower().strip()
    return re.sub(r"[^\w]+", "-", "".join(c if c.isalnum() else " " for c in value)).strip("-")


def clean_path(value):
    return value.split("?", 1)[0].split("#", 1)[0].rstrip("/") or "/"


def path_parts(value):
    parts = unquote(clean_path(value)).strip("/").split("/")
    if parts[0] in ("en", "mr", "hi"):
        parts = parts[1:]
    return parts or [""]


def display_names(paths):
    parts = {path: path_parts(path) for path in paths}
    slugs = {p[1] for p in parts.values() if len(p) == 2 and p[0] in CATEGORIES}
    posts = {(p.category.slug, p.slug): p.title_en for p in
             Post.objects.filter(slug__in=slugs).select_related("category").only("slug", "title_en", "category__slug")}
    tags = {}
    if any(len(p) == 2 and p[0] == "tags" for p in parts.values()):
        tags = cache.get("portal:live-terminal:tags:v1")
        if tags is None:
            tags = {slug_key(row["name"]): row["name"] for row in tag_rows()}
            cache.set("portal:live-terminal:tags:v1", tags, 300)
    names = {}
    for raw, p in parts.items():
        canonical = "/" + "/".join(p)
        if raw.startswith("admin:"):
            names[raw] = "Django Admin — " + raw[6:].replace("_", " ").title()
        elif canonical in PAGES:
            names[raw] = PAGES[canonical]
        elif len(p) == 2 and p[0] in CATEGORIES:
            names[raw] = CATEGORIES[p[0]] + " — " + (" ".join((posts.get(tuple(p)) or p[1].replace("-", " ").title()).split()))
        elif len(p) == 2 and p[0] == "tags":
            names[raw] = "Tag — " + tags.get(p[1], p[1].replace("-", " ").title())
        elif len(p) == 2 and p[0] == "examination":
            names[raw] = "Examination — " + p[1].replace("-", " ").title()
        elif len(p) == 4 and p[:2] == ["jobs", "related"]:
            names[raw] = "Jobs — " + p[3].replace("-", " ").title()
        elif p[0] in ("admin", "staff") and len(p) > 1:
            labels = ADMIN_NAMES if p[0] == "admin" else STAFF_NAMES
            names[raw] = p[0].title() + " — " + labels.get(p[1], p[1].replace("-", " ").title())
        else:
            names[raw] = " — ".join(part.replace("-", " ").title() for part in p if part) or "Homepage"
    return names


def referrer_label(value):
    if not value:
        return None
    try:
        host = (urlsplit(value).hostname or "").lower()
    except ValueError:
        return None
    if not host:
        return None
    if host == "shivanyams.com" or host.endswith(".shivanyams.com") or host == "localhost":
        return "Internal"
    if host == "wa.me" or host.endswith(".whatsapp.com") or host == "whatsapp.com":
        return "WhatsApp"
    if host in ("google.com", "google.co.in", "www.google.com", "www.google.co.in"):
        return "Google"
    if host == "facebook.com" or host.endswith(".facebook.com"):
        return "Facebook"
    if host in ("youtube.com", "www.youtube.com", "youtu.be"):
        return "YouTube"
    if host in ("bing.com", "www.bing.com"):
        return "Bing"
    return host[:150]


def grouped(query, field, values):
    return dict(query.filter(**{field + "__in": values}).order_by()
                .values_list(field).annotate(total=Count("pk"))) if values else {}


def navigation_queries(now):
    web = WebsiteView.objects.filter(viewed_at__lte=now).exclude(
        Q(path="/admin/live") | Q(path__startswith="/admin/live/") |
        Q(path="/admin/terminal") | Q(path__startswith="/admin/terminal/"))
    excluded = ExcludedTrafficEvent.objects.filter(source__in=SOURCES, viewed_at__lte=now).exclude(
        Q(path="/admin/live") | Q(path__startswith="/admin/live/") |
        Q(path="/admin/terminal") | Q(path__startswith="/admin/terminal/"))
    return web, excluded


def visitor_identity(raw, auth):
    if auth:
        return account_key(auth)
    if not raw:
        return None
    return raw if raw.startswith(("anon-client:", "user:")) else browser_key(raw)


class AdminLiveTerminalPage(PrivateStaffView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request):
        path = request.query_params.get("path", "")
        if not path or len(path) > 1000 or not (path.startswith("/") or path.startswith("admin:")):
            return Response({"detail": "Recorded destination required."}, status=400)
        web, excluded = navigation_queries(timezone.now())
        web, excluded = web.filter(path=path), excluded.filter(path=path)
        web_count, other_count = web.count(), excluded.count()
        if not web_count and not other_count:
            return Response({"detail": "Recorded destination not found."}, status=404)
        identities = {visitor_identity(raw, auth) for raw, auth in
                      web.order_by().values_list("visitor__visitor_id", "auth_user_id").distinct().iterator(chunk_size=1000)}
        registered = {account_key(auth) for auth in
                      web.exclude(auth_user_id="").order_by().values_list("auth_user_id", flat=True).distinct().iterator(chunk_size=1000)}
        other_keys = set(excluded.exclude(identity_key="").order_by().values_list("identity_key", flat=True).distinct())
        identities.update(other_keys)
        registered.update(key for key in other_keys if key.startswith("user:"))
        identities.discard(None)
        refs = {}
        for raw, count in web.exclude(referrer_url="").order_by().values_list("referrer_url").annotate(total=Count("pk")).iterator(chunk_size=1000):
            label = referrer_label(raw)
            if label:
                refs[label] = refs.get(label, 0) + count
        known_ips = web.exclude(ip_address__isnull=True).order_by().values("ip_address").distinct().count()
        safe_url = clean_path(path) if path.startswith("/") and not path.startswith("//") and path not in ("/admin/other", "/staff/other") else None
        return Response({"page": display_names({path})[path], "path": safe_url,
                         "total_views": web_count + other_count, "unique_ips": known_ips if web_count else None,
                         "unique_visitors": len(identities) if identities else None,
                         "registered_visitors": len(registered) if web_count or identities else None,
                         "referrers": [{"name": name, "views": count} for name, count in
                                       sorted(refs.items(), key=lambda pair: (-pair[1], pair[0]))[:5]]})


BOT_KINDS = ("search_bot", "ai_bot", "other_bot")
KNOWN_EXCLUDED = ("admin", "staff", *BOT_KINDS)
TRAFFIC_FILTERS = ("all", "public", "registered", "bots", *KNOWN_EXCLUDED, "unknown")


def filter_navigation(web, excluded, traffic):
    if traffic == "all":
        return web, excluded
    if traffic == "public":
        return web, excluded.none()
    if traffic == "registered":
        return web.exclude(auth_user_id=""), excluded.none()
    if traffic == "bots":
        return web.none(), excluded.filter(kind__in=BOT_KINDS)
    if traffic == "unknown":
        return web.none(), excluded.exclude(kind__in=KNOWN_EXCLUDED)
    return web.none(), excluded.filter(kind=traffic)


class AdminLiveTerminal(PrivateStaffView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request):
        now = timezone.now()
        web, excluded = navigation_queries(now)
        traffic_filter = request.query_params.get("traffic", "all")
        if traffic_filter not in TRAFFIC_FILTERS:
            return Response({"detail": "Invalid traffic filter."}, status=400)
        history_web, history_excluded = filter_navigation(web, excluded, traffic_filter)
        # Category history is bounded and fetched only for the selected filter.
        head_web = history_web.order_by("-viewed_at", "-pk").values_list("pk", "viewed_at").first()
        head_excluded = history_excluded.order_by("-viewed_at", "-pk").values_list("pk", "viewed_at").first()
        revision = hashlib.sha256(repr((traffic_filter, head_web, head_excluded)).encode()).hexdigest()
        recent = now - timedelta(seconds=60)
        meta = {"revision": revision, "checked_at": now}
        if traffic_filter == "all":
            rate = (web.filter(viewed_at__gte=recent).count() + excluded.filter(viewed_at__gte=recent).count()) / 60
            meta["rate"] = round(rate, 2)
        if request.query_params.get("since") == revision:
            return Response({**meta, "unchanged": True})

        if traffic_filter == "all":
            meta["total"] = web.count() + excluded.count()
        public_rows = list(history_web.order_by("-viewed_at", "-pk").values(
            "pk", "viewed_at", "path", "visitor_id", "auth_user_id", "ip_address", "referrer_url")[:LIMIT])
        other_rows = list(history_excluded.order_by("-viewed_at", "-pk").values(
            "pk", "viewed_at", "path", "kind", "agent", "verification", "identity_key", "source")[:LIMIT])
        merged = [(row, False) for row in public_rows] + [(row, True) for row in other_rows]
        merged.sort(key=lambda pair: (pair[0]["viewed_at"], pair[1], pair[0]["pk"]), reverse=True)
        merged = merged[:LIMIT]
        paths = {row["path"] for row, _ in merged}
        names = display_names(paths - {""})
        web_totals = grouped(web, "path", paths)
        excluded_totals = grouped(excluded, "path", paths)
        accounts = {row["auth_user_id"] for row, other in merged if not other and row["auth_user_id"]}
        visitors = {row["visitor_id"] for row, other in merged if not other and not row["auth_user_id"]}
        identities = {row["identity_key"] for row, other in merged if other and row["identity_key"]}
        identities.update(account_key(account) for account in accounts)
        account_totals = grouped(web, "auth_user_id", accounts)
        visitor_totals = grouped(web.filter(auth_user_id=""), "visitor_id", visitors)
        excluded_id_totals = grouped(excluded, "identity_key", identities)
        # Current account records use a hashed account key; never match people by IP.
        excluded_web_totals = grouped(web, "visitor__visitor_id", identities)
        rows = []
        later_paths, later_visitors = {}, {}
        for row, other in merged:
            path = row["path"]
            if other:
                identity = row["identity_key"]
                count = (excluded_id_totals.get(identity, 0) + excluded_web_totals.get(identity, 0)) if identity else None
                group = identity or None
                traffic = row["kind"]
                agent, verification = row["agent"], row["verification"]
            else:
                auth = row["auth_user_id"]
                count = (account_totals.get(auth, 0) + excluded_id_totals.get(account_key(auth), 0)) if auth else visitor_totals.get(row["visitor_id"], 0)
                group = account_key(auth) if auth else "visitor:" + str(row["visitor_id"])
                traffic = "registered" if auth else "public"
                agent, verification = "", ""
            page_total = (web_totals.get(path, 0) + excluded_totals.get(path, 0)) if path else None
            # A filtered history is not a complete chronological event window.
            event_page_total = max(1, page_total - later_paths.get(path, 0)) if traffic_filter == "all" and page_total is not None else None
            event_user_total = max(1, count - later_visitors.get(group, 0)) if traffic_filter == "all" and count is not None else None
            if path:
                later_paths[path] = later_paths.get(path, 0) + 1
            if group:
                later_visitors[group] = later_visitors.get(group, 0) + 1
            rows.append({"id": ("x:" if other else "w:") + str(row["pk"]), "time": row["viewed_at"],
                         "page": names.get(path, "Unrecorded destination"), "path": path or None,
                         "traffic": traffic, "agent": agent, "verification": verification,
                         "ip": None if other else row["ip_address"],
                         "referrer": None if other else referrer_label(row["referrer_url"]),
                         "user_views": count, "total_views": page_total,
                         "event_page_views": event_page_total, "event_user_views": event_user_total})
        return Response({**meta, "rows": rows, "unchanged": False})
