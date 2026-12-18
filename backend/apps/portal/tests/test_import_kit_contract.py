import json
from io import BytesIO
from zipfile import ZipFile

from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.post_transfer import CATEGORIES, contract, template, inspect_value, import_instructions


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
                    self.assertEqual(json.loads(archive.read("json-schema.json")), schema)
                    self.assertEqual(json.loads(archive.read("category-template.json")), template(kind))
                    self.assertEqual(archive.read("AI-INSTRUCTIONS.md").decode(), import_instructions(kind))
                inspect_value({"schema_version": "1.0", "category": kind, "post": {"title_en": "Example", "slug": "example"}}, schema)
