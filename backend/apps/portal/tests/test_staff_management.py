from unittest.mock import patch

from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import (
    Category,
    PortalStaff,
    PortalStaffAudit,
    Post,
    PostVersion,
)
from apps.portal.staff_access import configured_grants

DIRECTORY = {
    "available": True,
    "results": [{"id": "staff-1", "first_name": "Staff", "last_name": "One",
                 "is_active": True, "email_verified": True, "roles": ["user"]}],
}


class StaffManagementTests(APITestCase):
    def setUp(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        self.registry = reverse("admin-staff-registry")
        self.config = reverse("admin-staff-configuration", kwargs={"auth_user_id": "staff-1"})

    def add_staff(self):
        with patch("apps.portal.staff_management.auth_account_page", return_value=DIRECTORY):
            response = self.client.post(self.registry, {"auth_user_id": "staff-1", "auth_page": 1}, format="json")
        self.assertEqual(response.status_code, 201)
        return response

    def test_create_defaults_off_and_audit(self):
        response = self.add_staff()
        self.assertFalse(response.data["is_active"])
        self.assertFalse(response.data["feature_access_enabled"])
        self.assertEqual(response.data["permissions"], [])
        self.assertEqual(response.data["categories"], [])
        self.assertEqual(PortalStaffAudit.objects.get().actor_auth_id, "admin")

    def test_configuration_and_revocation(self):
        self.add_staff()
        grants = {"is_active": True, "permissions": ["posts.create"], "categories": ["jobs"], "auth_page": 1}
        with patch("apps.portal.staff_management.auth_account_page", return_value=DIRECTORY):
            response = self.client.patch(self.config, grants, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data["feature_access_enabled"])
        self.assertEqual(configured_grants(PortalStaff.objects.get()), (["posts.create"], ["jobs"]))
        response = self.client.patch(self.config, {**grants, "is_active": False}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(configured_grants(PortalStaff.objects.get()), ([], []))
        self.assertEqual(PortalStaffAudit.objects.count(), 3)

    def test_privileged_unknown_or_duplicate_grants_rejected(self):
        self.add_staff()
        for permissions in (["posts.publish"], ["staff.manage"], ["posts.create", "posts.create"], [True]):
            response = self.client.patch(self.config, {"is_active": False, "permissions": permissions,
                                                        "categories": ["jobs"]}, format="json")
            self.assertEqual(response.status_code, 400)
        self.assertEqual(PortalStaffAudit.objects.count(), 1)

    def test_directory_missing_account_cannot_enable(self):
        self.add_staff()
        with patch("apps.portal.staff_management.auth_account_page", return_value={"available": True, "results": []}):
            response = self.client.patch(self.config, {"is_active": True, "permissions": ["posts.create"],
                                                        "categories": ["jobs"], "auth_page": 1}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertFalse(PortalStaff.objects.get().is_active)

    def test_cannot_register_admin_account(self):
        with patch("apps.portal.staff_management.auth_account_page", return_value={
            "available": True, "results": [{**DIRECTORY["results"][0], "roles": ["admin"]}],
        }):
            response = self.client.post(self.registry, {"auth_user_id": "staff-1", "auth_page": 1}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertFalse(PortalStaff.objects.exists())

    def test_existing_admin_and_staff_posts_keep_original_creator(self):
        self.add_staff()
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        admin_post = Post.objects.create(category=category, owner_auth_id="admin", title_en="Admin post", slug="admin-post")
        staff_post = Post.objects.create(category=category, owner_auth_id="staff-1", title_en="Staff post", slug="staff-post")
        version = PostVersion.objects.create(post=staff_post, version_number=1, created_by_auth_id="admin", payload={})
        response = self.client.get(reverse("admin-post-creators"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual({row["owner_auth_id"]: row["total"] for row in response.data["rows"]},
                         {"admin": 1, "staff-1": 1})
        response = self.client.get(reverse("admin-creator-posts"), {"auth_user_id": "staff-1"})
        self.assertEqual([row["id"] for row in response.data["rows"]], [staff_post.pk])
        self.assertEqual(self.client.get(self.registry).data["rows"][0]["created_posts"], 1)
        self.assertEqual(self.client.delete(self.config).status_code, 405)
        # Even direct registry removal cannot cascade to content or attribution.
        PortalStaff.objects.get().delete()
        self.assertTrue(Post.objects.filter(pk=admin_post.pk, owner_auth_id="admin").exists())
        self.assertTrue(Post.objects.filter(pk=staff_post.pk, owner_auth_id="staff-1").exists())
        self.assertTrue(PostVersion.objects.filter(pk=version.pk, created_by_auth_id="admin").exists())
        self.assertEqual(PortalStaffAudit.objects.count(), 1)

    def test_staff_cannot_access_admin_or_publish(self):
        self.add_staff()
        PortalStaff.objects.filter(pk="staff-1").update(is_active=True, permissions=["posts.create"], categories=["jobs"])
        self.client.force_authenticate(user=ExternalAuthUser("staff-1", {"roles": ["user"]}))
        for url in (self.registry, reverse("admin-post-creators"), reverse("admin-creator-posts"),
                    reverse("admin-post-listing"), reverse("admin-content-list", kwargs={"kind": "jobs"})):
            self.assertEqual(self.client.get(url).status_code, 403)
        self.assertEqual(self.client.patch(self.config, {}, format="json").status_code, 403)
        self.assertEqual(self.client.post(reverse("admin-post-review", kwargs={"post_id": 1}),
                                          {"status": "published"}, format="json").status_code, 403)

    def test_bad_stored_permissions_fail_closed(self):
        self.add_staff()
        PortalStaff.objects.filter(pk="staff-1").update(is_active=True, permissions=["posts.publish"], categories=["jobs"])
        self.assertEqual(configured_grants(PortalStaff.objects.get()), ([], []))

    def test_directory_eligible_accounts_and_registered_status(self):
        self.add_staff()
        eligible = DIRECTORY["results"][0]
        directory = {"available": True, "has_next": True, "results": [
            eligible, {**eligible, "id": "staff-2"},
            {**eligible, "id": "admin-2", "roles": ["admin"]},
            {**eligible, "id": "inactive", "is_active": False},
            {**eligible, "id": "unverified", "email_verified": False},
        ]}
        with patch("apps.portal.staff_management.auth_account_page", return_value=directory) as fetch:
            response = self.client.get(reverse("admin-staff-accounts"), {"page": 2})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(fetch.call_args.args[1], 2)
        self.assertTrue(response.data["has_next"])
        self.assertEqual({row["auth_user_id"]: row["registered"] for row in response.data["rows"]},
                         {"staff-1": True, "staff-2": False})

    def test_directory_unavailable_is_not_empty_success(self):
        with patch("apps.portal.staff_management.auth_account_page", return_value={"available": False}):
            response = self.client.get(reverse("admin-staff-accounts"))
        self.assertFalse(response.data["available"])
        self.assertEqual(response.data["rows"], [])

    def test_staff_statistics_and_audit_are_private(self):
        self.add_staff()
        category = Category.objects.create(name_en="Jobs", slug="jobs")
        Post.objects.create(category=category, owner_auth_id="staff-1", title_en="Draft", slug="staff-draft")
        Post.objects.create(category=category, owner_auth_id="admin", title_en="Admin", slug="admin-draft")
        self.assertEqual(self.client.get(self.registry).data["post_counts"]["total"], 1)
        activity = reverse("admin-staff-activity")
        response = self.client.get(activity, {"auth_user_id": "staff-1"})
        self.assertEqual(response.data["total"], 1)
        self.assertEqual(response.data["rows"][0]["action"], "created")
        self.assertIn("no-store", response["Cache-Control"])
        self.client.force_authenticate(user=ExternalAuthUser("staff-1", {"roles": ["user"]}))
        for url in (activity, reverse("admin-staff-accounts")):
            self.assertEqual(self.client.get(url).status_code, 403)

    def test_role_ceiling_and_owner_protection(self):
        self.add_staff()
        base = {"is_active": False, "categories": ["jobs"], "permissions": []}
        for role in ("main_admin", "owner", "unknown"):
            self.assertEqual(self.client.patch(self.config, {**base, "role": role}, format="json").status_code, 400)
        self.assertEqual(self.client.patch(self.config, {**base, "role": "family_member", "permissions": ["posts.create"]}, format="json").status_code, 400)
        with patch("apps.portal.staff_management.auth_account_page", return_value=DIRECTORY):
            result = self.client.patch(self.config, {**base, "is_active": True, "auth_page": 1, "role": "administrator", "permissions": ["posts.create"]}, format="json")
        self.assertEqual(result.status_code, 200, result.data)
        self.assertEqual(result.data["role"], "administrator")
        self.client.force_authenticate(user=ExternalAuthUser("staff-1", {"roles": ["user"], "email_verified": True, "is_deletion_scheduled": False}))
        self.assertEqual(self.client.get(self.registry).status_code, 403)
        self.assertEqual(self.client.patch(self.config, base, format="json").status_code, 403)

    def test_export_permissions_are_visible_and_explicitly_assignable_without_custom_role(self):
        self.add_staff()
        registry = self.client.get(self.registry).data
        grants = {"posts.export", "posts.export_others"}
        self.assertTrue(grants.issubset(registry["implemented_permissions"]))
        for role in registry["roles"]:
            self.assertTrue(grants.issubset(role["allowed_permissions"]), role["value"])
            if role["value"] != "administrator":
                self.assertFalse(grants.intersection(role["permissions"]), role["value"])
        with patch("apps.portal.staff_management.auth_account_page", return_value=DIRECTORY):
            response = self.client.patch(self.config, {"is_active": True, "role": "family_member",
                "permissions": ["posts.export_others"], "categories": ["jobs"], "auth_page": 1}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(configured_grants(PortalStaff.objects.get()), (["posts.export_others"], ["jobs"]))

    def test_custom_legacy_and_read_only_ceiling(self):
        self.add_staff()
        staff = PortalStaff.objects.get()
        self.assertEqual(staff.role, "custom")
        staff.is_active = True
        staff.permissions = ["posts.create"]
        staff.categories = ["jobs"]
        self.assertEqual(configured_grants(staff), (["posts.create"], ["jobs"]))
        staff.role = "viewer"
        self.assertEqual(configured_grants(staff), ([], ["jobs"]))
        staff.role = "family_member"
        self.assertEqual(configured_grants(staff), ([], ["jobs"]))


    def test_legacy_management_grants_never_enable_delegated_access(self):
        from apps.portal.staff_access import (
            IMPLEMENTED_STAFF_PERMISSIONS,
            ROLE_PRESETS,
            effective_grants,
        )
        self.add_staff()
        staff = PortalStaff.objects.get()
        staff.is_active = True
        staff.categories = ["jobs"]
        staff.permissions = ["tags.manage", "contact.manage", "comments.manage",
                             "questions.manage", "reports.manage", "posts.create"]
        self.assertEqual(effective_grants(staff), (["posts.create"], ["jobs"]))
        for role, permissions in ROLE_PRESETS.items():
            self.assertTrue(set(permissions).issubset(IMPLEMENTED_STAFF_PERMISSIONS), role)
        staff.permissions.append("comments.manage.delegated")
        self.assertEqual(set(effective_grants(staff)[0]), {"posts.create", "comments.manage.delegated"})
        staff.role = "viewer"
        self.assertEqual(effective_grants(staff)[0], [])
        staff.is_active = False
        self.assertEqual(effective_grants(staff), ([], []))


    def test_direct_search_and_verification_do_not_use_directory_pages(self):
        endpoint = reverse("admin-staff-accounts")
        found = {**DIRECTORY, "count": 1, "has_next": False}
        with patch("apps.portal.staff_management.auth_staff_lookup", return_value=found) as lookup:
            search = self.client.post(endpoint, {"q": "Staff One", "page": 1}, format="json")
            self.assertEqual(search.status_code, 200)
            self.assertEqual(search.data["rows"][0]["auth_user_id"], "staff-1")
            self.assertEqual(lookup.call_args.kwargs["q"], "Staff One")
            created = self.client.post(self.registry, {"auth_user_id": "staff-1", "auth_lookup": True}, format="json")
            self.assertEqual(created.status_code, 201)
            self.assertFalse(created.data["is_active"])
            exact = self.client.post(endpoint, {"identity": "staff-1"}, format="json")
            self.assertEqual(exact.data["rows"][0]["auth_user_id"], "staff-1")
            saved = self.client.patch(self.config, {"is_active": True, "permissions": ["posts.create"], "categories": ["jobs"], "auth_lookup": True}, format="json")
            self.assertEqual(saved.status_code, 200)
            self.assertEqual(lookup.call_args.kwargs["identity"], "staff-1")
        with patch("apps.portal.staff_management.auth_staff_lookup", return_value={"available": False}):
            refused = self.client.patch(self.config, {"is_active": True, "permissions": [], "categories": [], "auth_lookup": True}, format="json")
            self.assertEqual(refused.status_code, 400)
        self.client.force_authenticate(user=ExternalAuthUser("staff-1", {"roles": ["user"]}))
        self.assertEqual(self.client.post(endpoint, {"q": "Staff"}, format="json").status_code, 403)
