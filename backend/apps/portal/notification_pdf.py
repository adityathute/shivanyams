# File Location: shivanyams/backend/apps/portal/notification_pdf.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: f06de449331710de887980db798797bf7902a8a8
# Cleanup Status: Cleanup Pending
# Cleanup Info: Manual local PDF evidence extraction; deployment tooling review pending. UI/SDK/CSS: 0.
"""Extract evidence from a manually supplied PDF; never fetch URLs or infer facts."""

import hashlib
import os
import re
import shutil
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

MAX_PDF_BYTES = 10 * 1024 * 1024
MAX_PAGES = 50
MAX_TEXT_BYTES = 1024 * 1024
TIMEOUT = 20


class ExtractionError(ValueError):
    """A document or extraction prerequisite failed validation."""


def run_tool(name, arguments, directory):
    executable = shutil.which(name)
    if not executable:
        raise ExtractionError(f"Required local Poppler utility unavailable: {name}")
    output = directory / "tool-output"
    try:
        with output.open("wb") as stream:
            subprocess.run(
                [executable, *arguments], stdout=stream, stderr=subprocess.DEVNULL,
                cwd=directory, env={**os.environ, "LC_ALL": "C"},
                check=True, timeout=TIMEOUT,
            )
        with output.open("rb") as stream:
            raw = stream.read(MAX_TEXT_BYTES + 1)
        if len(raw) > MAX_TEXT_BYTES:
            raise ExtractionError("Extracted output exceeds limit")
        return raw.decode("utf-8", errors="replace")
    except (OSError, subprocess.SubprocessError) as exc:
        raise ExtractionError(f"{name} failed: {type(exc).__name__}") from exc


def extract_pdf(path, runner=run_tool):
    """Return unverified page evidence from a bounded, private local copy."""
    path = Path(path)
    if not path.is_file() or path.suffix.lower() != ".pdf":
        raise ExtractionError("Select an existing local PDF file")
    with path.open("rb") as stream:
        data = stream.read(MAX_PDF_BYTES + 1)
    if len(data) > MAX_PDF_BYTES or not data.startswith(b"%PDF-"):
        raise ExtractionError("Invalid PDF signature or file exceeds size limit")
    with TemporaryDirectory(prefix="shivanya-pdf-") as temporary:
        directory = Path(temporary)
        (directory / "input.pdf").write_bytes(data)
        info = runner("pdfinfo", ["input.pdf"], directory)
        encrypted = re.search(r"^Encrypted:\s+(\S+)", info, re.MULTILINE)
        if not encrypted or encrypted.group(1).lower() != "no":
            raise ExtractionError("Encrypted PDF or unknown encryption status")
        match = re.search(r"^Pages:\s+(\d+)\s*$", info, re.MULTILINE)
        if not match or not 1 <= int(match.group(1)) <= MAX_PAGES:
            raise ExtractionError("Invalid page count or document exceeds page limit")
        count = int(match.group(1))
        text = runner("pdftotext", ["-enc", "UTF-8", "-layout", "input.pdf", "-"], directory)
        pages = text.split("\f")
        if pages and pages[-1] == "":
            pages.pop()
        if len(pages) != count:
            raise ExtractionError("Extracted page boundaries do not match PDF metadata")
        evidence = [
            {"page": index, "text": value.strip(), "needs_review": not value.strip() or "\ufffd" in value}
            for index, value in enumerate(pages, 1)
        ]
        return {
            "sha256": hashlib.sha256(data).hexdigest(),
            "page_count": count,
            "pages": evidence,
            "status": "manual_review_required",
            "pages_without_text": [page["page"] for page in evidence if not page["text"]],
            "verified": False,
        }
