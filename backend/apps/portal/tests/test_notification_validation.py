# File Location: shivanyams/backend/apps/portal/tests/test_notification_validation.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 9a4b70af2527b622f2974e543dca72c89e528625
# Cleanup Status: Cleanup Pending
# Cleanup Info: Django integration tests for validation-only workflow; execution pending. UI/SDK/CSS: 0.

from copy import deepcopy

from django.test import TestCase
from rest_framework.exceptions import ValidationError

from apps.portal.models import Category, Post, PostVersion
from apps.portal.notification_validation import validate_document


class NotificationValidationTests(TestCase):
    def setUp(self):
        self.category = Category.objects.create(slug="jobs", name_en="Jobs", is_active=True)
        self.document = {
            "schema_version": "1.0",
            "category": "jobs",
            "post": {
                "title_en": "Recruitment notice",
                "title_mr": "भरती सूचना",
                "title_hi": "भर्ती सूचना",
                "slug": "recruitment-notice",
            },
        }

    def test_create_validation_without_writes(self):
        result = validate_document(self.document)
        self.assertTrue(result["serializer_valid"])
        self.assertFalse(result["source_facts_verified"])
        self.assertFalse(result["ready_to_publish"])
        self.assertFalse(Post.objects.exists())
        self.assertFalse(PostVersion.objects.exists())

    def test_missing_translation(self):
        del self.document["post"]["title_hi"]
        with self.assertRaises(ValidationError):
            validate_document(self.document)

    def test_wrong_types_and_unknown_fields(self):
        for field, value in (("is_active", "true"), ("status", "published"), ("job_details", {"total_vacancies": "10"})):
            document = deepcopy(self.document)
            document["post"][field] = value
            with self.subTest(field=field), self.assertRaises(ValidationError):
                validate_document(document)

    def test_invalid_date_order(self):
        self.document["post"].update(start_date="2026-12-20", end_date="2026-12-19")
        with self.assertRaises(ValidationError):
            validate_document(self.document)

    def test_update_preserves_slug_and_existing_content(self):
        target = Post.objects.create(
            category=self.category, slug="recruitment-notice",
            title_en="Original title", owner_auth_id="admin",
        )
        result = validate_document(self.document, "update", target.pk)
        self.assertEqual(result["target_id"], target.pk)
        target.refresh_from_db()
        self.assertEqual(target.title_en, "Original title")
        self.assertFalse(PostVersion.objects.exists())
        self.document["post"]["slug"] = "different-slug"
        with self.assertRaises(ValidationError):
            validate_document(self.document, "update", target.pk)

    def test_duplicate_slug_rejected(self):
        Post.objects.create(category=self.category, slug="recruitment-notice",
                            title_en="Existing", owner_auth_id="admin")
        with self.assertRaises(ValidationError):
            validate_document(self.document)

    def test_manual_categories_rejected(self):
        for category in ("videos", "tools"):
            self.document["category"] = category
            with self.assertRaises(ValidationError):
                validate_document(self.document)

    def test_update_requires_explicit_target(self):
        with self.assertRaises(ValidationError):
            validate_document(self.document, "update")
