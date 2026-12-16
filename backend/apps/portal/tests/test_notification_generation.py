# File Location: shivanyams/backend/apps/portal/tests/test_notification_generation.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 5c6c843d7ac6bf6625e9fa5af52289c62c06e5a4
# Cleanup Status: Cleanup Pending
# Cleanup Info: Contract and editorial safety tests; execution pending. UI/SDK/CSS: 0.

from copy import deepcopy
from unittest import TestCase

from rest_framework.exceptions import ValidationError

from apps.portal.notification_generation import generate_draft
from apps.portal.post_transfer import contract, inspect_value


class NotificationGenerationTests(TestCase):
    def setUp(self):
        self.data = {
            "category": "jobs",
            "source_key": "ssc",
            "source_url": "https://ssc.gov.in/notice.pdf",
            "translations": {
                "en": {"title": "Recruitment notice"},
                "mr": {"title": "भरती सूचना"},
                "hi": {"title": "भर्ती सूचना"},
            },
            "evidence": [
                {"field": f"title_{language}", "quote": "Recruitment notice", "page": 1}
                for language in ("en", "mr", "hi")
            ],
        }

    def test_contract_and_multilingual_fields(self):
        result = generate_draft(self.data)
        document = result["document"]
        inspect_value(document, contract("jobs"))
        self.assertEqual(document["post"]["title_mr"], "भरती सूचना")
        self.assertEqual(document["post"]["slug"], "recruitment-notice")
        self.assertNotIn("job_details", document["post"])
        self.assertNotIn("status", document["post"])
        self.assertFalse(result["review"]["verified"])
        self.assertFalse(result["review"]["ready_to_publish"])

    def test_existing_slug_preserved(self):
        self.data["slug"] = "existing-post-2026"
        self.assertEqual(generate_draft(self.data)["document"]["post"]["slug"], "existing-post-2026")

    def test_missing_translation_rejected(self):
        del self.data["translations"]["hi"]
        with self.assertRaises(ValueError):
            generate_draft(self.data)

    def test_missing_evidence_rejected(self):
        self.data["evidence"].pop()
        with self.assertRaises(ValueError):
            generate_draft(self.data)

    def test_external_source_rejected(self):
        self.data["source_url"] = "https://example.org/notice.pdf"
        with self.assertRaises(ValueError):
            generate_draft(self.data)

    def test_manual_or_unconfigured_category_rejected(self):
        for category in ("videos", "tools", "guides"):
            data = deepcopy(self.data)
            data["category"] = category
            with self.subTest(category=category), self.assertRaises(ValueError):
                generate_draft(data)

    def test_unsupported_publication_field_rejected(self):
        self.data["status"] = "published"
        with self.assertRaises(ValueError):
            generate_draft(self.data)

    def test_markup_rejected_by_existing_contract(self):
        self.data["translations"]["en"]["title"] = "<script>notice</script>"
        with self.assertRaises(ValidationError):
            generate_draft(self.data)
