from unittest.mock import patch

from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, PortalStaff, Post, PostStatusHistory


class AdminBulkPostActionsTests(APITestCase):
    def setUp(self):
        jobs = Category.objects.create(slug="jobs", name_en="Jobs")
        self.draft = Post.objects.create(category=jobs, slug="selected-draft", title_en="Selected draft")
        self.live = Post.objects.create(category=jobs, slug="selected-live", title_en="Selected published",
                                        status=Post.Status.PUBLISHED, published_at=timezone.now())
        self.other = Post.objects.create(category=jobs, slug="unselected", title_en="Unselected")
        PortalStaff.objects.create(auth_user_id="staff", is_active=True, categories=["jobs"],
                                   permissions=["posts.create", "posts.edit_own", "posts.edit_others"])
        for name in ("queue_indexnow", "queue_google_indexing"):
            mocked = patch("apps.portal.views." + name)
            mocked.start()
            self.addCleanup(mocked.stop)

    def publish(self, post):
        return self.client.post(reverse("admin-post-review", args=[post.pk]),
                                {"status": "published", "only_unpublished": True}, format="json")

    def delete(self, post):
        return self.client.delete(reverse("admin-selected-post-delete", args=[post.pk]))

    def admin(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))

    def test_guest_and_staff_cannot_use_admin_publication_or_delete(self):
        self.assertIn(self.publish(self.draft).status_code, (401, 403))
        self.assertIn(self.delete(self.live).status_code, (401, 403))
        self.client.force_authenticate(user=ExternalAuthUser("staff", {
            "roles": ["user"], "email_verified": True, "is_deletion_scheduled": False,
        }))
        self.assertEqual(self.publish(self.draft).status_code, 403)
        self.assertEqual(self.delete(self.live).status_code, 403)
        self.draft.refresh_from_db()
        self.assertEqual(self.draft.status, Post.Status.DRAFT)
        self.assertTrue(Post.objects.filter(pk=self.live.pk).exists())

    def test_publish_preserves_version_history_and_skips_live_posts(self):
        self.admin()
        response = self.publish(self.draft)
        self.assertEqual(response.status_code, 200, response.data)
        self.draft.refresh_from_db()
        self.assertEqual(self.draft.status, Post.Status.PUBLISHED)
        self.assertTrue(self.draft.versions.filter(is_published=True).exists())
        self.assertTrue(PostStatusHistory.objects.filter(post=self.draft, new_status=Post.Status.PUBLISHED).exists())
        date = self.draft.published_at
        count = self.draft.versions.count()
        self.assertEqual(self.publish(self.draft).status_code, 200)
        self.draft.refresh_from_db()
        self.assertEqual(self.draft.published_at, date)
        self.assertEqual(self.draft.versions.count(), count)
        previous = self.live.published_at
        self.assertEqual(self.publish(self.live).status_code, 200)
        self.live.refresh_from_db()
        self.assertEqual(self.live.published_at, previous)
        self.other.refresh_from_db()
        self.assertEqual(self.other.status, Post.Status.DRAFT)

    def test_selected_edited_revision_publishes_only_expected_version(self):
        from apps.portal.content_versions import baseline, save_draft
        from apps.portal.serializers import PostWriteSerializer

        self.admin()
        canonical = dict(PostWriteSerializer(self.live).data)
        baseline(self.live, canonical, "admin")
        version = save_draft(self.live, {**canonical, "title_en": "Updated selected title"}, "admin")
        url = reverse("admin-post-review", args=[self.live.pk])
        stale = self.client.post(url, {"status": "published",
                                       "expected_pending_version_number": version.version_number + 1}, format="json")
        self.assertEqual(stale.status_code, 400)
        self.live.refresh_from_db()
        self.assertEqual(self.live.title_en, "Selected published")
        result = self.client.post(url, {"status": "published",
                                        "expected_pending_version_number": version.version_number}, format="json")
        self.assertEqual(result.status_code, 200, result.data)
        self.live.refresh_from_db()
        self.other.refresh_from_db()
        self.assertEqual(self.live.title_en, "Updated selected title")
        self.assertEqual(self.other.status, Post.Status.DRAFT)
        from apps.portal.content_versions import pending_version
        self.assertIsNone(pending_version(self.live))

    def test_delete_uses_exact_id_even_after_slug_change(self):
        self.admin()
        self.live.slug = "renamed-live"
        self.live.save(update_fields=["slug"])
        replacement = Post.objects.create(category=self.live.category, slug="selected-live", title_en="Replacement")
        selected_id = self.live.pk
        self.assertEqual(self.delete(self.live).status_code, 204)
        self.assertFalse(Post.objects.filter(pk=selected_id).exists())
        self.assertTrue(Post.objects.filter(pk__in=[self.draft.pk, self.other.pk, replacement.pk]).count() == 3)
        self.assertEqual(self.client.delete(reverse("admin-selected-post-delete", args=[selected_id])).status_code, 404)
