from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import (
    Category,
    PortalStaff,
    Post,
    PostVersion,
    StaffSubmission,
    StaffSubmissionEvent,
)

VERIFIED = {"roles": ["user"], "email_verified": True, "is_deletion_scheduled": False}


class StaffSubmissionTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.jobs = Category.objects.create(name_en="Jobs", slug="jobs")
        Category.objects.create(name_en="Exams", slug="exams")
        PortalStaff.objects.create(auth_user_id="staff", is_active=True, categories=["jobs"],
                                   permissions=["posts.create", "posts.import", "posts.edit_own", "posts.submit"])
        cls.original = Post.objects.create(category=cls.jobs, owner_auth_id="staff", title_en="Original",
                                           slug="original", status=Post.Status.PUBLISHED, published_at=timezone.now())

    def staff(self, identity="staff"):
        self.client.force_authenticate(user=ExternalAuthUser(identity, VERIFIED))

    def admin(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))

    def document(self, slug="new-job", title="New job", category="jobs"):
        return {"schema_version": "1.0", "category": category, "post": {"title_en": title, "slug": slug}}

    def create(self, document=None, **extra):
        self.staff()
        if "target_post_id" in extra:
            source = self.client.get(reverse("staff-revision-source", args=[extra["target_post_id"]]))
            self.assertEqual(source.status_code, 200, source.data)
            extra["base_token"] = source.data["base_token"]
        response = self.client.post(reverse("staff-submissions"), {"document": document or self.document(), **extra}, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        return response.data

    def act(self, row, action, admin=False, **extra):
        if admin:
            self.admin()
        else:
            self.staff()
        name = "admin-staff-submission-detail" if admin else "staff-submission-detail"
        return self.client.patch(reverse(name, args=[row["id"]]), {"revision": row["revision"], "action": action, **extra}, format="json")

    def test_new_post_requires_approval_and_preserves_creator(self):
        item = self.create()
        self.assertFalse(Post.objects.filter(slug="new-job").exists())
        self.assertEqual(self.act(item, "publish", admin=True).status_code, 400)
        submitted = self.act(item, "submit").data
        self.assertEqual(submitted["status"], "pending_review")
        self.assertEqual(self.act(submitted, "save", document=self.document()).status_code, 400)
        self.assertEqual(self.act(submitted, "publish").status_code, 400)
        approved = self.act(submitted, "approve", admin=True).data
        self.assertEqual(approved["status"], "approved")
        self.assertFalse(Post.objects.filter(slug="new-job").exists())
        PortalStaff.objects.filter(pk="staff").delete()
        response = self.act(approved, "publish", admin=True)
        self.assertEqual(response.status_code, 200, response.data)
        post = Post.objects.get(slug="new-job")
        self.assertEqual(post.owner_auth_id, "staff")
        self.assertEqual(post.published_by_auth_id, "admin")
        self.assertEqual(PostVersion.objects.get(post=post).created_by_auth_id, "staff")
        self.assertEqual(StaffSubmissionEvent.objects.filter(submission_id=item["id"]).count(), 4)

    def test_published_revision_stays_private_until_publish(self):
        item = self.create(self.document("original", "Revised"), target_post_id=self.original.pk)
        submitted = self.act(item, "submit").data
        approved = self.act(submitted, "approve", admin=True).data
        self.original.refresh_from_db()
        self.assertEqual(self.original.title_en, "Original")
        response = self.act(approved, "publish", admin=True)
        self.assertEqual(response.status_code, 200, response.data)
        self.original.refresh_from_db()
        self.assertEqual(self.original.title_en, "Revised")
        self.assertEqual(self.original.owner_auth_id, "staff")
        self.assertEqual(self.original.versions.count(), 2)

    def test_changed_live_post_blocks_stale_publication(self):
        item = self.create(self.document("original", "Revised"), target_post_id=self.original.pk)
        approved = self.act(self.act(item, "submit").data, "approve", admin=True).data
        self.original.title_en = "Admin change"
        self.original.save()
        self.assertEqual(self.act(approved, "publish", admin=True).status_code, 400)
        self.original.refresh_from_db()
        self.assertEqual(self.original.title_en, "Admin change")

    def test_return_and_resubmit_with_revision_check(self):
        item = self.create()
        submitted = self.act(item, "submit").data
        returned = self.act(submitted, "request_changes", admin=True, note="Check details").data
        self.assertEqual(returned["status"], "changes_requested")
        self.assertEqual(self.act(item, "save", document=self.document()).status_code, 400)
        updated = self.act(returned, "save", document=self.document(title="Corrected")).data
        self.assertEqual(updated["title"], "Corrected")
        self.assertEqual(self.act(updated, "submit").data["status"], "pending_review")

    def test_category_and_ownership_and_admin_bypass(self):
        self.staff()
        endpoint = reverse("staff-submissions")
        self.assertEqual(self.client.post(endpoint, {"document": self.document(category="exams")}, format="json").status_code, 403)
        item = self.create()
        self.assertEqual(self.client.get(reverse("admin-staff-submissions")).status_code, 403)
        other = Post.objects.create(category=self.jobs, owner_auth_id="other", title_en="Other", slug="other")
        self.assertEqual(self.client.post(endpoint, {"document": self.document("other"), "target_post_id": other.pk}, format="json").status_code, 403)
        PortalStaff.objects.create(auth_user_id="other", is_active=True, categories=["jobs"], permissions=["posts.create"])
        self.staff("other")
        self.assertEqual(self.client.get(reverse("staff-submission-detail", args=[item["id"]])).status_code, 404)

    def test_import_is_atomic_and_never_public(self):
        self.staff()
        endpoint = reverse("staff-submission-import")
        response = self.client.post(endpoint, [self.document(), self.document(category="exams")], format="json")
        self.assertEqual(response.status_code, 403)
        self.assertFalse(StaffSubmission.objects.exists())
        response = self.client.post(endpoint, [self.document(), self.document("second-job")], format="json")
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(StaffSubmission.objects.count(), 2)
        self.assertFalse(Post.objects.filter(slug__in=["new-job", "second-job"]).exists())

    def test_import_progress_respects_staff_permission_and_rollback(self):
        from uuid import uuid4
        self.staff()
        endpoint = reverse("staff-submission-import")
        run_id = str(uuid4())
        result = self.client.post(endpoint, self.document(), format="json",
                                  HTTP_X_VALIDATE_IMPORT="1", HTTP_X_IMPORT_RUN=run_id)
        self.assertEqual(result.status_code, 200, result.data)
        self.assertFalse(StaffSubmission.objects.exists())
        progress = self.client.get(endpoint + "?progress=" + run_id)
        self.assertEqual(progress.data["progress"], {"processed": 1, "total": 1, "phase": "finalizing"})
        PortalStaff.objects.filter(pk="staff").update(is_active=False)
        self.assertEqual(self.client.get(endpoint + "?progress=" + run_id).status_code, 403)

    def test_identical_private_draft_import_is_unchanged(self):
        document = self.document()
        item = self.create(document)
        url = reverse("staff-submission-detail", args=[item["id"]])
        body = {"revision": item["revision"], "action": "validate_import", "document": document}
        preview = self.client.patch(url, body, format="json")
        self.assertEqual(preview.status_code, 200, preview.data)
        self.assertEqual(preview.data["action"], "unchanged")
        body["action"] = "import"
        saved = self.client.patch(url, body, format="json")
        self.assertEqual(saved.status_code, 200, saved.data)
        self.assertEqual(saved.data["action"], "unchanged")
        self.assertEqual(saved.data["revision"], item["revision"])

    def test_revocation_blocks_submission_and_import(self):
        item = self.create()
        PortalStaff.objects.filter(pk="staff").update(is_active=False)
        self.assertEqual(self.act(item, "submit").status_code, 403)
        self.assertEqual(self.client.post(reverse("staff-submission-import"), self.document(), format="json").status_code, 403)

    def test_stale_source_before_creation_is_rejected(self):
        self.staff()
        source = self.client.get(reverse("staff-revision-source", args=[self.original.pk]))
        self.assertEqual(source.status_code, 200)
        self.original.title_en = "Changed during staff editing"
        self.original.save()
        response = self.client.post(reverse("staff-submissions"), {
            "document": self.document("original", "Staff proposal"),
            "target_post_id": self.original.pk, "base_token": source.data["base_token"],
        }, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertFalse(StaffSubmission.objects.exists())

    def test_non_object_review_payload_rejected(self):
        item = self.create()
        response = self.client.patch(reverse("staff-submission-detail", args=[item["id"]]), [], format="json")
        self.assertEqual(response.status_code, 400)

    def test_withdraw_and_discard_under_review_never_touch_original(self):
        PortalStaff.objects.filter(pk="staff").update(permissions=["posts.create", "posts.edit_own", "posts.submit", "posts.delete_own_drafts"])
        item = self.create(self.document("original", "Revised"), target_post_id=self.original.pk)
        submitted = self.act(item, "submit").data
        withdrawn = self.act(submitted, "withdraw")
        self.assertEqual(withdrawn.status_code, 200, withdrawn.data)
        self.assertEqual(withdrawn.data["status"], "draft")
        self.assertEqual(self.act(submitted, "approve", admin=True).status_code, 400)
        resubmitted = self.act(withdrawn.data, "submit").data
        discarded = self.act(resubmitted, "discard")
        self.assertEqual(discarded.status_code, 200, discarded.data)
        self.assertEqual(self.act(resubmitted, "approve", admin=True).status_code, 400)
        self.original.refresh_from_db()
        self.assertEqual(self.original.title_en, "Original")
        self.staff()
        self.assertEqual(self.client.get(reverse("staff-submission-preview", args=[item["id"]])).status_code, 404)

    def test_approved_and_published_submissions_are_locked_for_staff(self):
        PortalStaff.objects.filter(pk="staff").update(permissions=["posts.create", "posts.edit_own", "posts.submit", "posts.delete_own_drafts"])
        item = self.create(self.document("original", "Revised"), target_post_id=self.original.pk)
        approved = self.act(self.act(item, "submit").data, "approve", admin=True).data
        before = StaffSubmission.objects.get(pk=item["id"])
        for action in ("withdraw", "discard", "submit"):
            self.assertEqual(self.act(approved, action).status_code, 400)
        self.assertEqual(self.act(approved, "save", document=self.document("original", "Changed")).status_code, 400)
        after = StaffSubmission.objects.get(pk=item["id"])
        self.assertEqual(after.revision, before.revision)
        self.assertEqual(after.document, before.document)
        self.assertEqual(after.status, "approved")
        self.staff()
        preview = self.client.get(reverse("staff-submission-preview", args=[item["id"]]))
        self.assertFalse(preview.data["preview_actions"]["can_edit"])
        self.assertFalse(preview.data["preview_actions"]["can_submit"])
        self.original.refresh_from_db()
        self.assertEqual(self.original.title_en, "Original")
        published = self.act(approved, "publish", admin=True)
        self.assertEqual(published.status_code, 200, published.data)
        self.assertEqual(self.act(published.data, "withdraw").status_code, 400)
        self.assertEqual(self.act(published.data, "discard").status_code, 400)
        self.original.refresh_from_db()
        self.assertEqual(self.original.title_en, "Revised")
        self.assertTrue(self.original.versions.filter(is_published=True).exists())

    def test_admin_can_return_approved_submission_for_changes(self):
        item = self.create()
        approved = self.act(self.act(item, "submit").data, "approve", admin=True).data
        returned = self.act(approved, "request_changes", admin=True, note="Correct details")
        self.assertEqual(returned.status_code, 200, returned.data)
        self.assertEqual(returned.data["status"], "changes_requested")
        self.assertEqual(self.act(returned.data, "save", document=self.document(title="Corrected")).status_code, 200)

    def test_content_versions_do_not_increment_on_review_events(self):
        item = self.create()
        self.assertEqual(item["content_version"], "0.01")
        saved = self.act(item, "save", document=self.document(title="Corrected")).data
        self.assertEqual(saved["content_version"], "0.01")
        same = self.act(saved, "save", document=self.document(title="Corrected")).data
        self.assertEqual(same["content_version"], "0.01")
        self.assertEqual(same["revision"], saved["revision"])
        self.assertEqual(len(same["events"]), len(saved["events"]))
        changed_again = self.act(same, "save", document=self.document(title="Corrected twice")).data
        self.assertEqual(changed_again["content_version"], "0.01")
        self.assertGreater(changed_again["revision"], same["revision"])
        submitted = self.act(changed_again, "submit").data
        self.assertEqual(submitted["content_version"], "0.01")
        approved = self.act(submitted, "approve", admin=True).data
        self.assertEqual(approved["content_version"], "0.01")
        published = self.act(approved, "publish", admin=True).data
        self.assertEqual(published["content_version"], "0.01")


    def test_two_staff_revisions_share_counter_and_stale_approval_is_blocked(self):
        first = self.create(self.document("original", "First"), target_post_id=self.original.pk)
        self.assertEqual(first["content_version"], "1.01")
        PortalStaff.objects.create(auth_user_id="other", is_active=True, categories=["jobs"],
                                   permissions=["posts.edit_others", "posts.submit"])
        self.staff("other")
        source = self.client.get(reverse("staff-revision-source", args=[self.original.pk]))
        response = self.client.post(reverse("staff-submissions"), {
            "document": self.document("original", "Second"),
            "target_post_id": self.original.pk, "base_token": source.data["base_token"],
        }, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        second = response.data
        self.assertEqual(second["content_version"], "1.02")
        preview = self.client.get(reverse("staff-submission-preview", args=[second["id"]]))
        self.assertEqual(preview.data["live_version"], "1.00")
        submitted_second = self.client.patch(reverse("staff-submission-detail", args=[second["id"]]),
            {"revision": second["revision"], "action": "submit"}, format="json")
        self.assertEqual(submitted_second.status_code, 200, submitted_second.data)
        saved_first = self.act(first, "save", document=self.document("original", "First updated")).data
        self.assertEqual(saved_first["content_version"], "1.01")
        approved = self.act(self.act(saved_first, "submit").data, "approve", admin=True).data
        published = self.act(approved, "publish", admin=True)
        self.assertEqual(published.status_code, 200, published.data)
        self.assertEqual(published.data["content_version"], "1.01")
        self.assertEqual(self.act(submitted_second.data, "approve", admin=True).status_code, 400)
        self.original.refresh_from_db()
        self.assertEqual(self.original.title_en, "First updated")
        next_item = self.create(self.document("original", "Next"), target_post_id=self.original.pk)
        self.assertEqual(next_item["content_version"], "1.03")


    def test_stale_revision_requires_explicit_comparison_and_preserves_history(self):
        item = self.create(self.document("original", "My draft"), target_post_id=self.original.pk)
        submitted = self.act(item, "submit").data
        self.original.title_en = "New live title"
        self.original.save()
        self.staff()
        url = reverse("staff-submission-preview", args=[item["id"]])
        preview = self.client.get(url).data
        conflict = preview["revision_conflict"]
        self.assertTrue(preview["preview_actions"]["can_rebase"])
        self.assertFalse(preview["preview_actions"]["can_submit"])
        self.assertIn("title_en", {field["key"] for field in conflict["fields"]})
        body = {"revision": submitted["revision"], "action": "rebase",
                "base_token": conflict["token"], "choices": {}}
        endpoint = reverse("staff-submission-detail", args=[item["id"]])
        self.assertEqual(self.client.patch(endpoint, body, format="json").status_code, 400)
        body["choices"] = {field["key"]: "draft" for field in conflict["fields"]}
        result = self.client.patch(endpoint, body, format="json")
        self.assertEqual(result.status_code, 200, result.data)
        self.assertEqual(result.data["status"], "draft")
        self.assertEqual(result.data["content_version"], "1.02")
        self.assertEqual(result.data["title"], "My draft")
        self.assertIsNone(self.client.get(url).data["revision_conflict"])
        self.assertTrue(StaffSubmissionEvent.objects.filter(submission_id=item["id"], action="submit").exists())
        self.assertTrue(StaffSubmissionEvent.objects.filter(submission_id=item["id"], action="rebase").exists())
        self.original.refresh_from_db()
        self.assertEqual(self.original.title_en, "New live title")


    def test_admin_draft_does_not_block_private_staff_work_or_leak(self):
        self.admin()
        version_url = reverse("admin-post-versions", args=[self.original.pk])
        admin_draft = self.client.post(version_url, {"title_en": "Private admin draft", "slug": "original"}, format="json")
        self.assertEqual(admin_draft.status_code, 200, admin_draft.data)
        self.staff()
        source = self.client.get(reverse("staff-revision-source", args=[self.original.pk]))
        self.assertEqual(source.status_code, 200, source.data)
        self.assertEqual(source.data["document"]["post"]["title_en"], "Original")
        self.assertTrue(source.data["admin_revision_pending"])
        item = self.create(self.document("original", "Staff draft"), target_post_id=self.original.pk)
        self.assertEqual(item["content_version"], "1.02")
        submitted = self.act(item, "submit").data
        approved = self.act(submitted, "approve", admin=True).data
        self.assertEqual(self.act(approved, "publish", admin=True).status_code, 400)
        self.original.refresh_from_db()
        self.assertEqual(self.original.title_en, "Original")
        self.admin()
        published = self.client.post(reverse("admin-post-version-publish", args=[self.original.pk, admin_draft.data["id"]]), {}, format="json")
        self.assertEqual(published.status_code, 200, published.data)
        self.assertEqual(self.act(approved, "publish", admin=True).status_code, 400)

    def test_staff_revision_author_is_not_publisher_or_original_owner(self):
        PortalStaff.objects.create(auth_user_id="other", display_name="Other Staff", is_active=True,
                                   categories=["jobs"], permissions=["posts.edit_others", "posts.submit"])
        self.staff("other")
        source = self.client.get(reverse("staff-revision-source", args=[self.original.pk]))
        response = self.client.post(reverse("staff-submissions"), {
            "document": self.document("original", "Other revision"),
            "target_post_id": self.original.pk, "base_token": source.data["base_token"],
        }, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["author_label"], "Other Staff")
        submitted = self.client.patch(reverse("staff-submission-detail", args=[response.data["id"]]),
            {"revision": response.data["revision"], "action": "submit"}, format="json")
        self.assertEqual(submitted.status_code, 200, submitted.data)
        approved = self.act(submitted.data, "approve", admin=True).data
        published = self.act(approved, "publish", admin=True)
        self.assertEqual(published.status_code, 200, published.data)
        self.original.refresh_from_db()
        self.assertEqual(self.original.owner_auth_id, "staff")
        live = self.original.versions.get(is_published=True)
        self.assertEqual(live.created_by_auth_id, "other")
        self.assertEqual(live.published_by_auth_id, "admin")


    def test_revision_base_document_is_preserved_in_history(self):
        item = self.create(self.document("original", "First proposal"), target_post_id=self.original.pk)
        saved = StaffSubmission.objects.get(pk=item["id"])
        self.assertEqual(saved.base_document["post"]["title_en"], "Original")
        self.assertEqual(saved.events.get(action="created").base_document, saved.base_document)
        changed = self.act(item, "save", document=self.document("original", "Second proposal"))
        self.assertEqual(changed.status_code, 200, changed.data)
        saved.refresh_from_db()
        self.assertEqual(saved.base_document["post"]["title_en"], "Original")
        self.assertEqual(saved.events.get(action="save").base_document, saved.base_document)


    def test_stale_approved_revision_can_rebase_and_requires_review_again(self):
        item = self.create(self.document("original", "Staff title"), target_post_id=self.original.pk)
        approved = self.act(self.act(item, "submit").data, "approve", admin=True).data
        self.original.summary_en = "New live summary"
        self.original.save()
        self.staff()
        preview = self.client.get(reverse("staff-submission-preview", args=[item["id"]])).data
        conflict = preview["revision_conflict"]
        self.assertTrue(preview["preview_actions"]["can_rebase"])
        self.assertEqual(conflict["fields"], [])
        self.assertIn("title_en", conflict["automatic_fields"])
        result = self.act(approved, "rebase", base_token=conflict["token"], choices={})
        self.assertEqual(result.status_code, 200, result.data)
        self.assertEqual(result.data["status"], "draft")
        self.assertEqual(result.data["document"]["post"]["summary_en"], "New live summary")
        self.assertEqual(result.data["title"], "Staff title")
        self.assertTrue(StaffSubmissionEvent.objects.filter(submission_id=item["id"], action="approve").exists())


    def test_approve_and_publish_is_atomic_and_keeps_version(self):
        item = self.create()
        submitted = self.act(item, "submit").data
        published = self.act(submitted, "approve_publish", admin=True)
        self.assertEqual(published.status_code, 200, published.data)
        self.assertEqual(published.data["status"], "published")
        self.assertEqual(published.data["content_version"], submitted["content_version"])
        self.assertEqual(list(StaffSubmissionEvent.objects.filter(submission_id=item["id"]).order_by("pk").values_list("action", flat=True)),
                         ["created", "submit", "approve", "publish"])

    def test_reopen_approval_requires_fresh_review(self):
        item = self.create()
        approved = self.act(self.act(item, "submit").data, "approve", admin=True).data
        reopened = self.act(approved, "reopen", admin=True, note="Review again")
        self.assertEqual(reopened.status_code, 200, reopened.data)
        self.assertEqual(reopened.data["status"], "pending_review")
        self.assertEqual(reopened.data["content_version"], approved["content_version"])
        self.assertEqual(self.act(reopened.data, "publish", admin=True).status_code, 400)
        self.assertEqual(self.act(reopened.data, "approve", admin=True).status_code, 200)


    def test_published_contribution_remains_in_own_submissions(self):
        item = self.create()
        published = self.act(self.act(item, "submit").data, "approve_publish", admin=True)
        self.assertEqual(published.status_code, 200, published.data)
        self.staff()
        result = self.client.get(reverse("staff-submissions"), {"status": "published"})
        self.assertEqual(result.status_code, 200, result.data)
        self.assertEqual([row["id"] for row in result.data["rows"]], [item["id"]])

    def test_outdated_filter_detects_revision_behind_live_version(self):
        first = self.create(self.document("original", "First"), target_post_id=self.original.pk)
        second = self.create(self.document("original", "Second"), target_post_id=self.original.pk)
        result = self.act(self.act(second, "submit").data, "approve_publish", admin=True)
        self.assertEqual(result.status_code, 200, result.data)
        self.staff()
        response = self.client.get(reverse("staff-submissions"), {"status": "outdated"})
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual([row["id"] for row in response.data["rows"]], [first["id"]])


    def test_explicit_competing_draft_confirmation_preserves_history(self):
        self.admin()
        admin_draft = self.client.post(reverse("admin-post-versions", args=[self.original.pk]),
                                       {"title_en": "Private administrator draft", "slug": "original"}, format="json")
        self.assertEqual(admin_draft.status_code, 200, admin_draft.data)
        item = self.create(self.document("original", "Staff correction"), target_post_id=self.original.pk)
        approved = self.act(self.act(item, "submit").data, "approve", admin=True).data
        self.assertEqual(self.act(approved, "publish", admin=True, preserve_admin_draft=0).status_code, 400)
        published = self.act(approved, "publish", admin=True, preserve_admin_draft=admin_draft.data["id"])
        self.assertEqual(published.status_code, 200, published.data)
        self.assertEqual(published.data["content_version"], approved["content_version"])
        self.assertEqual(self.original.versions.get(pk=admin_draft.data["id"]).payload["title_en"], "Private administrator draft")
        self.original.refresh_from_db()
        self.assertEqual(self.original.title_en, "Staff correction")


    def test_shared_editor_payload_stays_private(self):
        self.staff()
        response = self.client.post(reverse("staff-submissions"), {
            "category": "jobs", "editor_post": {"title_en": "Shared editor draft", "slug": "shared-editor",
                "related_posts": [{"target_post_id": self.original.pk, "relation_type": "suggested", "sort_order": 0}]},
        }, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        item = response.data
        self.assertFalse(Post.objects.filter(slug="shared-editor").exists())
        detail = self.client.get(reverse("staff-submission-detail", args=[item["id"]]), {"editor": "1"})
        self.assertEqual(detail.status_code, 200, detail.data)
        self.assertEqual(detail.data["editor_post"]["related_posts"][0]["target_post_id"], self.original.pk)
        self.assertTrue(detail.data["editor_actions"]["can_edit"])
        updated = self.act(item, "save", editor_post={"title_en": "Corrected draft", "slug": "shared-editor"})
        self.assertEqual(updated.status_code, 200, updated.data)
        self.assertEqual(self.act(item, "save", editor_post={"title_en": "Stale", "slug": "shared-editor"}).status_code, 400)

    def test_shared_editor_library_does_not_expose_private_posts(self):
        private = Post.objects.create(category=self.jobs, owner_auth_id="other", title_en="Private", slug="private")
        self.staff()
        response = self.client.get(reverse("staff-editor-library"))
        self.assertEqual(response.status_code, 200)
        self.assertIn(self.original.pk, [item["id"] for item in response.data])
        self.assertNotIn(private.pk, [item["id"] for item in response.data])
        response = self.client.post(reverse("staff-submissions"), {"category": "jobs", "editor_post": {
            "title_en": "Blocked", "slug": "blocked", "related_posts": [
                {"target_post_id": private.pk, "relation_type": "suggested"}]}}, format="json")
        self.assertEqual(response.status_code, 400)
        PortalStaff.objects.filter(pk="staff").update(permissions=[])
        self.assertEqual(self.client.get(reverse("staff-editor-library")).status_code, 403)
