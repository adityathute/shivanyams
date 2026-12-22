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
