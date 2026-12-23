import json
from io import BytesIO
from zipfile import ZipFile

from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, Post
from apps.portal.post_transfer import (
    CATEGORIES,
    contract,
    import_instructions,
    inspect_value,
    template,
)


class ImportKitContractTests(APITestCase):
    def test_all_category_kits_match_current_contract(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        for kind in CATEGORIES:
            with self.subTest(category=kind):
                schema = contract(kind)
                fields = schema["properties"]["post"]["properties"]
                self.assertEqual(fields["meta_description_en"]["maxLength"], 320)
                self.assertEqual(schema["properties"]["schema_version"]["const"], "1.0")
                response = self.client.get(reverse("post-transfer-contract", args=[kind]), {"download": "zip"})
                self.assertEqual(response.status_code, 200)
                with ZipFile(BytesIO(response.content)) as archive:
                    self.assertEqual(json.loads(archive.read(f"{kind}/json-schema.json")), schema)
                    self.assertEqual(json.loads(archive.read(f"{kind}/category-template.json")), template(kind))
                    self.assertEqual(archive.read(f"{kind}/AI-INSTRUCTIONS.md").decode(), import_instructions(kind))
                inspect_value({"schema_version": "1.0", "category": kind, "post": {"title_en": "Example", "slug": "example"}}, schema)


    def test_universal_kit_contains_every_category(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        response = self.client.get(reverse("post-transfer-contract", args=["all"]), {"download": "zip"})
        self.assertEqual(response.status_code, 200)
        with ZipFile(BytesIO(response.content)) as archive:
            self.assertEqual(set(json.loads(archive.read("FIELD-REFERENCE.json"))), set(CATEGORIES))
            from apps.portal.ai_content_instructions import QUALITY_INSTRUCTIONS
            self.assertIn(QUALITY_INSTRUCTIONS, archive.read("AI-INSTRUCTIONS.md").decode())
            for kind in CATEGORIES:
                self.assertEqual(json.loads(archive.read(f"{kind}/json-schema.json")), contract(kind))
                self.assertEqual(json.loads(archive.read(f"{kind}/category-template.json")), template(kind))
                self.assertIn(f"{kind}/AI-INSTRUCTIONS.md", archive.namelist())
                self.assertIn(QUALITY_INSTRUCTIONS, archive.read(f"{kind}/AI-INSTRUCTIONS.md").decode())

    def test_starter_templates_validate_without_creating_posts(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        for kind in CATEGORIES:
            Category.objects.create(slug=kind, name_en=kind)
        for kind in CATEGORIES:
            with self.subTest(category=kind):
                document = template(kind)
                document["post"]["slug"] = "starter-" + kind
                inspect_value(document, contract(kind))
                response = self.client.post(reverse("post-transfer-import") + "?validate=1", document, format="json")
                self.assertEqual(response.status_code, 200, response.data)
        self.assertFalse(Post.objects.exists())
