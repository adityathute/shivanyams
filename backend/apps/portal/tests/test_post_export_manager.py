import json
from io import BytesIO
from unittest.mock import patch
from zipfile import ZipFile

from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, PortalStaff, Post, PostVersion


class PostExportManagerTests(APITestCase):
    def setUp(self):
        self.jobs = Category.objects.create(slug="jobs", name_en="Jobs")
        self.guides = Category.objects.create(slug="guides", name_en="Guides")
        self.staff = PortalStaff.objects.create(auth_user_id="staff", is_active=True,
                                                categories=["jobs"], permissions=["posts.export", "posts.export_others"])
        self.other = Post.objects.create(category=self.jobs, title_en="Public", slug="public",
                                         owner_auth_id="other", status=Post.Status.PUBLISHED, published_at=timezone.now())
        self.private = Post.objects.create(category=self.jobs, title_en="Private", slug="private", owner_auth_id="other")
        self.own = Post.objects.create(category=self.jobs, title_en="Own", slug="own", owner_auth_id="staff")
        self.denied = Post.objects.create(category=self.guides, title_en="Denied", slug="denied",
                                          owner_auth_id="staff", status=Post.Status.PUBLISHED, published_at=timezone.now())
        self.login_staff()

    def login_staff(self):
        self.client.force_authenticate(user=ExternalAuthUser("staff", {"roles": ["user"], "email_verified": True,
                                                                       "is_deletion_scheduled": False}))

    def plan(self, scope="accessible", category="all", status="published", admin=False):
        return self.client.post(reverse("admin-post-export-manager" if admin else "staff-post-export-manager"),
                                {"action": "plan", "scope": scope, "category": category,
                                 "status": status, "part_size": 100}, format="json")

    def part(self, token, part=1, admin=False):
        return self.client.post(reverse("admin-post-export-manager" if admin else "staff-post-export-manager"),
                                {"action": "part", "token": token, "part": part}, format="json")

    def documents(self, response):
        self.assertEqual(response.status_code, 200, getattr(response, "data", None))
        with ZipFile(BytesIO(response.content)) as archive:
            return [json.loads(archive.read(name)) for name in archive.namelist()
                    if name.endswith(".json") and not name.startswith("reports/")]

    def test_staff_published_and_owned_are_category_scoped(self):
        PostVersion.objects.create(post=self.other, version_number=101, is_published=False,
                                   payload={"title_en": "SECRET pending revision"})
        plan = self.plan()
        self.assertEqual(plan.status_code, 200, plan.data)
        self.assertEqual(plan.data["total"], 1)
        docs = self.documents(self.part(plan.data["token"]))
        self.assertEqual([doc["post"]["title_en"] for doc in docs], ["Public"])
        own = self.plan(scope="mine", status="all")
        self.assertEqual(own.data["total"], 1)
        self.assertEqual(self.documents(self.part(own.data["token"]))[0]["post"]["slug"], "own")
        self.assertEqual(self.plan(category="guides").status_code, 403)
        self.assertEqual(self.plan(scope="accessible", status="all").status_code, 400)
        self.assertEqual(self.plan(scope="all").status_code, 400)

    def test_revocation_tampering_and_cross_account_denied(self):
        token = self.plan().data["token"]
        self.assertEqual(self.part(token + "x").status_code, 400)
        self.assertEqual(self.part(token, 2).status_code, 400)
        self.staff.categories = ["guides"]
        self.staff.save(update_fields=["categories"])
        self.assertEqual(self.part(token).status_code, 403)
        self.staff.permissions = []
        self.staff.save(update_fields=["permissions"])
        self.assertEqual(self.plan().status_code, 403)
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        self.assertEqual(self.part(token, admin=True).status_code, 403)

    def test_admin_full_export_and_limit(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        plan = self.plan(scope="all", status="all", admin=True)
        self.assertEqual(plan.status_code, 200, plan.data)
        self.assertEqual(plan.data["total"], 4)
        self.assertEqual(len(self.documents(self.part(plan.data["token"], admin=True))), 4)
        with patch("apps.portal.post_export_manager.MAX_EXPORT_POSTS", 3):
            self.assertEqual(self.plan(scope="all", status="all", admin=True).status_code, 400)

    def test_plan_batches_preserve_membership(self):
        Post.objects.bulk_create([Post(category=self.jobs, title_en=f"Post {i}", slug=f"batch-{i}",
                                        owner_auth_id="staff") for i in range(100)])
        plan = self.plan(scope="mine", status="all")
        self.assertEqual(plan.data["total"], 101)
        self.assertEqual(plan.data["parts"], 2)
        Post.objects.create(category=self.jobs, title_en="New", slug="new", owner_auth_id="staff")
        with patch("apps.portal.post_export_manager.export_post_payload",
                   side_effect=lambda post, **kwargs: {"post": {"slug": post.slug}}):
            first = self.documents(self.part(plan.data["token"]))
            second = self.documents(self.part(plan.data["token"], 2))
        self.assertEqual(len(first), 100)
        self.assertEqual(len(second), 1)
        self.assertEqual(len({row["post"]["slug"] for row in first+second}), 101)
        self.assertNotIn("new", {row["post"]["slug"] for row in first+second})


    def test_browser_document_batches_preserve_permissions_and_transfer_format(self):
        endpoint = reverse("staff-post-export-manager")
        PostVersion.objects.create(post=self.other, version_number=101, is_published=False,
                                   payload={"title_en": "SECRET pending revision"})
        plan = self.client.post(endpoint, {"action": "plan", "scope": "accessible", "category": "all",
                                           "status": "published", "part_size": 20}, format="json")
        self.assertEqual(plan.status_code, 200, plan.data)
        self.assertEqual(plan.data["total"], 1)
        request = {"action": "documents", "token": plan.data["token"], "part": 1}
        response = self.client.post(endpoint, request, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response["Cache-Control"], "private, no-store")
        self.assertEqual(response.data["part"], 1)
        row = response.data["documents"][0]
        self.assertEqual(row["name"], f"jobs/{self.other.pk}-public.json")
        self.assertEqual(row["document"]["post"]["title_en"], "Public")
        legacy = self.documents(self.part(self.plan().data["token"]))[0]
        for document in (row["document"], legacy):
            self.assertTrue(document["_reports"]["seo"].pop("checked_at"))
        self.assertEqual(row["document"], legacy)
        with patch("apps.portal.post_export_manager.MAX_BROWSER_BATCH_BYTES", 1):
            self.assertEqual(self.client.post(endpoint, request, format="json").status_code, 400)
        self.assertEqual(self.part(plan.data["token"]).status_code, 400)
        self.assertEqual(self.client.post(endpoint, {**request, "part": 2}, format="json").status_code, 400)
        self.staff.permissions = []
        self.staff.save(update_fields=["permissions"])
        self.assertEqual(self.client.post(endpoint, request, format="json").status_code, 403)

    def test_browser_batches_cover_complete_selected_membership(self):
        endpoint = reverse("staff-post-export-manager")
        Post.objects.bulk_create([Post(category=self.jobs, slug=f"browser-{i}", title_en=f"Post {i}",
                                        owner_auth_id="staff") for i in range(20)])
        plan = self.client.post(endpoint, {"action": "plan", "scope": "mine", "category": "jobs",
                                           "status": "all", "part_size": 20}, format="json")
        self.assertEqual(plan.status_code, 200, plan.data)
        self.assertEqual(plan.data["total"], 21)
        self.assertEqual(plan.data["parts"], 2)
        with patch("apps.portal.post_export_manager.export_post_payload",
                   side_effect=lambda post, **kwargs: {"post": {"slug": post.slug}}):
            batches = [self.client.post(endpoint, {"action": "documents", "token": plan.data["token"],
                                                   "part": part}, format="json") for part in (1, 2)]
        for batch in batches:
            self.assertEqual(batch.status_code, 200, batch.data)
        names = [row["name"] for batch in batches for row in batch.data["documents"]]
        self.assertEqual(len(names), 21)
        self.assertEqual(len(set(names)), 21)


    def test_explicit_other_post_export_grant_required_and_rechecked(self):
        token = self.plan().data["token"]
        self.staff.permissions = ["posts.export"]
        self.staff.save(update_fields=["permissions"])
        self.assertEqual(self.plan().status_code, 403)
        self.assertEqual(self.part(token).status_code, 403)
        self.assertEqual(self.plan(scope="mine", status="all").status_code, 200)
        self.staff.permissions = ["posts.export_others"]
        self.staff.save(update_fields=["permissions"])
        self.assertEqual(self.plan().status_code, 403)

    def test_admin_published_export_excludes_pending_revision(self):
        PostVersion.objects.create(post=self.other, version_number=101, is_published=False,
                                   payload={"title_en": "Pending title"})
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        plan = self.plan(scope="all", category="jobs", status="published", admin=True)
        docs = self.documents(self.part(plan.data["token"], admin=True))
        self.assertEqual(docs[0]["post"]["title_en"], "Public")
        self.assertFalse(docs[0]["_reports"]["content_audit"]["export_contains_pending_revision"])
        self.assertEqual(docs[0]["_reports"]["content_audit"]["expected_audit_version"], 8)

    def test_quality_filters_and_revision_scope(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        endpoint = reverse("admin-post-export-manager")
        PostVersion.objects.create(post=self.other, version_number=1, content_major=1, content_minor=1,
                                   is_published=False, payload={"title_en": "Edited public"})
        base = {"action": "plan", "scope": "all", "category": "jobs", "status": "edited", "part_size": 100,
                "document": "latest", "seo": "all", "audit": "all", "priority": "all", "issue": "all"}
        plan = self.client.post(endpoint, base, format="json")
        self.assertEqual(plan.status_code, 200, plan.data)
        self.assertEqual(plan.data["total"], 1)
        self.assertEqual(self.documents(self.part(plan.data["token"], admin=True))[0]["post"]["title_en"], "Edited public")
        self.assertEqual(self.client.post(endpoint, {**base, "document": "published"}, format="json").status_code, 400)
        with patch("apps.portal.post_export_manager.enrich_post_rows", side_effect=lambda rows, **kwargs: [row.update(seo_score=80 if row["id"] == self.other.pk else 100) for row in rows]):
            plan = self.client.post(endpoint, {**base, "status": "all", "seo": "90"}, format="json")
        self.assertEqual(plan.status_code, 200, plan.data)
        self.assertEqual(plan.data["total"], 1)
        self.login_staff()
        self.assertEqual(self.client.post(reverse("staff-post-export-manager"), {**base, "scope": "mine"}, format="json").status_code, 403)
