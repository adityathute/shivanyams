import io
import tempfile
from pathlib import Path
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from PIL import Image
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, PortalStaff


class ArticleImageTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        Category.objects.create(slug="jobs", name_en="Jobs")
        Category.objects.create(slug="guides", name_en="Guides")
        PortalStaff.objects.create(auth_user_id="editor", is_active=True, categories=["jobs"],
                                   permissions=["posts.create"])
        PortalStaff.objects.create(auth_user_id="viewer", is_active=True, categories=["jobs"],
                                   permissions=["content_hub.access"])

    def setUp(self):
        super().setUp()
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        settings = override_settings(PORTAL_ARTICLE_IMAGE_DIR=directory.name)
        settings.enable()
        self.addCleanup(settings.disable)
        self.endpoint = reverse("article-image-upload", args=["jobs"])

    def login(self, user="admin"):
        self.client.force_authenticate(user=ExternalAuthUser(user, {
            "roles": ["admin"] if user == "admin" else ["user"],
            "email_verified": True, "is_deletion_scheduled": False,
        }))

    def image(self, width=1800, height=1200):
        buffer = io.BytesIO()
        Image.new("RGB", (width, height), "#7799aa").save(buffer, format="PNG")
        return SimpleUploadedFile("original.png", buffer.getvalue(), content_type="image/png")

    def upload(self, image=None, endpoint=None):
        return self.client.post(endpoint or self.endpoint, {
            "image": image or self.image(), "rights_confirmed": "true",
        }, format="multipart")

    def test_upload_is_resized_reencoded_deduplicated_and_publicly_cached(self):
        self.login()
        first = self.upload()
        self.assertEqual(first.status_code, 201, first.data)
        self.assertLessEqual(first.data["bytes"], 150 * 1024)
        self.assertLessEqual(max(first.data["width"], first.data["height"]), 1280)
        name = first.data["filename"]
        self.assertEqual(self.upload().data["filename"], name)
        self.assertEqual([path.name for path in self.root.iterdir()], [name])
        with Image.open(self.root / name) as stored:
            self.assertEqual(stored.format, "WEBP")
            self.assertFalse(stored.getexif())
        self.client.force_authenticate(user=None)
        response = self.client.get(reverse("article-image-file", args=[name]))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "image/webp")
        self.assertIn("immutable", response["Cache-Control"])
        self.assertEqual(b"".join(response.streaming_content), (self.root / name).read_bytes())

    def test_guest_viewer_and_ungranted_category_cannot_upload(self):
        self.assertIn(self.upload().status_code, (401, 403))
        self.login("viewer")
        self.assertEqual(self.upload().status_code, 403)
        self.login("editor")
        self.assertEqual(self.upload(endpoint=reverse("article-image-upload", args=["guides"])).status_code, 403)
        self.assertEqual(self.upload().status_code, 201)
        PortalStaff.objects.filter(auth_user_id="editor").update(is_active=False)
        self.assertEqual(self.upload().status_code, 403)

    def test_upload_requires_explicit_image_rights_confirmation(self):
        self.login()
        for confirmation in (None, "false", "yes"):
            payload = {"image": self.image()}
            if confirmation is not None:
                payload["rights_confirmed"] = confirmation
            response = self.client.post(self.endpoint, payload, format="multipart")
            self.assertEqual(response.status_code, 400)
            self.assertEqual(list(self.root.iterdir()), [])
        self.assertEqual(self.upload().status_code, 201)

    def test_invalid_images_and_oversized_dimensions_leave_no_files(self):
        self.login()
        invalid = SimpleUploadedFile("fake.png", b"<svg></svg>", content_type="image/png")
        self.assertEqual(self.upload(invalid).status_code, 400)
        self.assertEqual(self.upload(self.image(width=2100, height=2100)).status_code, 400)
        self.assertEqual(list(self.root.iterdir()), [])

    def test_quota_rejects_new_images_and_invalid_public_names_return_404(self):
        self.login()
        with patch("apps.portal.article_images.MAX_STORAGE_BYTES", 1):
            self.assertEqual(self.upload().status_code, 400)
        self.assertEqual(list(self.root.iterdir()), [])
        self.assertEqual(self.client.get(reverse("article-image-file", args=["missing.webp"])).status_code, 404)
