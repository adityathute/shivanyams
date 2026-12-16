from email.message import Message
from http.client import InvalidURL
from io import BytesIO
from unittest import TestCase
from unittest.mock import MagicMock, patch
from urllib.error import HTTPError

from apps.portal.notification_documents import (
    download_pdf,
    process_document,
    request_url,
)
from apps.portal.notification_pdf import ExtractionError


class NotificationDocumentTests(TestCase):
    def test_external_url_rejected_before_request(self):
        with patch("apps.portal.notification_documents.build_opener") as opener:
            with self.assertRaises(ExtractionError):
                download_pdf("ssc", "https://example.org/notice.pdf")
            opener.assert_not_called()

    def test_pdf_signature_and_content_type(self):
        for content_type, data, valid in (
            ("application/pdf", b"%PDF-1.7", True),
            ("text/html", b"%PDF-1.7", False),
            ("application/pdf", b"<html>", False),
        ):
            with self.subTest(content_type=content_type, data=data):
                response = BytesIO(data)
                response.headers = Message()
                response.headers["Content-Type"] = content_type
                with patch("apps.portal.notification_documents.build_opener") as opener:
                    opener.return_value.open.return_value = response
                    if valid:
                        self.assertEqual(download_pdf("ssc", "https://ssc.gov.in/notice.pdf"), data)
                    else:
                        with self.assertRaises(ExtractionError):
                            download_pdf("ssc", "https://ssc.gov.in/notice.pdf")

    def test_request_url_encodes_spaces_unicode_and_preserves_existing_escapes(self):
        url = "https://mahadbt.maharashtra.gov.in/Home/Animal Husbandry_%E0%A4%AF_य.pdf?name=a b&x=%2B"
        encoded = request_url(url)
        self.assertEqual(encoded,
                         "https://mahadbt.maharashtra.gov.in/Home/Animal%20Husbandry_%E0%A4%AF_%E0%A4%AF.pdf?name=a%20b&x=%2B")
        self.assertEqual(request_url(encoded), encoded)

    def test_malformed_percent_escape_rejected(self):
        with self.assertRaises(ExtractionError):
            request_url("https://ssc.gov.in/notice%ZZ.pdf")

    def test_download_uses_encoded_request(self):
        response = BytesIO(b"%PDF-1.7")
        response.headers = Message()
        response.headers["Content-Type"] = "application/pdf"
        with patch("apps.portal.notification_documents.build_opener") as opener:
            opener.return_value.open.return_value = response
            download_pdf("mahadbt", "https://mahadbt.maharashtra.gov.in/Home/Animal Husbandry_merged.pdf")
            request = opener.return_value.open.call_args.args[0]
            self.assertEqual(request.full_url,
                             "https://mahadbt.maharashtra.gov.in/Home/Animal%20Husbandry_merged.pdf")

    def test_invalid_url_returns_failure_without_raising(self):
        notice = MagicMock(source_key="mahadbt", source_url="https://mahadbt.maharashtra.gov.in/notice.pdf")
        with patch("apps.portal.notification_documents.ContentNotification.objects") as objects:
            objects.get.return_value = notice

            def fail(source_key, url):
                raise InvalidURL("Invalid request path")

            report = process_document(23, downloader=fail)
            self.assertEqual(report["status"], "failed")
            self.assertEqual(report["id"], 23)
            objects.filter.return_value.update.assert_called_once()

    def test_unavailable_document_preserves_evidence(self):
        notice = MagicMock(source_key="mahadbt", source_url="https://mahadbt.maharashtra.gov.in/notice.pdf")
        with patch("apps.portal.notification_documents.ContentNotification.objects") as objects:
            objects.get.return_value = notice

            def fail(source_key, url):
                raise HTTPError(url, 404, "Not Found", {}, None)

            report = process_document(65, downloader=fail)
            self.assertEqual(report["status"], "unavailable")
            updates = objects.filter.return_value.update.call_args.kwargs
            self.assertNotIn("pdf_evidence", updates)
            self.assertNotIn("pdf_sha256", updates)
