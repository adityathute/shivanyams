"""Read-only export evidence; never run a catalogue audit during downloads."""
from collections import defaultdict

from django.utils import timezone
from django.utils.dateparse import parse_datetime

from .admin_content_audit import saved_report, staff_safe_row
from .adsense_readiness import POLICIES, post_readiness, website_checks
from .ai_content_instructions import QUALITY_INSTRUCTIONS
from .content_audit_score import content_audit_score
from .content_verification import (
    eligible_exception,
    finding_list,
    local_evidence_current,
    resolves_finding,
    serialize_record,
)
from .duplicate_content import AUDIT_VERSION
from .editorial_quality import (
    MANUAL_EDITORIAL_CHECKS,
    editorial_priority,
    editorial_severity,
)
from .models import ContentVerification
from .post_table_metadata import audit_document

REPORT_INSTRUCTIONS = """Read reports/combined-adsense-readiness.json and reports/combined-issues.json first; prioritize genuine original value and verify Google Publisher Policies. Never treat a score or absence of flags as approval. Then read combined SEO and audit reports and each individual report. Review critical factual errors, low-value or repeated content, missing official sources, dates, eligibility, fees, SEO and all three languages. Reports are advisory, not official evidence. Verify facts independently. For AI-assisted content, remove actual draft artifacts and generic filler; add useful, verified page-specific guidance, never invented experience or facts. Optional SEO advice and title-only similarities are not proof of low value. Keep legitimate separate services and recruitment stages. Stale or missing reports require review; never invent scores or facts. Preserve category and slug, valid structured fields and relationships. Return corrected post JSON only, excluding _reports and all reports/ and schemas/ files. Do not upload private drafts or unauthorized staff data. Run Validate File before import.""" + "\n\n" + QUALITY_INSTRUCTIONS


def fresh_document_reports(category, document, post_id=0):
    """Audit exactly the exported document, without a catalogue scan or writes."""
    from .management.commands.audit_published_content import audit_rows

    data = dict(document)
    data["_saved_canonical"] = True
    checked = timezone.now().isoformat()
    row = audit_rows([(post_id, category, data)])[0]
    languages = ("en", "mr", "hi") if category == "guides" else ("en",)
    seo = {language: audit_document(category, data, language) for language in languages}
    return {
        "seo": {**seo["en"], "status": "current", "checked_at": checked,
                "source": "exported-document checks; no live URL inspection",
                "languages": seo},
        "current_document_audit": {
            "status": "current", "checked_at": checked, "audit_version": AUDIT_VERSION,
            "scope": "exported document only; no cross-post comparison",
            "score": content_audit_score(row), "row": row,
            "manual_checks": [{"label": label, "status": "not_verified"} for label in MANUAL_EDITORIAL_CHECKS],
            "limitations": "No live source, factual or rendered-page verification.",
        },
    }


