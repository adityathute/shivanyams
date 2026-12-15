"""Regression tests for the read-only sitemap audit."""
import importlib.util
import unittest
from pathlib import Path
from urllib.parse import urlsplit

spec = importlib.util.spec_from_file_location("audit_seo", Path(__file__).with_name("audit-seo.py"))
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


class SitemapURLTests(unittest.TestCase):
    origin = "https://www.shivanyams.com"

    def validate(self, *urls):
        audit.validate_sitemap_urls(urls, urlsplit(self.origin))

    def test_both_homepage_spellings_are_valid(self):
        self.validate(self.origin, self.origin + "/jobs")
        self.validate(self.origin + "/", self.origin + "/jobs")
        self.assertEqual(audit.normalize(self.origin), audit.normalize(self.origin + "/"))

    def test_equivalent_homepages_are_duplicates(self):
        with self.assertRaisesRegex(ValueError, "duplicate"):
            self.validate(self.origin, self.origin + "/")

    def test_wrong_origin_and_query_are_rejected(self):
        for url in ("https://other.example/", self.origin + "/?x=1", self.origin + "/#x"):
            with self.subTest(url=url), self.assertRaisesRegex(ValueError, "Noncanonical"):
                self.validate(url)

    def test_private_routes_are_rejected(self):
        for path in ("/saved", "/admin", "/tags/example", "/jobs/related/example", "/unsubscribe"):
            with self.subTest(path=path), self.assertRaisesRegex(ValueError, "private/noindex"):
                self.validate(self.origin + path)


if __name__ == "__main__":
    unittest.main()
