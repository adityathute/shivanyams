"""Advisory AdSense readiness, not a Google approval score."""
from collections import Counter

from django.utils.dateparse import parse_datetime

from .admin_content_audit import saved_report, staff_safe_row
from .models import Post
from .permissions import IsPortalAdmin
from .public_content import public_post_filter
from .staff_dashboard import PrivateStaffView, current_staff
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

POLICIES = {
    "publisher": "https://support.google.com/publisherpolicies/answer/10502938",
    "program": "https://support.google.com/adsense/answer/48182",
    "readiness": "https://support.google.com/adsense/answer/7299563",
    "search": "https://developers.google.com/search/docs/essentials/spam-policies",
    "consent": "https://support.google.com/adsense/answer/13554116",
}

# Manual evidence is intentionally never inferred from SEO scores or field presence.
WEBSITE_CHECKS = {
    "Originality and added value": [
        "Original explanations", "Independent research", "Useful CSC experience",
        "Useful job-specific guidance", "Useful scheme-specific guidance", "Useful exam guidance",
        "Useful result guidance", "Useful video commentary", "Working tools", "No filler content",
    ],
    "Accuracy and completeness": [
        "Official notices", "Current deadlines", "Eligibility", "Fees", "Vacancy totals",
        "Application steps", "Required documents", "Amendments", "Translation accuracy", "Working source links",
    ],
    "Duplicate and scaled content": [
        "Repeated passages", "Near-duplicate articles", "Duplicate search intent", "Template filler",
        "Thin pages", "AI-assisted editorial review", "Duplicate translations", "Replicated third-party content",
    ],
    "Publisher transparency": [
        "Independent publisher identity", "No misleading government affiliation", "About page",
        "Contact page", "Accurate editorial attribution", "Correction process",
    ],
    "Navigation": [
        "Mobile navigation", "Desktop navigation", "Useful category pages",
        "No empty or unfinished public pages", "Accessible links", "Working download flow",
    ],
    "Crawler and server accessibility": [
        "Public HTTP status", "AdSense crawler access", "robots.txt", "Sitemap",
        "Canonical URLs", "Rendered content", "API availability", "No login wall on reviewed content",
    ],
    "Privacy and consent": [
        "Privacy disclosure", "Cookie disclosure", "Advertising data disclosure", "Consent where required",
        "Certified CMP where required", "Consent withdrawal", "Tool file handling", "Children's privacy where applicable",
    ],
    "Advertising placement": [
        "No deceptive ads", "No ads adjacent to misleading download controls",
        "No ads on screens without publisher content", "No excessive ads relative to content",
        "No interference with navigation", "ads.txt publisher identity",
    ],
    "Traffic integrity": [
        "No self-clicks", "No incentivized clicks", "No artificial traffic", "Traffic source review",
    ],
    "Copyright and restricted content": [
        "Copyright permissions", "No prohibited content", "Restricted inventory review",
        "No deceptive claims", "No harmful content", "User-generated content moderation",
    ],
}


def website_checks():
    return [
        {"group": group, "label": label, "status": "not_verified",
         "evidence": "Manual production verification required."}
        for group, labels in WEBSITE_CHECKS.items() for label in labels
    ]


def post_readiness(row, freshness):
    flags = (row or {}).get("issues") or ""
    flags = flags.split(" | ") if isinstance(flags, str) else flags
    findings = []
    for flag in flags:
        if not flag:
            continue
        text = flag.lower()
        if text.startswith("review failed seo") or text.startswith("review seo guidance") or "portal tags" in text:
            continue
        findings.append({"issue": flag, "priority": "high" if any(
            word in text for word in ("placeholder", "missing title", "missing summary",
                                      "no valid source", "expired application", "invalid link",
                                      "missing category", "missing substantive")
        ) else "review", "status": "review_required"})
    return {
        "status": "not_checked" if not row else "stale" if freshness == "stale"
                  else "review_required" if findings else "manual_review_required",
        "findings": findings,
        "manual_checks": ["Original added value", "Factual accuracy", "Copyright and permissions",
                          "Prohibited or restricted content", "Translation accuracy"],
        "limitations": "Advisory saved evidence only; no Google approval prediction.",
    }


class AdsenseReadiness(PrivateStaffView):
    def get(self, request):
        admin = IsPortalAdmin().has_permission(request, self)
        access = None if admin else current_staff(request)
        if not admin and (access is None or not set(access[1]).intersection(
                {"posts.export", "posts.edit_own", "posts.edit_others", "seo.correct"})):
            raise PermissionDenied("Content review permission required.")
        posts = Post.objects.filter(public_post_filter(), category__is_active=True)
        if not admin:
            posts = posts.filter(category__slug__in=access[2])
        snapshot = saved_report() or {}
        checked = parse_datetime(snapshot["checked_at"]) if snapshot.get("checked_at") else None
        rows = {row["post_id"]: row for row in snapshot.get("rows", [])}
        results = []
        for post in posts.values("id", "slug", "title_en", "category__slug", "updated_at").order_by("id"):
            row = rows.get(post["id"])
            if row and not admin:
                row = staff_safe_row(row)
            freshness = "stale" if row and (not checked or post["updated_at"] > checked) else "current"
            results.append({"post_id": post["id"], "slug": post["slug"], "title": post["title_en"],
                            "category": post["category__slug"], **post_readiness(row, freshness)})
        return Response({"checked_at": snapshot.get("checked_at"), "policies": POLICIES,
                         "website_checks": website_checks() if admin else [],
                         "summary": dict(Counter(row["status"] for row in results)),
                         "posts": results, "limitations": "Manual review only; no automatic audit or approval guarantee."})
