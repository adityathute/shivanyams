"""Opt-in, bounded PDF collection from registered notice URLs only."""

import hashlib
import re
from http.client import HTTPException
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlsplit, urlunsplit
from urllib.request import ProxyHandler, Request, build_opener

from django.db import transaction
from django.utils import timezone

from apps.portal.data.notification_sources import SOURCES
from apps.portal.models import ContentNotification
from apps.portal.notification_discovery import NoRedirect, source_document_link
from apps.portal.notification_pdf import MAX_PDF_BYTES, ExtractionError, extract_pdf

MAX_BATCH = 3
DOWNLOAD_TIMEOUT = 10


def request_url(url):
    """Encode path and query for transport only; preserve stored notice identity."""
    parts = urlsplit(url)
    if any(ord(char) < 32 or ord(char) == 127 for char in url):
        raise ExtractionError("Invalid URL control character")
    if re.search(r"%(?![0-9a-fA-F]{2})", parts.path + parts.query):
        raise ExtractionError("Invalid percent escape in document URL")
    return urlunsplit((
        parts.scheme, parts.netloc,
        quote(parts.path, safe="/%:@!$&'()*+,;=-._~"),
        quote(parts.query, safe="/%?:@!$&'()*+,;=-._~"), "",
    ))


def download_pdf(source_key, url):
    source = next((item for item in SOURCES if item.key == source_key), None)
    if source is None or source_document_link(source, url) != url:
        raise ExtractionError("URL not approved for registered source")
    opener = build_opener(ProxyHandler({}), NoRedirect())
    request = Request(request_url(url), headers={
        "User-Agent": "ShivanyaMS/1.0 (manual PDF processing)",
        "Accept": "application/pdf, application/octet-stream",
        "Accept-Encoding": "identity",
    })
    with opener.open(request, timeout=DOWNLOAD_TIMEOUT) as response:
        if response.headers.get_content_type() not in {"application/pdf", "application/octet-stream"}:
            raise ExtractionError("Unexpected document content type")
        if response.headers.get("Content-Encoding", "identity").lower() != "identity":
            raise ExtractionError("Unsupported document encoding")
        data = response.read(MAX_PDF_BYTES + 1)
    if len(data) > MAX_PDF_BYTES or not data.startswith(b"%PDF-"):
        raise ExtractionError("Invalid PDF signature or size")
    return data


def process_document(notice_id, downloader=download_pdf, extractor=extract_pdf):
    notice = ContentNotification.objects.get(pk=notice_id, document_type="pdf")
    checked_at = timezone.now()
    try:
        data = downloader(notice.source_key, notice.source_url)
        digest = hashlib.sha256(data).hexdigest()
        if digest == notice.pdf_sha256 and notice.pdf_evidence:
            evidence = notice.pdf_evidence
        else:
            with TemporaryDirectory(prefix="shivanya-notice-") as directory:
                path = Path(directory) / "notice.pdf"
                path.write_bytes(data)
                evidence = extractor(path)
            if evidence.get("sha256") != digest:
                raise ExtractionError("Extraction fingerprint mismatch")
    except (URLError, OSError, ValueError, HTTPException) as exc:
        unavailable = isinstance(exc, HTTPError) and exc.code in (404, 410)
        status = "unavailable" if unavailable else "failed"
        ContentNotification.objects.filter(pk=notice_id, source_url=notice.source_url).update(
            pdf_checked_at=checked_at, pdf_error=str(exc)[:200],
        )
        return {"id": notice_id, "status": status, "error": str(exc)[:200]}

    with transaction.atomic():
        row = ContentNotification.objects.select_for_update().get(pk=notice_id)
        if row.source_url != notice.source_url or row.document_type != "pdf":
            return {"id": notice_id, "status": "stale"}
        unchanged = row.pdf_sha256 == digest and bool(row.pdf_evidence)
        changed = bool(row.pdf_sha256 and row.pdf_sha256 != digest)
        duplicate = ContentNotification.objects.filter(pdf_sha256=digest).exclude(pk=row.pk).exists()
        updates = {"pdf_checked_at": checked_at, "pdf_error": "", "pdf_sha256": digest,
                   "pdf_evidence": evidence}
        if changed:
            updates.update(
                pdf_previous_sha256=row.pdf_sha256, pdf_changed_at=timezone.now(),
                status=ContentNotification.Status.PENDING, reviewed_at=None,
                reviewed_by_auth_id="", updated_at=timezone.now(),
            )
        ContentNotification.objects.filter(pk=row.pk).update(**updates)
    return {"id": notice_id, "status": "changed" if changed else ("unchanged" if unchanged else "processed"),
            "sha256": digest, "duplicate_document": duplicate,
            "page_count": evidence["page_count"], "manual_review_required": True}
