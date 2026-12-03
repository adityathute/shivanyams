# File Location: shivanyams/backend/apps/portal/tests/test_guides.py
# Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2)
# Cleanup Status: Cleanup Pending
# Cleanup Info: Existing guide lifecycle and structured sections validation/publication coverage. UI/CSS: 0; test execution pending.
"""Regression coverage for the guide editor, private revisions and public routes."""
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category


class GuidePublicationTests(APITestCase):
    def test_guide_editor_lifecycle(self):
        Category.objects.create(slug="guides", name_en="Guides")
        admin = ExternalAuthUser("editor", {"roles": ["admin"]})
        self.client.force_authenticate(admin)
        kind = {"kind": "guides"}
        payload = {
            "title_en": "Fixture guide", "slug": "fixture-guide", "body_hi": "पाठ",
            "article_guide_details": {"article_type": "how_to", "reading_time_minutes": 4,
                                      "source_name": "Fixture", "source_url": "https://example.org",
                                      "sections": [{"id": "intro", "type": "text", "title_en": "Overview", "body_en": "Example text", "body_hi": "पाठ"},
                                                   {"id": "steps", "type": "steps", "items": [{"title_en": "Step one", "body_en": "Example instruction"}]},
                                                   {"id": "table", "type": "comparison", "columns": [{"title_en": "A"}, {"title_en": "B"}], "rows": [{"cells": [{"body_en": "1"}, {"body_en": "2"}]}]}]},
        }
        create = reverse("admin-content-list", kwargs=kind)
        invalid = dict(payload, article_guide_details={"source_url": "invalid"})
        self.assertEqual(self.client.post(create, invalid, format="json").status_code, 400)
        for sections in (
            [{"id": "bad", "type": "unknown", "body_en": "test"}],
            [{"id": "same", "type": "text", "body_en": "one"}, {"id": "same", "type": "text", "body_en": "two"}],
            [{"id": "bad", "type": "image", "items": [{"title_en": "Image", "image_url": "http://example.org/image.png"}]}],
            [{"id": "bad", "type": "table", "columns": [{"title_en": "A"}], "rows": [{"cells": []}]}],
        ):
            invalid = dict(payload, article_guide_details=dict(payload["article_guide_details"], sections=sections))
            self.assertEqual(self.client.post(create, invalid, format="json").status_code, 400)
        response = self.client.post(create, payload, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        post = {"post_id": response.data["id"]}
        versions = reverse("admin-post-versions", kwargs=post)
        detail = reverse("content-detail", kwargs=dict(kind, slug=payload["slug"]))
        listing = reverse("content-list", kwargs=kind)
        preview = reverse("admin-content-detail", kwargs=dict(kind, slug=payload["slug"]))
        self.assertEqual(self.client.get(detail).status_code, 404)
        self.assertEqual(self.client.get(preview).data["body_hi"], "पाठ")
        for index, title in enumerate(("First publication", "Revised guide")):
            payload["title_en"] = title
            if index:
                payload["article_guide_details"]["sections"].reverse()
            version = self.client.post(versions, payload, format="json")
            self.assertEqual(version.status_code, 200, version.data)
            publish = reverse("admin-post-version-publish", kwargs=dict(post, version_id=version.data["id"]))
            self.client.force_authenticate(None)
            self.assertIn(self.client.get(preview).status_code, (401, 403))
            self.assertIn(self.client.post(publish).status_code, (401, 403))
            if index:
                self.assertEqual(self.client.get(detail).data["title_en"], "First publication")
            self.client.force_authenticate(admin)
            self.assertEqual(self.client.post(publish).status_code, 200)
            self.assertEqual(self.client.get(detail).data["title_en"], title)
            guide = self.client.get(detail).data["article_guide_details"]
            self.assertEqual(guide["reading_time_minutes"], 4)
            self.assertEqual(guide["sections"], payload["article_guide_details"]["sections"])
            self.assertEqual(self.client.get(listing).data["count"], 1)
        archived = self.client.post(reverse("admin-post-review", kwargs=post), {"status": "archived"})
        self.assertEqual(archived.status_code, 200)
        self.assertEqual(self.client.get(detail).status_code, 404)
        self.assertEqual(self.client.get(listing).data["count"], 0)