class ExportReports:
    def __init__(self, staff=False, fresh_document=False, post_ids=None):
        self.staff = staff
        self.fresh_document = fresh_document
        snapshot = saved_report() or {}
        self.checked_at = snapshot.get("checked_at")
        self.audit_version = snapshot.get("audit_version")
        self.affected = set(snapshot.get("affected_post_ids", []))
        self.rows = {row["post_id"]: row for row in snapshot.get("rows", [])}
        from .incremental_audit import current_results
        self.incremental = current_results(post_ids) if post_ids is not None and not staff else None
        self.verifications = None if post_ids is None else defaultdict(dict)
        if self.verifications is not None:
            for record in ContentVerification.objects.filter(post_id__in=post_ids).order_by("-id").iterator(chunk_size=500):
                self.verifications[record.post_id].setdefault(record.finding, record)

    def attach(self, post, payload, pending=False):
        data = dict(payload["post"])
        data["_saved_canonical"] = True
        seo = audit_document(payload["category"], data)
        row = self.rows.get(post.pk) if post.status == "published" and post.is_active else None
        checked = parse_datetime(self.checked_at) if self.checked_at else None
        stale = bool(row and (pending or post.pk in self.affected or not checked or post.updated_at > checked or self.audit_version != AUDIT_VERSION))
        if row:
            row = staff_safe_row(row) if self.staff else row
        payload["_reports"] = {
            "post_id": post.pk,
            "category": payload["category"],
            "slug": data.get("slug"),
            "content_updated_at": post.updated_at.isoformat(),
            "seo": {**seo, "status": "current", "checked_at": timezone.now().isoformat(),
                    "source": "saved-document checks at export; no live URL inspection"},
            "content_audit": {
                "status": "stale" if stale else "current" if row else "not_checked",
                "checked_at": self.checked_at if row else None,
                "audit_version": self.audit_version if row else None,
                "expected_audit_version": AUDIT_VERSION,
                "scope": "saved published catalogue snapshot" if row else "no saved catalogue evidence",
                "export_contains_pending_revision": bool(pending),
                "manual_checks": [{"label": label, "status": "not_verified"} for label in MANUAL_EDITORIAL_CHECKS],
                "limitations": "Non-scoring observations are not confirmed defects. No live source, factual, grammar or rendered-page verification.",
                "score": content_audit_score(row) if row else None,
                "row": row,
                "cross_post_details_restricted": self.staff,
            },
        }
        if not self.staff and not pending:
            from .incremental_audit import current_results
            indexed = (self.incremental if self.incremental is not None else current_results([post.pk])).get(post.pk)
            if indexed:
                payload["_reports"]["content_audit"]["incremental_evidence"] = indexed
        if self.fresh_document or pending:
            payload["_reports"].update(fresh_document_reports(payload["category"], payload["post"], post.pk))
        records = self.verifications.get(post.pk, {}) if self.verifications is not None else {}
        if self.verifications is None:
            for record in ContentVerification.objects.filter(post_id=post.pk).order_by("-id"):
                records.setdefault(record.finding, record)
        findings = [item for item in finding_list(row) if editorial_severity(item) is not None]
        local_current = not pending and local_evidence_current(post.updated_at, self.checked_at, self.audit_version)
        resolved = [item for item in findings if local_current and item in records
                    and resolves_finding(records[item], post.updated_at)]
        remaining = [item for item in findings if item not in resolved]
        evidence = []
        for record in records.values():
            entry = serialize_record(record, post.updated_at)
            # External AI handoffs do not need internal account identifiers.
            entry.pop("reviewer_auth_id", None)
            if pending or not row or (stale and not (local_current and eligible_exception(record.finding))):
                entry["state"] = "stale"
            if self.staff:
                entry.pop("reason", None)
                entry.pop("source_url", None)
            evidence.append(entry)
        verification = {
            "scope": "latest server-recorded decision per finding",
            "resolved_findings": resolved, "unresolved_findings": remaining,
            "decisions": evidence,
            "review_status": "stale" if stale else "not_checked" if not row else
                "resolved_manually" if resolved and not remaining else editorial_priority(remaining),
            "limitations": "Read-only evidence. Imported reports cannot grant verification. Pending revisions are not covered.",
        }
        payload["_reports"]["content_audit"]["verification"] = verification
        if "current_document_audit" in payload["_reports"]:
            local = payload["_reports"]["current_document_audit"]
            local_flags = finding_list(local["row"])
            local["verification"] = {**verification,
                "resolved_findings": [item for item in resolved if item in local_flags],
                "unresolved_findings": [item for item in local_flags if editorial_severity(item) is not None and item not in resolved]}
        payload["_reports"]["adsense_readiness"] = post_readiness(row, payload["_reports"]["content_audit"]["status"], resolved)
        payload["_reports"]["adsense_readiness"]["verification"] = verification
        payload["_reports"]["adsense_readiness"]["checked_at"] = self.checked_at if row else None
        payload["_reports"]["adsense_readiness"]["policies"] = POLICIES
        return payload


def report_entries(documents):
    reports = [document["_reports"] for document in documents if "_reports" in document]
    seo, audit, issues = [], [], defaultdict(list)
    for report in reports:
        identity = {key: report[key] for key in ("post_id", "category", "slug")}
        seo.append({**identity, **report["seo"]})
        audit.append({**identity, **report["content_audit"]})
        flags = (report["content_audit"].get("row") or {}).get("issues", "")
        for issue in set(flags.split(" | ") if isinstance(flags, str) else flags):
            if issue:
                prefix = "Resolved: " if issue in report["content_audit"].get("verification", {}).get("resolved_findings", []) else "Audit: "
                issues[prefix + issue].append(identity)
        advice = (report["content_audit"].get("row") or {}).get("editorial_notes", "") or ""
        for note in set(advice.split(" | ") if isinstance(advice, str) else advice):
            if note:
                issues["Advisory: " + note].append(identity)
        if report["content_audit"]["status"] != "current":
            issues["Coverage: " + report["content_audit"]["status"]].append(identity)
        for row in report["seo"].get("rows", []):
            if row.get("status") in ("warning", "failed"):
                issues["SEO: " + str(row.get("id", ""))].append(identity)
        for finding in report["adsense_readiness"]["findings"]:
            if finding["status"] != "resolved_manually":
                issues["AdSense: " + finding["issue"]].append(identity)
        yield f"reports/individual/{report['post_id']}-report.json", report
    yield "reports/combined-seo-report.json", {"posts": seo}
    yield "reports/combined-audit-report.json", {"expected_audit_version": AUDIT_VERSION, "posts": audit}
    yield "reports/combined-adsense-readiness.json", {"posts": [{**{key: r[key] for key in ("post_id", "category", "slug")}, **r["adsense_readiness"]} for r in reports if "adsense_readiness" in r], "policies": POLICIES, "website_checks": website_checks() if reports and not reports[0]["content_audit"]["cross_post_details_restricted"] else [], "limitations": "Manual verification required; no approval prediction."}
    yield "reports/combined-issues.json", {"issues": [{"issue": key, "kind": "resolved" if key.startswith("Resolved: ") else "advisory" if key.startswith("Advisory: ") else "coverage" if key.startswith("Coverage: ") else "finding", "posts": value} for key, value in sorted(issues.items())]}
    yield "reports/export-summary.json", {"expected_audit_version": AUDIT_VERSION, "total_posts": len(reports), "audit_status": {status: sum(r["content_audit"]["status"] == status for r in reports) for status in ("current", "stale", "not_checked")}}
