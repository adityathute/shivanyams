"""Administrator-recorded evidence; never edits posts or automated scores."""
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import URLValidator
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .admin_content_audit import saved_report, snapshot_stale
from .duplicate_content import AUDIT_VERSION
from .editorial_quality import editorial_severity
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


class ContentVerificationView(PrivateStaffView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request, post_id):
        post = get_object_or_404(Post.objects.filter(public_post_filter(), category__is_active=True), pk=post_id)
        report = saved_report() or {}
        row = next((item for item in report.get("rows", []) if item["post_id"] == post.pk), None)
        return Response({"revision": post.updated_at.isoformat(), "findings": finding_list(row),
                         "exception_findings": [item for item in finding_list(row) if eligible_exception(item)],
                         "can_record": bool(row and not snapshot_stale(post, report)),
                         "history": [serialize_record(item, post.updated_at) for item in
                                     post.content_verifications.order_by("-id")[:100]]})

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
        if finding not in finding_list(row) or decision not in DECISIONS or not reason or len(reason) > 2000:
            raise ValidationError("Select an existing finding, valid decision and reason (maximum 2000 characters).")
        if decision in RESOLVED and not eligible_exception(finding):
            raise ValidationError("This finding requires correction, not a missing-information exception.")
        if decision in RESOLVED | {"verified"} and not source:
            raise ValidationError("Source evidence is required.")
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
