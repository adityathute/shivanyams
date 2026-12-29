"""Internal editorial triage score, not a Google score or verification percentage."""


def content_audit_score(row):
    if not row or row.get("priority") not in ("High", "Review", "No flags"):
        return None
    issues = row.get("issues") or []
    if isinstance(issues, str):
        issues = issues.split(" | ")
    flags = {issue.strip() for issue in issues if isinstance(issue, str) and issue.strip()}
    # Five points per distinct audit finding. High-priority rows cannot look green.
    cap = {"High": 59, "Review": 95, "No flags": 100}[row["priority"]]
    return max(0, min(cap, 100 - 5 * len(flags)))


def content_audit_summary(row):
    return {"score": content_audit_score(row), "priority": row["priority"]}


def saved_score_index():
    """Read the saved compact index, including legacy snapshots; never re-audit."""
    from .duplicate_content import AUDIT_VERSION
    from .models import SeoMeasurement

    measurements = SeoMeasurement.objects.filter(origin="internal:content-audit:v1", service="content-audit")
    snapshot = measurements.values_list("latest__scores", "latest__checked_at", "latest__audit_version").first()
    scores, checked_at, version = snapshot if snapshot else (None, None, None)
    if scores is None:
        report = measurements.values_list("latest", flat=True).first() or {}
        scores = {str(row["post_id"]): content_audit_summary(row) for row in report.get("rows", [])}
    if version != AUDIT_VERSION:
        scores = {key: {**value, "stale": True} for key, value in scores.items()}
    return scores, checked_at
