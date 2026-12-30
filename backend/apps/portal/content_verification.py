"""Administrator-recorded evidence; never edits posts or automated scores."""
from collections import Counter

from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import URLValidator
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .admin_content_audit import saved_report, snapshot_stale
from .duplicate_content import AUDIT_VERSION
from .editorial_quality import editorial_priority, editorial_severity
from .models import ContentVerification, Post
from .permissions import IsPortalAdmin
from .public_content import public_post_filter
from .staff_dashboard import PrivateStaffView

DECISIONS = frozenset(("verified", "not_specified", "not_applicable", "correction_required", "unable_to_verify", "context_confirmed"))
RESOLVED = frozenset(("not_specified", "not_applicable", "context_confirmed"))
# Only missing-information advisories may be resolved without changing content.
RESOLVABLE_PREFIXES = ("Review missing ", "Review application closing date",
                       "Review recruitment advertisement number", "Review age eligibility",
                       "Review scheme required documents")

CATEGORY_MANUAL_CHECKLISTS = {
    "job": (
        "Original, useful explanation beyond the recruitment notice",
        "Official recruitment notification and application links open and match the current notice",
        "Eligibility, vacancies, fees, age limits and deadlines match the authority",
        "Application steps and required documents are clear and accurate",
        "English, Marathi and Hindi preserve the same facts where translations are provided",
        "Content is original, fact-checked and free of invented claims or generic filler",
        "The page has a distinct practical purpose and gives readers useful next steps",
        "Rendered page is complete, readable, accessible and has the correct canonical/indexing policy",
    ),
    "scheme": (
        "Scheme purpose, benefits and current availability are explained accurately",
        "Eligibility and exclusions match the current official scheme rules",
        "Required documents, fees and application steps are accurate and practical",
        "Official scheme portal and referenced documents open and match the information",
        "English, Marathi and Hindi preserve the same facts where translations are provided",
        "Content is original, useful and gives readers clear next steps",
        "Rendered page is complete, readable and accessible",
    ),
    "exam": (
        "Exam purpose, conducting authority and selection process are accurate",
        "Eligibility, syllabus, fees and important dates match the current notice",
        "Official notification and application links open and match the exam",
        "Application or exam-preparation steps are clear and useful",
        "English, Marathi and Hindi preserve the same facts where translations are provided",
        "Content is original, fact-checked and free of invented claims",
        "Rendered page is complete, readable and accessible",
    ),
    "admit-card": (
        "Admit-card release status and exam details are accurate",
        "Official admit-card download link opens the correct authority page",
        "Login details and download steps are clear and accurate",
        "Exam-day instructions and relevant dates match the official notice",
        "Rendered page is complete, readable and accessible",
    ),
    "result": (
        "Result status and related exam details are accurate",
        "Official result link opens the correct authority page",
        "Result-check steps and required login details are clear and accurate",
        "Published dates and follow-up instructions match the official notice",
        "Rendered page is complete, readable and accessible",
    ),
    "guide": (
        "Guide gives original, accurate and practical step-by-step instructions",
        "Referenced official links and documents work and support the instructions",
        "Screens, examples and requirements match the current process",
        "English, Marathi and Hindi preserve the same facts where translations are provided",
        "The page is readable, accessible and useful on mobile",
    ),
    "tool": (
        "Tool opens and completes its main task without errors",
        "Inputs, calculations or generated outputs are correct for representative cases",
        "Instructions, limitations and result explanations are clear",
        "Tool is usable on mobile and keyboard-accessible",
    ),
    "video": (
        "Video opens and plays successfully",
        "Video content is relevant to the post title and stated topic",
        "Description explains what viewers will learn and adds useful context",
        "Page is readable and usable on mobile; referenced resources work",
    ),
}
CATEGORY_ALIASES = {
    "jobs": "job", "schemes": "scheme", "exams": "exam",
    "admit_card": "admit-card", "admit_cards": "admit-card", "admit-cards": "admit-card",
    "results": "result", "guides": "guide", "tools": "tool", "videos": "video",
}
DEFAULT_MANUAL_CHECKLIST = (
    "Content is original, accurate and useful beyond a copied notice",
    "Claims and referenced information are fact-checked",
    "Referenced links work where applicable",
    "Translations preserve the same facts where provided",
    "Rendered page is complete, readable and accessible",
)
MANUAL_CHECKLIST = tuple(dict.fromkeys(
    item for checklist in CATEGORY_MANUAL_CHECKLISTS.values() for item in checklist
))
MANUAL_PASS_DECISIONS = frozenset(("verified", "not_applicable"))
MANUAL_DECISIONS = frozenset(("verified", "not_applicable", "correction_required", "unable_to_verify"))
MANUAL_SOURCE_REQUIRED_CHECKS = frozenset(
    item for category, checklist in CATEGORY_MANUAL_CHECKLISTS.items()
    if category not in {"tool", "video"}
    for item in checklist if any(term in item.lower() for term in (
        "official", "eligibility", "vacancies", "fees", "age limits", "deadlines",
        "documents", "dates", "authority", "scheme rules", "requirements",
    ))
)
NO_OFFICIAL_SOURCE_CATEGORIES = frozenset(("tool", "tools", "video", "videos"))


