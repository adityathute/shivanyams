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

MANUAL_CHECKLIST = (
    "Original, useful explanation beyond the source notice",
    "Official links and PDFs open and match the current notice",
    "Eligibility, vacancies, fees, deadlines and revisions match the authority",
    "English, Marathi and Hindi preserve the same facts where translations are provided",
    "Content is original, fact-checked and free of invented claims or generic filler",
    "The page has a distinct practical purpose and gives readers useful next steps",
    "Rendered page is complete, readable, accessible and has the correct canonical/indexing policy",
    "Tools work as described and videos have useful supporting context where applicable",
)
MANUAL_PASS_DECISIONS = frozenset(("verified", "not_applicable"))
MANUAL_DECISIONS = frozenset(("verified", "not_applicable", "correction_required", "unable_to_verify"))
MANUAL_SOURCE_REQUIRED_CHECKS = frozenset((MANUAL_CHECKLIST[1], MANUAL_CHECKLIST[2]))
NO_OFFICIAL_SOURCE_CATEGORIES = frozenset(("tool", "tools", "video", "videos"))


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
    entries = latest.get(post.pk, {})
    current = {name: record for name, record in entries.items()
               if record.post_revision == post.updated_at and record.audit_version == AUDIT_VERSION}
    stale = bool(entries) and not current
    if any(record.decision == "correction_required" for record in current.values()):
        status = "Failed"
    elif all(name in current and current[name].decision in MANUAL_PASS_DECISIONS
             for name in MANUAL_CHECKLIST):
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
        for item in MANUAL_CHECKLIST:
            record = latest.get(item)
            current = bool(record and record.post_revision == post.updated_at and record.audit_version == AUDIT_VERSION)
            manual_checks.append({"item": item, "status": record.decision if current else ("stale" if record else "pending"),
                                  "reason": record.reason if current else "", "source_url": record.source_url if current else "",
                                  "created_at": record.created_at if current else None})
        return Response({"revision": post.updated_at.isoformat(), "findings": finding_list(row),
                         "exception_findings": [item for item in finding_list(row) if eligible_exception(item)],
                         "checklist": list(MANUAL_CHECKLIST), "manual_checks": manual_checks,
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
        if decision == "verified" and source_required_for_verification(post, finding) and not source:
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
