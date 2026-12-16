from email.message import Message
from io import BytesIO
from unittest import TestCase
from unittest.mock import patch

from apps.portal.notification_documents import download_pdf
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
