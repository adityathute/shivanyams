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

    def test_append_only_content_versions(self):
        first = self.save("First draft")
        self.assertEqual(first["content_version"], "0.01")
        second = self.save("Second draft")
        self.assertEqual(second["content_version"], "0.02")
        self.assertEqual(self.save("Second draft")["id"], second["id"])
        self.assertEqual(self.publish(second)["content_version"], "1.00")
        third = self.save("Third draft")
        self.assertEqual(third["content_version"], "1.01")
        self.post.refresh_from_db()
        self.assertEqual(self.post.title_en, "Second draft")
        self.assertEqual(self.publish(third)["content_version"], "2.00")
        self.assertEqual(self.post.versions.get(pk=first["id"]).payload["title_en"], "First draft")
        self.assertEqual(self.post.versions.count(), 5)