def manual_checklist_for(post):
    slug = (getattr(getattr(post, "category", None), "slug", "") or "").strip().lower()
    category = CATEGORY_ALIASES.get(slug, slug)
    return CATEGORY_MANUAL_CHECKLISTS.get(category, DEFAULT_MANUAL_CHECKLIST)


def source_required_for_verification(post, finding):
    category_slug = (getattr(getattr(post, "category", None), "slug", "") or "").strip().lower()
    if category_slug in NO_OFFICIAL_SOURCE_CATEGORIES:
        return False
    if finding in MANUAL_CHECKLIST:
        return finding in MANUAL_SOURCE_REQUIRED_CHECKS
    normalized = finding.lower()
    source_dependent_terms = (
        "official link", "official source", "source url", "pdf", "eligibility",
        "vacanc", "fee", "deadline", "closing date", "age", "authority",
        "notification", "advertisement number", "required documents",
    )
    return any(term in normalized for term in source_dependent_terms)


def manual_check_state(post, latest):
    checklist = manual_checklist_for(post)
    entries = latest.get(post.pk, {})
    current = {name: record for name, record in entries.items()
               if record.post_revision == post.updated_at and record.audit_version == AUDIT_VERSION}
    stale = bool(entries) and not current
    if any(record.decision == "correction_required" for record in current.values()):
        status = "Failed"
    elif all(name in current and current[name].decision in MANUAL_PASS_DECISIONS
             for name in checklist):
        status = "Passed"
    elif current:
        status = "In Progress"
    elif stale:
        status = "Needs Recheck"
    else:
        status = "Pending"
    return status, current


def finding_list(row):
    value = (row or {}).get("issues") or ""
    return list(dict.fromkeys(item.strip() for item in value.split(" | ") if item.strip()))


def verification_state(record, revision):
    return "current" if record.post_revision == revision and record.audit_version == AUDIT_VERSION else "stale"


def serialize_record(record, revision):
    return {"id": record.pk, "finding": record.finding, "decision": record.decision,
            "source_url": record.source_url, "reason": record.reason,
            "reviewer_auth_id": record.reviewer_auth_id, "created_at": record.created_at,
            "state": verification_state(record, revision)}


def resolves_finding(record, revision):
    return (record.decision in RESOLVED and verification_state(record, revision) == "current"
            and eligible_exception(record.finding))


def eligible_exception(finding):
    return editorial_severity(finding) == "review" and finding.startswith(RESOLVABLE_PREFIXES)


def local_evidence_current(revision, checked_at, version):
    """Neighbour changes cannot invalidate a same-revision local factual exception."""
    from django.utils import timezone
    from django.utils.dateparse import parse_datetime
    try:
        checked = parse_datetime(checked_at) if isinstance(checked_at, str) else checked_at
        if checked and timezone.is_naive(checked):
            checked = timezone.make_aware(checked)
        return bool(checked and revision and revision <= checked and version == AUDIT_VERSION)
    except (TypeError, ValueError):
        return False


