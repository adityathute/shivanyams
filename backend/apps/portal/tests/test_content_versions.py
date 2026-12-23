from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, Post


class ContentVersionTests(APITestCase):
    def setUp(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        category = Category.objects.create(slug="guides", name_en="Guides")
        self.post = Post.objects.create(category=category, slug="version-test", title_en="Draft", owner_auth_id="admin")
        self.url = reverse("admin-post-versions", kwargs={"post_id": self.post.pk})

    def save(self, title):
        response = self.client.post(self.url, {"title_en": title, "slug": self.post.slug}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        return response.data

    def publish(self, version):
        response = self.client.post(reverse("admin-post-version-publish", kwargs={"post_id": self.post.pk, "version_id": version["id"]}), {}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        return response.data

    def test_working_version_stays_stable_with_append_only_snapshots(self):
        first = self.save("First draft")
        self.assertEqual(first["content_version"], "0.01")
        second = self.save("Second draft")
        self.assertEqual(second["content_version"], "0.01")
        self.assertNotEqual(first["id"], second["id"])
        loaded = self.client.get(self.url, {"compact": "1"})
        self.assertEqual(loaded.data[0]["content_version"], "0.01")
        self.assertEqual(loaded.data[0]["payload"]["title_en"], "Second draft")
        self.assertEqual(self.save("Second draft")["id"], second["id"])
        self.assertEqual(self.publish(second)["content_version"], "0.01")
        third = self.save("Third draft")
        self.assertEqual(third["content_version"], "0.02")
        self.post.refresh_from_db()
        self.assertEqual(self.post.title_en, "Second draft")
        self.assertEqual(self.publish(third)["content_version"], "0.02")
        self.assertEqual(self.post.versions.get(pk=first["id"]).payload["title_en"], "First draft")
        self.assertEqual(self.post.versions.count(), 5)


    def test_major_rollover_preserves_selected_publication_label(self):
        self.post.content_major = 1
        self.post.content_minor = 99
        self.post.save(update_fields=["content_major", "content_minor"])
        # A stored snapshot makes this an existing revision rather than a new post.
        self.post.versions.create(version_number=1, content_major=1, content_minor=99,
                                  payload={"title_en": "Previous"}, created_by_auth_id="admin", is_published=True)
        self.post.status = Post.Status.PUBLISHED
        self.post.save(update_fields=["status"])
        revision = self.save("Major rollover")
        self.assertEqual(revision["content_version"], "2.00")
        self.assertEqual(self.publish(revision)["content_version"], "2.00")
        self.post.refresh_from_db()
        self.assertEqual((self.post.content_major, self.post.content_minor), (2, 0))
        self.assertEqual(self.save("Next correction")["content_version"], "2.01")


    def test_revision_base_and_stale_editor_guard(self):
        first = self.save("Initial")
        self.publish(first)
        self.post.refresh_from_db()
        live = self.post.versions.get(is_published=True)
        second = self.save("New draft")
        self.assertEqual(self.post.versions.get(pk=second["id"]).base_version_number, live.version_number)
        response = self.client.post(self.url, {"title_en": "Stale edit", "slug": self.post.slug},
                                    format="json", HTTP_IF_REVISION=str(live.version_number))
        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.post.versions.order_by("-version_number").first().pk, second["id"])
        self.publish(second)
        count = self.post.versions.count()
        self.assertEqual(self.publish(second)["content_version"], second["content_version"])
        self.assertEqual(self.post.versions.count(), count)


    def test_restore_history_creates_private_revision_and_keeps_live_content(self):
        first = self.save("First")
        self.publish(first)
        second = self.save("Second")
        self.publish(second)
        latest = self.post.versions.order_by("-version_number").first()
        url = reverse("admin-post-version-restore", args=[self.post.pk, first["id"]])
        self.assertEqual(self.client.post(url, {"expected_version_number": latest.version_number - 1}, format="json").status_code, 400)
        response = self.client.post(url, {"expected_version_number": latest.version_number}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["content_version"], "0.03")
        self.post.refresh_from_db()
        self.assertEqual(self.post.title_en, "Second")
        self.assertEqual(self.post.versions.get(pk=response.data["id"]).payload["title_en"], "First")
        self.assertEqual(self.post.versions.get(pk=first["id"]).payload["title_en"], "First")

    def test_unchanged_live_snapshot_does_not_allocate_working_version(self):
        from apps.portal.content_versions import save_draft
        first = self.save("Initial")
        self.publish(first)
        live = self.post.versions.get(is_published=True)
        self.post.refresh_from_db()
        count = self.post.versions.count()
        self.assertEqual(save_draft(self.post, live.payload, "admin").pk, live.pk)
        self.assertEqual(self.post.versions.count(), count)

    def test_working_label_survives_author_change_and_explicit_restore_allocates(self):
        from apps.portal.content_versions import save_draft
        first = self.save("Initial")
        second = save_draft(self.post, {"title_en": "Second"}, "other-admin")
        self.assertEqual((second.content_major, second.content_minor), (0, 1))
        self.assertEqual(second.created_by_auth_id, "other-admin")
        self.assertNotEqual(second.pk, first["id"])
        restored = save_draft(self.post, second.payload, "other-admin", new_version=True)
        self.assertEqual((restored.content_major, restored.content_minor), (0, 2))
        self.assertNotEqual(restored.pk, second.pk)


    def test_deleted_relation_is_marked_without_changing_saved_version(self):
        target = Post.objects.create(category=self.post.category, slug="deleted-linked-post", title_en="Target")
        retained = Post.objects.create(category=self.post.category, slug="retained-linked-post", title_en="Retained inactive", is_active=False)
        deleted_id = target.pk
        version = self.post.versions.create(version_number=1, payload={"related_posts": [
            {"target_post_id": deleted_id, "relation_type": "related"},
            {"target_post_id": retained.pk, "relation_type": "related"},
        ]}, created_by_auth_id="admin")
        target.delete()
        response = self.client.get(self.url, {"compact": "1"})
        self.assertEqual(response.status_code, 200)
        rows = response.data[0]["payload"]["related_posts"]
        self.assertTrue(rows[0]["target_missing"])
        self.assertFalse(rows[1]["target_missing"])
        version.refresh_from_db()
        self.assertNotIn("target_missing", version.payload["related_posts"][0])
