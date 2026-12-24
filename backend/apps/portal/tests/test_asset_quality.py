from unittest.mock import patch

from django.test import SimpleTestCase

from apps.portal.asset_probe import probe_asset, public_address
from apps.portal.asset_quality import (
    asset_inventory,
    asset_summary,
    valid_image_reference,
)
from apps.portal.management.commands.audit_published_content import audit_rows
from apps.portal.post_table_metadata import audit_document


class AssetQualityTests(SimpleTestCase):
    def test_optional_image_not_required_for_article(self):
        report = audit_document("guides", {"title_en": "Guide"})
        media = next(row for row in report["rows"] if row["label"] == "Preview image or tool configured")
        self.assertEqual(media["status"], "not applicable")

    def test_image_and_pdf_evidence(self):
        data = {"title_en": "Example", "featured_image_url": "https://example.org/photo.webp",
                "important_links": [{"url": "https://example.gov.in/notice.PDF?id=1"}]}
        details = {"sections": [{"type": "steps", "items": [{"image_url": "http://example.org/image.png"}]},
                               {"type": "gallery", "items": [{"image_url": "https://example.org/gallery.png", "title_mr": "चित्र"}]}]}
        row, issues, notes = asset_summary("guides", data, details)
        self.assertEqual(row["image_references"], 3)
        self.assertEqual(row["invalid_image_references"], 1)
        self.assertEqual(row["missing_image_titles"], 1)
        self.assertEqual(row["pdf_reference_candidates"], 1)
        self.assertTrue(notes)
        self.assertTrue(issues)
        self.assertTrue(valid_image_reference("http://localhost:8001/api/v1/portal/article-images/example.webp"))
        self.assertFalse(valid_image_reference("https://user:pass@example.org/image"))

    def test_reused_image_is_information_not_editorial_penalty(self):
        docs = []
        for index in (1, 2):
            data = {"slug": str(index), "title_en": f"Example {index}",
                    "featured_image_url": "https://example.org/shared.webp"}
            docs.append((index, "guides", data))
        rows = audit_rows(docs)
        self.assertTrue(all(row["reused_image_references"] == 1 for row in rows))
        self.assertTrue(all("reuse" not in row["issues"].lower() for row in rows))

    def test_inventory_deduplicates_and_omits_query_values(self):
        url = "https://example.gov.in/notice.pdf?token=example"
        data = {"slug": "guide", "important_links": [{"url": url}, {"url": url}]}
        inventory = asset_inventory([(1, "guides", data)], {"guides": "article_guide_details"})
        self.assertEqual(len(inventory), 1)
        self.assertEqual(len(inventory[url]["references"]), 2)
        self.assertNotIn("token=", str(inventory[url]))

    @patch("apps.portal.asset_probe.socket.getaddrinfo")
    def test_private_addresses_and_unapproved_hosts_never_connect(self, resolve):
        for address in ("127.0.0.1", "10.0.0.1", "169.254.169.254", "::1", "224.0.0.1"):
            self.assertFalse(public_address(address))
        self.assertEqual(probe_asset("https://example.org/x", set())["status"], "not_checked")
        resolve.assert_not_called()
        resolve.return_value = [(2, 1, 6, "", ("127.0.0.1", 443))]
        with patch("apps.portal.asset_probe.http.client.HTTPSConnection") as connection:
            self.assertEqual(probe_asset("https://example.org/x", {"example.org"})["status"], "not_checked")
            connection.assert_not_called()

    @patch("apps.portal.asset_probe.socket.getaddrinfo", return_value=[(2, 1, 6, "", ("8.8.8.8", 443))])
    @patch("apps.portal.asset_probe.http.client.HTTPSConnection")
    def test_probe_never_treats_blocking_or_redirects_as_missing(self, connection, _resolve):
        response = connection.return_value.getresponse.return_value
        response.getheader.return_value = "application/pdf"
        response.read.return_value = b"%PDF-1.7"
        for code, expected in ((403, "inconclusive"), (429, "inconclusive"), (302, "redirect_review"),
                               (404, "missing_candidate"), (200, "responded")):
            response.status = code
            result = probe_asset("https://example.org/notice.pdf", {"example.org"})
            self.assertEqual(result["status"], expected)
        self.assertTrue(result["pdf_header"])
        response.read.assert_called_with(1024)
