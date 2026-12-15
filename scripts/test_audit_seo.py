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


class MetadataTests(unittest.TestCase):
    def parse(self, html):
        metadata = audit.Metadata()
        metadata.feed(html)
        return metadata

    def test_real_metadata_only_not_script_text(self):
        metadata = self.parse(
            '<title>Useful Digital Services &amp; Public Information</title>'
            '<meta name="description" content="A helpful description of the public information and online services available on the website.">'
            '<script>const sample = "<title>Fake</title>";</script>'
        )
        self.assertEqual(metadata.titles, ["Useful Digital Services & Public Information"])
        self.assertEqual(audit.metadata_issues(metadata), ([], []))

    def test_missing_blank_or_duplicate_tags_are_errors(self):
        for html in (
            "",
            '<title> </title><meta name="description" content=" ">',
            '<title>One</title><title>Two</title>',
        ):
            with self.subTest(html=html):
                errors, _ = audit.metadata_issues(self.parse(html))
                self.assertTrue(errors)

    def test_short_metadata_is_advisory_only(self):
        errors, warnings = audit.metadata_issues(self.parse(
            '<title>About</title><meta name="description" content="About the site">'
        ))
        self.assertEqual(errors, [])
        self.assertEqual(len(warnings), 2)

    def test_duplicate_key_normalizes_case_and_whitespace(self):
        self.assertEqual(audit.metadata_key(" Useful  Title "), audit.metadata_key("useful title"))


if __name__ == "__main__":
    unittest.main()