def unchanged_factual_document(before, after):
    """Only explicitly non-factual SEO tags may differ; unknown fields fail closed."""
    from .content_versions import same_snapshot
    return same_snapshot({k: v for k, v in before.items() if k != "meta_keywords"},
                         {k: v for k, v in after.items() if k != "meta_keywords"})


def carry_tag_only_verification(post, previous_revision, before, after):
    """Append derived decisions, preserving original reviewer and source.

    Caller holds the post lock and supplies actual before/after live documents.
    Never carry from a draft, older revision, or a superseded decision.
    """
    if post.updated_at == previous_revision or not unchanged_factual_document(before, after):
        return
    carry_known_tag_revisions({post.pk: (previous_revision, post.updated_at)})


def carry_known_tag_revisions(revisions):
    """Only for locked, explicitly tag-only mutations; latest decision wins."""
    if not revisions:
        return
    latest = {}
    for record in ContentVerification.objects.filter(post_id__in=revisions).order_by("-id").iterator(chunk_size=500):
        latest.setdefault((record.post_id, record.finding), record)
    copies = []
    for record in latest.values():
        previous, current = revisions[record.post_id]
        if previous != current and resolves_finding(record, previous):
            copies.append(ContentVerification(
                post_id=record.post_id, finding=record.finding, decision=record.decision,
                source_url=record.source_url, reason=record.reason,
                reviewer_auth_id=record.reviewer_auth_id,
                post_revision=current, audit_version=AUDIT_VERSION))
    ContentVerification.objects.bulk_create(copies, batch_size=500)


def decorate_catalogue(report):
    """Overlay current manual dispositions without rewriting automated evidence."""
    if not report:
        return report
    ids = [row["post_id"] for row in report.get("rows", [])]
    posts = {post.pk: post for post in Post.objects.filter(public_post_filter(), category__is_active=True, pk__in=ids).only("id", "updated_at")}
    current_posts = {post.pk: post for post in Post.objects.filter(
        public_post_filter(), category__is_active=True).only("id", "updated_at")}
    latest = {}
    for record in ContentVerification.objects.filter(post_id__in=current_posts).order_by("-id").iterator(chunk_size=500):
        latest.setdefault(record.post_id, {}).setdefault(record.finding, record)
    from .incremental_audit import current_results, score_summary
    indexed = current_results(ids)
    rows = []
    for row in report.get("rows", []):
        post = posts.get(row["post_id"])
        findings = [item for item in finding_list(row) if editorial_severity(item) is not None]
        fresh = post is not None and not snapshot_stale(post, report)
        local_current = post is not None and local_evidence_current(post.updated_at, report.get("checked_at"), report.get("audit_version"))
        resolved = [item for item in findings if local_current and item in latest.get(post.pk, {})
                    and resolves_finding(latest[post.pk][item], post.updated_at)]
        remaining = [item for item in findings if item not in resolved]
        # Priority and freshness are separate dimensions. A stale row must not
        # erase its saved High/Review classification from the overview; it only
        # means the saved finding needs a fresh catalogue check.
        status = ("Resolved manually" if resolved and not remaining else editorial_priority(remaining))
        freshness = "Current" if fresh else "Stale"
        bounded = indexed.get(row["post_id"]) if not fresh else None
        manual_status, _ = manual_check_state(post, latest) if post is not None else ("Pending", {})
        rows.append({**row, "incremental_summary": score_summary(bounded) if bounded else None,
                     "review_status": status, "freshness_status": freshness,
                     "manual_status": manual_status,
                     "resolved_findings": resolved, "unresolved_findings": remaining})
    current_ids = set(current_posts)
    snapshot_ids = {row["post_id"] for row in report.get("rows", [])}
    manual_counts = Counter(manual_check_state(post, latest)[0] for post in current_posts.values())
    return {**report, "rows": rows, "manual_counts": dict(manual_counts),
            "review_counts": dict(Counter(row["review_status"] for row in rows)),
            "freshness_counts": dict(Counter(row["freshness_status"] for row in rows)),
            "current_published_posts": len(current_ids),
            "not_checked_posts": len(current_ids - snapshot_ids)}


