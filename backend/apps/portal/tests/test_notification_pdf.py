# File Location: shivanyams/backend/apps/portal/tests/test_notification_pdf.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: f06de449331710de887980db798797bf7902a8a8
# Cleanup Status: Cleanup Pending
# Cleanup Info: Mocked parser tests; live parser and Django integration pending. UI/SDK/CSS: 0.

import hashlib
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from apps.portal.notification_pdf import ExtractionError, extract_pdf, run_tool


class NotificationPdfTests(TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "notice.pdf"
        self.data = b"%PDF-1.7\nfixture"
        self.path.write_bytes(self.data)

    def runner(self, info="Pages: 2\nEncrypted: no\n", text="Recruitment\n\fपरीक्षा सूचना\n\f"):
        def execute(name, arguments, directory):
            self.assertEqual((directory / "input.pdf").read_bytes(), self.data)
            return info if name == "pdfinfo" else text
        return execute

    def test_multilingual_page_evidence_and_fingerprint(self):
        result = extract_pdf(self.path, self.runner())
        self.assertEqual(result["sha256"], hashlib.sha256(self.data).hexdigest())
        self.assertEqual(result["page_count"], 2)
        self.assertEqual(result["pages"][1]["text"], "परीक्षा सूचना")
        self.assertFalse(result["verified"])

    def test_blank_page_requires_review(self):
        result = extract_pdf(self.path, self.runner(text="Notice\f\f"))
        self.assertEqual(result["pages_without_text"], [2])
        self.assertTrue(result["pages"][1]["needs_review"])

    def test_encrypted_rejected(self):
        with self.assertRaises(ExtractionError):
            extract_pdf(self.path, self.runner(info="Pages: 2\nEncrypted: yes\n"))

    def test_page_limit(self):
        with self.assertRaises(ExtractionError):
            extract_pdf(self.path, self.runner(info="Pages: 51\nEncrypted: no\n"))

    def test_page_boundary_mismatch(self):
        with self.assertRaises(ExtractionError):
            extract_pdf(self.path, self.runner(text="Only one page\f"))

    def test_invalid_signature(self):
        self.path.write_bytes(b"HTML")
        with self.assertRaises(ExtractionError):
            extract_pdf(self.path, self.runner())

    def test_missing_tool(self):
        with patch("apps.portal.notification_pdf.shutil.which", return_value=None):
            with self.assertRaises(ExtractionError):
                run_tool("pdfinfo", [], self.path.parent)

    def test_size_limit(self):
        with patch("apps.portal.notification_pdf.MAX_PDF_BYTES", 4):
            with self.assertRaises(ExtractionError):
                extract_pdf(self.path, self.runner())
