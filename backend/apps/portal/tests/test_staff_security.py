import json
from unittest.mock import patch
from urllib.error import HTTPError, URLError

from django.conf import settings
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient, APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import (
    Category,
    PortalStaff,
    Post,
    StaffSubmission,
    StaffSubmissionEvent,
)

VERIFIED = {"roles": ["user"], "email_verified": True, "is_deletion_scheduled": False}


class StaffSecurityTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.jobs = Category.objects.create(slug="jobs", name_en="Jobs")
        cls.exams = Category.objects.create(slug="exams", name_en="Exams")
        PortalStaff.objects.create(auth_user_id="staff", is_active=True, categories=["jobs"],
                                   permissions=["posts.create", "posts.import", "posts.submit", "posts.edit_others", "posts.export"])
        cls.public = Post.objects.create(category=cls.jobs, title_en="Public", slug="public",
                                         owner_auth_id="admin", status=Post.Status.PUBLISHED, published_at=timezone.now())
        cls.private = Post.objects.create(category=cls.jobs, title_en="Private", slug="private", owner_auth_id="admin")

    def login(self, admin=False):
        self.client.force_authenticate(user=ExternalAuthUser("admin" if admin else "staff",
                                                            {"roles": ["admin"]} if admin else VERIFIED))

    def document(self):
        return {"schema_version": "1.0", "category": "jobs", "post": {"title_en": "Proposal", "slug": "proposal"}}

    def create(self):
        self.login()
        response = self.client.post(reverse("staff-submissions"), {"document": self.document()}, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        return response.data

    def act(self, item, action, admin=False, **extra):
        self.login(admin)
        endpoint = reverse("admin-staff-submission-detail" if admin else "staff-submission-detail", args=[item["id"]])
        return self.client.patch(endpoint, {"revision": item["revision"], "action": action, **extra}, format="json")

    def test_export_contract_and_public_revision_targets_scoped(self):
        item = self.create()
        response = self.client.get(reverse("staff-revision-targets"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual([row["id"] for row in response.data["rows"]], [self.public.pk])
        self.assertEqual(self.client.get(reverse("staff-revision-source", args=[self.private.pk])).status_code, 403)
        self.assertEqual(self.client.get(reverse("staff-post-contract", args=["jobs"])).status_code, 200)
        self.assertEqual(self.client.get(reverse("staff-post-contract", args=["exams"])).status_code, 403)
        url = reverse("staff-submission-export", args=[item["id"]])
        response = self.client.get(url)
        self.assertEqual(response.status_code, 200)
        exported = dict(response.data)
        reports = exported.pop("_reports")
        stored = StaffSubmission.objects.get(pk=item["id"]).document
        self.assertEqual(exported, stored)
        self.assertEqual(exported["post"]["title_en"], self.document()["post"]["title_en"])
        self.assertEqual(exported["post"]["slug"], self.document()["post"]["slug"])
        self.assertEqual(reports["submission_id"], item["id"])
        self.assertEqual(reports["category"], "jobs")
        self.assertIn("seo", reports)
        self.assertIn("no cross-post comparison", reports["current_document_audit"]["scope"])
        self.assertEqual(response["Cache-Control"], "private, no-store")
        PortalStaff.objects.filter(pk="staff").update(permissions=["posts.import"])
        self.assertEqual(self.client.get(url).status_code, 403)

    def test_revoked_creation_cannot_be_replaced_by_import_permission(self):
        item = self.create()
        PortalStaff.objects.filter(pk="staff").update(permissions=["posts.import", "posts.submit"])
        self.assertEqual(self.act(item, "save", document=self.document()).status_code, 403)
        self.assertEqual(self.act(item, "submit").status_code, 403)

    def test_approved_document_must_match_audit_snapshot(self):
        item = self.create()
        submitted = self.act(item, "submit").data
        approved = self.act(submitted, "approve", admin=True).data
        altered = self.document()
        altered["post"]["title_en"] = "Altered"
        StaffSubmission.objects.filter(pk=item["id"]).update(document=altered)
        response = self.act(approved, "publish", admin=True)
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Post.objects.filter(slug="proposal").exists())
        self.assertEqual(StaffSubmissionEvent.objects.filter(submission_id=item["id"], action="publish").count(), 0)

    def test_inactive_category_revokes_private_read_access(self):
        item = self.create()
        Category.objects.filter(pk=self.jobs.pk).update(is_active=False)
        self.assertEqual(self.client.get(reverse("staff-submission-detail", args=[item["id"]])).status_code, 404)
        self.assertEqual(self.client.get(reverse("staff-statistics")).data["current_status"]["draft"], 0)
        self.assertEqual(self.client.get(reverse("staff-post-contract", args=["jobs"])).status_code, 403)

    def test_auth_boundary_revocation_does_not_delete_content(self):
        item = self.create()
        client = APIClient(enforce_csrf_checks=True)
        client.credentials(HTTP_AUTHORIZATION="Bearer test-token")
        endpoint = reverse("staff-submissions")
        with patch("apps.portal.authentication.urlopen") as opener:
            read = opener.return_value.__enter__.return_value.read
            read.return_value = json.dumps({"success": True, "data": {"id": "staff", **VERIFIED}}).encode()
            self.assertEqual(client.get(endpoint).status_code, 200)
            read.return_value = json.dumps({"success": True, "data": {"id": "staff", **VERIFIED, "is_deletion_scheduled": True}}).encode()
            self.assertEqual(client.get(endpoint).status_code, 403)
            opener.side_effect = HTTPError(settings.AUTH_ME_URL, 401, "Revoked", {}, None)
            self.assertEqual(client.get(endpoint).status_code, 401)
            opener.side_effect = URLError("Unavailable")
            self.assertEqual(client.get(endpoint).status_code, 503)
        self.assertTrue(Post.objects.filter(pk=self.public.pk).exists())
        self.assertTrue(StaffSubmission.objects.filter(pk=item["id"], author_auth_id="staff").exists())

    def test_staff_cookie_write_needs_csrf(self):
        client = APIClient(enforce_csrf_checks=True)
        client.cookies[settings.AUTH_ACCESS_COOKIE_NAME] = "cookie-token"
        with patch("apps.portal.authentication.urlopen") as opener:
            response = client.post(reverse("staff-submissions"), {"document": self.document()}, format="json")
            self.assertEqual(response.status_code, 403)
            opener.assert_not_called()

    def test_unimplemented_permissions_not_effective(self):
        PortalStaff.objects.filter(pk="staff").update(permissions=["content_hub.access", "comments.manage"])
        self.login()
        data = self.client.get(reverse("staff-dashboard")).data
        self.assertEqual(data["configured_permissions"], ["content_hub.access"])
        self.assertEqual(self.client.get(reverse("staff-content-hub")).status_code, 200)
        self.assertEqual(self.client.get(reverse("staff-feature-queue", args=["comments"])).status_code, 403)
        self.assertEqual(self.client.post(reverse("staff-submissions"), {"document": self.document()}, format="json").status_code, 403)

    def test_approval_requires_exact_submitted_snapshot(self):
        item = self.create()
        submitted = self.act(item, "submit").data
        altered = self.document()
        altered["post"]["title_en"] = "Altered before approval"
        StaffSubmission.objects.filter(pk=item["id"]).update(document=altered)
        response = self.act(submitted, "approve", admin=True)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(StaffSubmission.objects.get(pk=item["id"]).status, "pending_review")

    def test_revoked_editor_access_denies_direct_editor_payload(self):
        item = self.create()
        endpoint = reverse("staff-submission-detail", args=[item["id"]])
        self.assertEqual(self.client.get(endpoint, {"editor": "1"}).status_code, 200)
        PortalStaff.objects.filter(pk="staff").update(permissions=[])
        self.assertEqual(self.client.get(endpoint, {"editor": "1"}).status_code, 403)
        self.assertFalse(self.client.get(endpoint).data["editor_actions"]["can_edit"])

    def test_effective_access_excludes_unimplemented_grants_and_inactive_categories(self):
        self.login()
        PortalStaff.objects.filter(pk="staff").update(
            permissions=["posts.create", "comments.manage"], categories=["jobs", "exams"])
        Category.objects.filter(pk=self.exams.pk).update(is_active=False)
        response = self.client.get(reverse("staff-access"))
        self.assertEqual(response.data["permissions"], ["posts.create"])
        self.assertEqual(response.data["categories"], ["jobs"])
        PortalStaff.objects.filter(pk="staff").update(is_active=False)
        self.assertFalse(self.client.get(reverse("staff-access")).data["available"])

    def test_content_hub_scope_and_seo_role(self):
        self.login()
        endpoint = reverse("staff-content-hub")
        self.assertEqual(self.client.get(endpoint).status_code, 403)
        PortalStaff.objects.filter(pk="staff").update(role="seo_manager", permissions=["seo.correct", "content_hub.access"])
        other = Post.objects.create(category=self.exams, title_en="Other", slug="other", status=Post.Status.PUBLISHED, published_at=timezone.now())
        result = self.client.get(endpoint)
        self.assertEqual(result.status_code, 200)
        self.assertEqual([row["id"] for row in result.data["rows"]], [self.public.pk])
        self.assertEqual(self.client.get(reverse("post-seo-audit", args=["post", other.pk])).status_code, 404)
        self.assertEqual(self.client.post(reverse("staff-submissions"), {"document": self.document()}, format="json").status_code, 403)
        self.assertEqual(self.client.patch(reverse("seo-correction-review", args=[1]), {"action": "approve"}, format="json").status_code, 403)
        PortalStaff.objects.filter(pk="staff").update(is_active=False)
        self.assertEqual(self.client.get(endpoint).status_code, 403)

    def test_delegated_read_queue_rechecks_grants(self):
        self.login()
        endpoint = reverse("staff-feature-queue", args=["tags"])
        self.assertEqual(self.client.get(endpoint).status_code, 403)
        PortalStaff.objects.filter(pk="staff").update(permissions=["tags.view"])
        self.assertEqual(self.client.get(endpoint).status_code, 200)
        self.assertEqual(self.client.patch(endpoint, {}, format="json").status_code, 403)
        PortalStaff.objects.filter(pk="staff").update(permissions=[])
        self.assertEqual(self.client.get(endpoint).status_code, 403)

    def test_delegated_comment_action_is_scoped_and_audited(self):
        from apps.portal.models import Comment, StaffFeatureAudit
        self.login()
        comment = Comment.objects.create(post=self.public, user_auth_id="visitor", content="Test")
        endpoint = reverse("staff-feature-queue", args=["comments"])
        payload = {"id": comment.pk, "value": "approved"}
        self.assertEqual(self.client.patch(endpoint, payload, format="json").status_code, 403)
        PortalStaff.objects.filter(pk="staff").update(permissions=["comments.manage.delegated"])
        self.assertEqual(self.client.patch(endpoint, payload, format="json").status_code, 200)
        self.assertEqual(StaffFeatureAudit.objects.get().actor_auth_id, "staff")
        PortalStaff.objects.filter(pk="staff").update(categories=[])
        self.assertEqual(self.client.patch(endpoint, payload, format="json").status_code, 404)


    def test_preview_sidebar_defaults_to_own_drafts_and_checks_edit_grant(self):
        item = self.create()
        endpoint = reverse("staff-preview-posts")
        self.assertEqual([row["row_id"] for row in self.client.get(endpoint).data["rows"]], [item["id"]])
        self.assertTrue(self.client.get(endpoint).data["rows"][0]["can_edit"])
        PortalStaff.objects.filter(pk="staff").update(permissions=[])
        self.assertFalse(self.client.get(endpoint).data["rows"][0]["can_edit"])
        PortalStaff.objects.filter(pk="staff").update(categories=[])
        self.assertEqual(self.client.get(endpoint).data["rows"], [])


    def test_staff_import_kit_and_validation(self):
        self.login()
        response = self.client.get(reverse("staff-post-contract", args=["jobs"]), {"download": "zip"})
        self.assertEqual(response.status_code, 200)
        from io import BytesIO
        from zipfile import ZipFile
        with ZipFile(BytesIO(response.content)) as archive:
            categories = ("jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools")
            expected = {"AI-INSTRUCTIONS.md", "FIELD-REFERENCE.json"}
            expected.update(
                f"{category}/{filename}"
                for category in categories
                for filename in ("category-template.json", "json-schema.json", "AI-INSTRUCTIONS.md")
            )
            self.assertEqual(set(archive.namelist()), expected)
            self.assertIsNone(archive.testzip())
        endpoint = reverse("staff-submission-import")
        response = self.client.post(endpoint, self.document(), format="json", HTTP_X_VALIDATE_IMPORT="1")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertFalse(StaffSubmission.objects.exists())
        item = self.create()
        document = self.document()
        document["post"]["title_en"] = "Imported change"
        checked = self.act(item, "validate_import", document=document)
        self.assertEqual(checked.status_code, 200, checked.data)
        self.assertEqual(StaffSubmission.objects.get(pk=item["id"]).title, "Proposal")
        result = self.act(item, "import", document=document)
        self.assertEqual(result.status_code, 200, result.data)
        self.assertEqual(result.data["content_version"], item["content_version"])
        self.assertEqual(StaffSubmission.objects.count(), 1)
