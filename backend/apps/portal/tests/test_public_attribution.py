from datetime import timedelta

from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.portal.models import AdminIdentity, Category, PortalStaff, Post, PostVersion
from apps.portal.public_attribution import public_attribution


class PublicAttributionTests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(slug="guides", name_en="Guides", is_active=True)
        self.now = timezone.now()
        self.post = Post.objects.create(category=self.category, slug="editorial-guide",
                                        title_en="Editorial guide", owner_auth_id="creator-id",
                                        author_label="Creator Name", status=Post.Status.PUBLISHED,
                                        published_at=self.now - timedelta(days=2))
        AdminIdentity.objects.create(auth_user_id="creator-id", full_name="Creator Name",
                                     email="creator@example.com")
        PortalStaff.objects.create(auth_user_id="editor-id", display_name="Editor Name", is_active=True)
        self.url = reverse("content-detail", kwargs={"kind": "guides", "slug": self.post.slug})

    def publish(self, number, author, live=True, date=None, base=None):
        return PostVersion.objects.create(post=self.post, version_number=number, content_major=number,
                                          created_by_auth_id=author, published_by_auth_id="publisher-id",
                                          is_published=live, published_at=date or self.now,
                                          base_version_number=base)

    def test_initial_publication_and_draft_never_show_editor(self):
        self.publish(1, "creator-id", date=self.now - timedelta(days=2))
        PostVersion.objects.create(post=self.post, version_number=2, created_by_auth_id="private-draft-id")
        self.post.updated_at = self.now + timedelta(days=1)
        self.post.save(update_fields=["updated_at"])
        result = self.client.get(self.url)
        self.assertEqual(result.status_code, 200)
        attribution = result.data["editorial_attribution"]
        self.assertEqual(attribution["created_by"], "Creator Name")
        self.assertEqual(attribution["updated_by"], "")
        self.assertIsNone(attribution["updated_at"])
        self.assertNotIn("creator@example.com", str(attribution))
        self.assertNotIn("creator-id", str(attribution))
        self.assertNotIn("private-draft-id", str(attribution))

    def test_different_editor_and_same_editor_use_publication_history(self):
        first = self.publish(1, "creator-id", live=False, date=self.now - timedelta(days=2))
        live = self.publish(2, "editor-id", base=first.version_number)
        result = public_attribution(self.post)
        self.assertEqual(result["created_by"], "Creator Name")
        self.assertEqual(result["updated_by"], "Editor Name")
        self.assertEqual(result["updated_at"], live.published_at)
        self.assertFalse(result["same_author"])
        live.created_by_auth_id = "creator-id"
        live.save(update_fields=["created_by_auth_id"])
        result = public_attribution(self.post)
        self.assertTrue(result["same_author"])
        self.assertEqual(result["updated_by"], "Creator Name")

    def test_unknown_creator_never_falls_back_to_email_or_account_id(self):
        self.post.owner_auth_id = "missing-id"
        self.post.author_label = "private@example.com"
        result = public_attribution(self.post)
        self.assertEqual(result["created_by"], "")
        self.assertIsNone(result["updated_at"])
        self.post.author_label = "missing-id"
        self.assertEqual(public_attribution(self.post)["created_by"], "")
