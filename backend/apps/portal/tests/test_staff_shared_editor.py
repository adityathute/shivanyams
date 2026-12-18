"""Regression coverage for the shared editor's private submission lifecycle."""
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, PortalStaff, Post
from apps.portal.post_transfer import CATEGORIES

IDENTITY = {"roles": ["user"], "email_verified": True, "is_deletion_scheduled": False}


class StaffSharedEditorTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        for kind in CATEGORIES:
            Category.objects.create(slug=kind, name_en=kind)
        PortalStaff.objects.create(
            auth_user_id="editor", is_active=True, categories=list(CATEGORIES),
            permissions=["posts.create", "posts.import", "posts.export", "posts.submit", "posts.edit_own"],
        )

    def staff(self):
        self.client.force_authenticate(user=ExternalAuthUser("editor", IDENTITY))

    def test_all_categories_private_editor_lifecycle(self):
        for kind, detail_key in CATEGORIES.items():
            with self.subTest(category=kind):
                self.staff()
                contract = self.client.get(reverse("staff-post-contract", args=[kind]))
                self.assertEqual(contract.status_code, 200, contract.data)
                self.assertIn(detail_key, contract.data["schema"]["properties"]["post"]["properties"])
                slug = "shared-" + kind
                post = {"title_en": "Example " + kind, "title_mr": "उदाहरण", "title_hi": "उदाहरण",
                        "slug": slug, "meta_keywords": ["example"], "summary_en": "Original summary"}
                created = self.client.post(reverse("staff-submissions"), {
                    "category": kind, "editor_post": post,
                }, format="json")
                self.assertEqual(created.status_code, 201, created.data)
                item = created.data
                endpoint = reverse("staff-submission-detail", args=[item["id"]])
                self.assertFalse(Post.objects.filter(slug=slug).exists())
                loaded = self.client.get(endpoint, {"editor": "1"})
                self.assertEqual(loaded.status_code, 200, loaded.data)
                self.assertTrue(loaded.data["editor_actions"]["can_edit"])
                self.assertEqual(loaded.data["editor_post"]["title_mr"], "उदाहरण")
                post["summary_en"] = "Updated summary"
                saved = self.client.patch(endpoint, {
                    "revision": item["revision"], "action": "save", "editor_post": post,
                }, format="json")
                self.assertEqual(saved.status_code, 200, saved.data)
                self.assertEqual(self.client.patch(endpoint, {
                    "revision": item["revision"], "action": "save", "editor_post": post,
                }, format="json").status_code, 400)
                exported = self.client.get(reverse("staff-submission-export", args=[item["id"]]))
                self.assertEqual(exported.status_code, 200, exported.data)
                self.assertEqual(exported.data["post"]["summary_en"], "Updated summary")
                preview = reverse("staff-submission-preview", args=[item["id"]])
                self.assertEqual(self.client.get(preview).data["summary_en"], "Updated summary")
                original = next(event for event in item["events"] if event["action"] == "created")
                historical = self.client.get(preview, {"event": original["id"]})
                self.assertEqual(historical.status_code, 200, historical.data)
                self.assertEqual(historical.data["summary_en"], "Original summary")
                self.assertEqual(historical.data["preview_actions"], {})
                submitted = self.client.patch(endpoint, {
                    "revision": saved.data["revision"], "action": "submit",
                }, format="json")
                self.assertEqual(submitted.status_code, 200, submitted.data)
                self.assertFalse(Post.objects.filter(slug=slug).exists())
                self.assertEqual(self.client.patch(endpoint, {
                    "revision": submitted.data["revision"], "action": "publish",
                }, format="json").status_code, 400)
                self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
                published = self.client.patch(reverse("admin-staff-submission-detail", args=[item["id"]]), {
                    "revision": submitted.data["revision"], "action": "approve_publish",
                }, format="json")
                self.assertEqual(published.status_code, 200, published.data)
                live = Post.objects.get(slug=slug)
                self.assertEqual(live.status, Post.Status.PUBLISHED)
                self.assertEqual(live.owner_auth_id, "editor")
                self.assertEqual(live.summary_en, "Updated summary")

    def test_category_and_export_grants_are_rechecked(self):
        self.staff()
        PortalStaff.objects.filter(auth_user_id="editor").update(categories=["jobs"], permissions=["posts.create"])
        self.assertEqual(self.client.get(reverse("staff-post-contract", args=["guides"])).status_code, 403)
        self.assertEqual(self.client.post(reverse("staff-submissions"), {
            "category": "guides", "editor_post": {"title_en": "Forbidden", "slug": "forbidden"},
        }, format="json").status_code, 403)
        created = self.client.post(reverse("staff-submissions"), {
            "category": "jobs", "editor_post": {"title_en": "Allowed", "slug": "allowed"},
        }, format="json")
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(self.client.get(reverse("staff-submission-export", args=[created.data["id"]])).status_code, 403)
        self.assertEqual(self.client.patch(reverse("staff-submission-detail", args=[created.data["id"]]), {
            "revision": created.data["revision"], "action": "submit",
        }, format="json").status_code, 403)
