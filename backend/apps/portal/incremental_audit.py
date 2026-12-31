"""Persistent bounded individual comparison; never overwrite the full audit."""
from django.db.models import F, Q
from django.utils import timezone

from .content_audit_score import content_audit_score
from .content_index import (
    INDEX_VERSION,
    compare_document,
    obsolete_index,
    pending_index,
    published,
)
from .duplicate_content import AUDIT_VERSION, comparison_findings
from .editorial_quality import editorial_priority
from .models import ContentComparisonInvalidation, ContentIncrementalAudit

RESULT_VERSION = 2


def calculate(post, pending=None, signature_cache=None):
    from .management.commands.audit_published_content import (
        audit_post_document,
        audit_rows,
    )
    started = timezone.now()
    data = audit_post_document(post)
    if pending:
        data.update(pending.payload)
    row = audit_rows([(post.pk, post.category.slug, data)])[0]
    comparison = compare_document(post.category.slug, data, post.pk, signature_cache=signature_cache)
    issues = [item for item in row["issues"].split(" | ") if item]
    kinds = set()
    if comparison["exact_flags"]["narrative"]:
        kinds.add("exact narrative")
    if comparison["near_narrative_found"]:
        kinds.add("near narrative")
    issues.extend(comparison_findings(kinds, comparison["repeated_passages"],
                                      comparison["shared_words"], comparison["shared_percentages"]))
    row["repeated_passages"] = comparison["repeated_passages"]
    for lang, percentage in comparison["shared_percentages"].items():
        row["shared_narrative_pct_" + lang] = percentage
    row.update(issues=" | ".join(issues), priority=editorial_priority(issues))
    row["audit_score"] = content_audit_score(row)
    return {"result_version": RESULT_VERSION, "row": row, "checked_at": started.isoformat(), "indexed_comparison": comparison,
            "snapshot": False, "limitations": "Bounded indexed score, not full catalogue evidence; bounded candidate selection and other catalogue checks may differ."}


def refresh_post(post, signature_cache=None):
    from django.db import transaction

    from .models import Post
    # Capture before comparison; concurrent changes after this stamp remain stale.
    started = timezone.now()
    result = calculate(post, signature_cache=signature_cache)
    with transaction.atomic():
        locked = Post.objects.select_for_update().filter(pk=post.pk, updated_at=post.updated_at).first()
        if locked is None:
            return result
        if not published().filter(pk=post.pk).exists():
            return result
        if ContentComparisonInvalidation.objects.filter(post_id=post.pk, changed_at__gt=started).exists():
            return result
        existing = ContentIncrementalAudit.objects.filter(post_id=post.pk, checked_at__gt=started).exists()
        if not existing:
            ContentIncrementalAudit.objects.update_or_create(post_id=post.pk, defaults={
                "revision": post.updated_at, "checked_at": started, "index_version": INDEX_VERSION,
                "audit_version": AUDIT_VERSION, "result": result})
    return result


def pending_posts():
    return published().filter(
        Q(contentincrementalaudit__isnull=True) |
        Q(contentincrementalaudit__result__result_version__isnull=True) |
        ~Q(contentincrementalaudit__result__result_version=RESULT_VERSION) |
        ~Q(contentincrementalaudit__result__indexed_comparison__coverage_complete=True) |
        ~Q(contentincrementalaudit__revision=F("updated_at")) |
        ~Q(contentincrementalaudit__index_version=INDEX_VERSION) |
        ~Q(contentincrementalaudit__audit_version=AUDIT_VERSION) |
        Q(contentcomparisoninvalidation__changed_at__gt=F("contentincrementalaudit__checked_at"))
    ).order_by("pk")


def current_results(post_ids):
    """Batch read only revision-current, non-invalidated bounded evidence."""
    if pending_index().exists() or obsolete_index().exists():
        return {}
    records = ContentIncrementalAudit.objects.filter(
        post_id__in=post_ids, revision=F("post__updated_at"),
        index_version=INDEX_VERSION, audit_version=AUDIT_VERSION,
    ).filter(post_id__in=published().values("pk")
    ).filter(Q(post__contentcomparisoninvalidation__isnull=True) |
             Q(post__contentcomparisoninvalidation__changed_at__lte=F("checked_at")))
    return {record.post_id: record.result for record in records.iterator(chunk_size=100)
            if record.result.get("result_version") == RESULT_VERSION and record.result.get("row") and record.result.get("indexed_comparison", {}).get("coverage_complete")}


def score_summary(result):
    row = result["row"]
    return {"score": content_audit_score(row), "priority": row["priority"],
            "checked_at": result["checked_at"], "scope": "indexed", "stale": False,
            "document_only": False}
