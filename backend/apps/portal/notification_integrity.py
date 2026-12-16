"""Review-time identity checks and bounded evidence retention."""

import hashlib
import json
from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from apps.portal.data.notification_sources import SOURCES
from apps.portal.models import ContentNotification
from apps.portal.notification_catalogue import load_duplicate_index
from apps.portal.notification_discovery import source_document_link

MAX_EVIDENCE_AGE_HOURS = 24
RETENTION_DAYS = 90
MAX_CLEANUP_ROWS = 100


def notice_revision(notice):
    payload = [notice.pk, notice.source_key, notice.source_url, notice.title,
               notice.possible_categories, notice.pdf_sha256, notice.amendment_signals]
    return hashlib.sha256(json.dumps(payload, ensure_ascii=True).encode()).hexdigest()


def verify_notice(notice, category, now=None):
    source = next((row for row in SOURCES if row.key == notice.source_key), None)
    if (source is None or category not in source.categories
            or category not in notice.possible_categories
            or source_document_link(source, notice.source_url) != notice.source_url):
        raise ValueError("Notice source or category no longer approved")
    now = now or timezone.now()
    if (notice.pdf_error or not notice.pdf_checked_at
            or notice.pdf_checked_at < now - timedelta(hours=MAX_EVIDENCE_AGE_HOURS)):
        raise ValueError("Refresh official PDF before generation or review")
    return notice_revision(notice)


def check_post_matches(notice, category, target_id=None, title="", slug=""):
    index = load_duplicate_index()
    matches = index.match(category=category, title=notice.title, url=notice.source_url, slug=slug)
    if title:
        for match in index.match(category=category, title=title):
            if not any(row["post_id"] == match["post_id"] for row in matches):
                matches.append(match)
    candidates = {row["post_id"] for row in matches if row["same_category"]}
    if target_id is None and candidates:
        raise ValueError("Possible existing post; select and review an explicit update target")
    if target_id is not None and candidates != {target_id}:
        raise ValueError("Update identity is unmatched or ambiguous; use manual import review")
    return matches


def verify_package_revision(notice, package):
    review = package.get("review", {})
    category = package["document"]["category"]
    revision = verify_notice(notice, category)
    if (review.get("notice_id") != notice.pk or review.get("pdf_sha256") != notice.pdf_sha256
            or review.get("notice_revision") != revision):
        raise ValueError("Generated package is stale; regenerate or review manually")
    if not notice.pdf_evidence:
        raise ValueError("PDF evidence unavailable; refresh before review")
    return revision


def retention_candidates(now=None):
    cutoff = (now or timezone.now()) - timedelta(days=RETENTION_DAYS)
    return ContentNotification.objects.filter(
        status__in=(ContentNotification.Status.REVIEWED, ContentNotification.Status.DISMISSED),
        reviewed_at__lt=cutoff, last_seen_at__lt=cutoff, pdf_checked_at__lt=cutoff,
    ).exclude(pdf_evidence={})


def prune_evidence(apply=False):
    """Never delete notices, fingerprints, pending evidence or posts."""
    with transaction.atomic():
        rows = retention_candidates().order_by("pk")
        if apply:
            rows = rows.select_for_update(skip_locked=True)
        ids = list(rows.values_list("pk", flat=True)[:MAX_CLEANUP_ROWS])
        if apply:
            retention_candidates().filter(pk__in=ids).update(pdf_evidence={})
    return {"eligible_in_batch": len(ids), "ids": ids, "applied": apply,
            "retention_days": RETENTION_DAYS, "max_batch": MAX_CLEANUP_ROWS}