class ContentVerificationView(PrivateStaffView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request, post_id):
        post = get_object_or_404(Post.objects.filter(public_post_filter(), category__is_active=True), pk=post_id)
        report = saved_report() or {}
        row = next((item for item in report.get("rows", []) if item["post_id"] == post.pk), None)
        history = list(post.content_verifications.order_by("-id")[:200])
        latest = {}
        for record in history:
            latest.setdefault(record.finding, record)
        manual_checks = []
        checklist = manual_checklist_for(post)
        for item in checklist:
            record = latest.get(item)
            current = bool(record and record.post_revision == post.updated_at and record.audit_version == AUDIT_VERSION)
            manual_checks.append({"item": item, "status": record.decision if current else ("stale" if record else "pending"),
                                  "reason": record.reason if current else "", "source_url": record.source_url if current else "",
                                  "created_at": record.created_at if current else None})
        return Response({"revision": post.updated_at.isoformat(), "findings": finding_list(row),
                         "exception_findings": [item for item in finding_list(row) if eligible_exception(item)],
                         "checklist": list(checklist), "manual_checks": manual_checks,
                         "manual_status": manual_check_state(post, {post.pk: latest})[0],
                         "can_record": bool(row and not snapshot_stale(post, report)),
                         "history": [serialize_record(item, post.updated_at) for item in history]})

    @transaction.atomic
    def post(self, request, post_id):
        post = get_object_or_404(Post.objects.select_for_update().filter(public_post_filter(), category__is_active=True), pk=post_id)
        data = request.data
        if not isinstance(data, dict) or set(data) != {"revision", "finding", "decision", "source_url", "reason"}:
            raise ValidationError("Invalid verification request.")
        if any(not isinstance(value, str) for value in data.values()):
            raise ValidationError("Verification fields must be text.")
        if data["revision"] != post.updated_at.isoformat():
            raise ValidationError("Post revision changed. Reload and recheck.")
        report = saved_report() or {}
        row = next((item for item in report.get("rows", []) if item["post_id"] == post.pk), None)
        if not row or snapshot_stale(post, report):
            raise ValidationError("Refresh the published catalogue before recording verification.")
        finding, decision = data["finding"], data["decision"]
        source, reason = data["source_url"].strip(), data["reason"].strip()
        is_manual_check = finding in MANUAL_CHECKLIST
        if (not is_manual_check and finding not in finding_list(row)) or decision not in DECISIONS or not reason or len(reason) > 2000:
            raise ValidationError("Select an existing audit finding or manual checklist item, valid decision and reason (maximum 2000 characters).")
        if is_manual_check and decision not in MANUAL_DECISIONS:
            raise ValidationError("Manual checklist decisions must be verified, not applicable, correction required or unable to verify.")
        if decision in RESOLVED and not is_manual_check and not eligible_exception(finding):
            raise ValidationError("This finding requires correction, not a missing-information exception.")
        if (
            (decision == "verified" or (not is_manual_check and decision in RESOLVED))
            and source_required_for_verification(post, finding)
            and not source
        ):
            raise ValidationError("An official source URL is required for this verification item.")
        if source:
            try:
                if len(source) > 1000:
                    raise DjangoValidationError("URL too long.")
                URLValidator(schemes=["https", "http"])(source)
            except DjangoValidationError as exc:
                raise ValidationError("Enter a valid source URL.") from exc
        record = ContentVerification.objects.create(post=post, finding=finding, decision=decision,
                    source_url=source, reason=reason, reviewer_auth_id=str(request.user.id),
                    post_revision=post.updated_at, audit_version=AUDIT_VERSION)
        return Response(serialize_record(record, post.updated_at), status=201)
