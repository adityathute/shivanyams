"""Advisory AdSense readiness, not a Google approval score."""
from collections import Counter, defaultdict

from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import URLValidator
from django.utils.dateparse import parse_datetime
from django.utils.text import slugify
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .admin_content_audit import saved_report, staff_safe_row
from .content_verification import (
    MANUAL_CHECKLIST,
    local_evidence_current,
    manual_check_state,
    manual_checklist_for,
    resolves_finding,
)
from .duplicate_content import AUDIT_VERSION
from .editorial_quality import editorial_severity
from .models import ContentVerification, Post, WebsiteVerification
from .permissions import IsPortalAdmin
from .public_content import public_post_filter
from .staff_dashboard import PrivateStaffView, current_staff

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



def website_check_key(group, label):
    return slugify("{}-{}".format(group, label))[:180]


def website_checks():
    history = defaultdict(list)
    for record in WebsiteVerification.objects.order_by("-id").iterator(chunk_size=250):
        if len(history[record.check_key]) < 10:
            history[record.check_key].append(record)
    latest = {key: records[0] for key, records in history.items()}
    rows = []
    for group, labels in WEBSITE_CHECKS.items():
        for label in labels:
            key = website_check_key(group, label)
            record = latest.get(key)
            rows.append({
                "key": key, "group": group, "label": label,
                "status": record.decision if record else "not_verified",
                "evidence": record.reason if record else "Manual production verification required.",
                "source_url": record.source_url if record else "",
                "reviewer_auth_id": record.reviewer_auth_id if record else "",
                "verified_at": record.created_at.isoformat() if record else None,
                "history": [{
                    "decision": entry.decision, "reason": entry.reason,
                    "source_url": entry.source_url, "reviewer_auth_id": entry.reviewer_auth_id,
                    "created_at": entry.created_at.isoformat(),
                } for entry in history.get(key, [])],
            })
    return rows


class WebsiteReadinessVerification(PrivateStaffView):
    """Admin-only append-only evidence workflow for site-wide readiness checks."""

    def get(self, request):
        if not IsPortalAdmin().has_permission(request, self):
            raise PermissionDenied("Administrator access is required.")
        return Response({"website_checks": website_checks(), "decisions": [
            "verified", "correction_required", "unable_to_verify", "not_applicable"
        ]})

    def post(self, request):
        if not IsPortalAdmin().has_permission(request, self):
            raise PermissionDenied("Administrator access is required.")
        key = str(request.data.get("key", "")).strip()
        decision = str(request.data.get("decision", "")).strip()
        source_url = str(request.data.get("source_url", "")).strip()
        reason = str(request.data.get("reason", "")).strip()
        allowed = {"verified", "correction_required", "unable_to_verify", "not_applicable"}
        check = next((item for item in website_checks() if item["key"] == key), None)
        if not check:
            return Response({"detail": "Unknown website check."}, status=400)
        if decision not in allowed:
            return Response({"detail": "Invalid verification decision."}, status=400)
        if not reason or len(reason) > 2000:
            return Response({"detail": "A reason of 1–2000 characters is required."}, status=400)
        if decision == "verified" and not source_url:
            return Response({"detail": "Evidence URL is required for a verified website check."}, status=400)
        if len(source_url) > 1000:
            return Response({"detail": "Evidence URL must be a valid HTTP(S) URL."}, status=400)
        if source_url:
            try:
                URLValidator(schemes=["http", "https"])(source_url)
            except DjangoValidationError:
                return Response({"detail": "Evidence URL must be a valid HTTP(S) URL."}, status=400)
        record = WebsiteVerification.objects.create(
            check_key=key, group=check["group"], label=check["label"],
            decision=decision, source_url=source_url, reason=reason,
            reviewer_auth_id=str(getattr(request.user, "auth_user_id", "") or getattr(request.user, "id", "admin")),
        )
        return Response({"id": record.pk, "key": key, "status": decision,
                         "verified_at": record.created_at.isoformat()}, status=201)


def post_readiness(row, freshness, resolved=(), manual_checks=None):
    flags = (row or {}).get("issues") or ""
    flags = flags.split(" | ") if isinstance(flags, str) else flags
    findings = []
    for flag in flags:
        if not flag:
            continue
        priority = editorial_severity(flag)
        if priority is not None:
            findings.append({"issue": flag, "priority": priority, "status": "resolved_manually" if flag in resolved else "review_required"})
    advice = (row or {}).get("editorial_notes") or ""
    advice = advice.split(" | ") if isinstance(advice, str) else advice
    return {
        "advisory_observations": [note for note in advice if note],
        "status": "not_checked" if not row else "stale" if freshness == "stale"
                  else "review_required" if any(item["status"] == "review_required" for item in findings) else "manual_review_required",
        "findings": findings,
        "manual_checks": manual_checks or [],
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
        affected = set(snapshot.get("affected_post_ids", []))
        # Latest decision wins, including a subsequent rejection of an exception.
        latest = {}
        for record in ContentVerification.objects.filter(post_id__in=posts.values("pk")).order_by("-id").iterator(chunk_size=500):
            latest.setdefault(record.post_id, {}).setdefault(record.finding, record)
        from .incremental_audit import current_results, score_summary
        indexed = current_results(posts.values("pk")) if admin else {}
        results = []
        post_revisions = {}
        for post in posts.select_related("category").only("id", "slug", "title_en", "category__slug", "updated_at").order_by("id"):
            post_revisions[post.pk] = post.updated_at
            row = rows.get(post.pk)
            if row and not admin:
                row = staff_safe_row(row)
            freshness = "stale" if row and (not checked or post.pk in affected or post.updated_at > checked or snapshot.get("audit_version") != AUDIT_VERSION) else "current"
            resolved = {finding for finding, record in latest.get(post.pk, {}).items()
                        if row and local_evidence_current(post.updated_at, checked, snapshot.get("audit_version")) and resolves_finding(record, post.updated_at)}
            bounded = indexed.get(post.pk) if not row or freshness == "stale" else None
            manual_status, current_manual = manual_check_state(post, latest)
            manual_checks = []
            for item in manual_checklist_for(post):
                record = current_manual.get(item)
                previous = latest.get(post.pk, {}).get(item)
                manual_checks.append({
                    "item": item,
                    "status": record.decision if record else ("stale" if previous else "pending"),
                    "reason": record.reason if record else "",
                    "source_url": record.source_url if record else "",
                })
            results.append({"incremental_summary": score_summary(bounded) if bounded else None,
                            "post_id": post.pk, "slug": post.slug, "title": post.title_en,
                            "category": post.category.slug, "manual_status": manual_status,
                            **post_readiness(row, freshness, resolved, manual_checks)})
        manual_counts = Counter(row["manual_status"] for row in results)
        manual_verified_items = sum(
            1 for post_id, records in latest.items()
            for finding, record in records.items()
            if finding in MANUAL_CHECKLIST
            and record.post_revision == post_revisions.get(post_id)
            and record.audit_version == AUDIT_VERSION
            and record.decision in {"verified", "not_applicable"}
        )
        return Response({"checked_at": snapshot.get("checked_at"), "audit_version": snapshot.get("audit_version"), "policies": POLICIES,
                         "website_checks": website_checks() if admin else [],
                         "summary": dict(Counter(row["status"] for row in results)),
                         "manual_counts": dict(manual_counts), "manual_verified_items": manual_verified_items,
                         "posts": results, "limitations": "Manual review only; no automatic audit or approval guarantee."})
