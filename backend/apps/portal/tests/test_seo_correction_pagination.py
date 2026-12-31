from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, PortalStaff, Post, PostSeoCorrection


class SeoCorrectionPaginationTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        category = Category.objects.create(slug="jobs", name_en="Jobs")
        post = Post.objects.create(category=category, slug="review-job", title_en="Review job")
        PortalStaff.objects.create(auth_user_id="staff", is_active=True, categories=["jobs"],
                                   permissions=["posts.submit", "seo.correct"])
        PostSeoCorrection.objects.bulk_create([
            PostSeoCorrection(post=post, author_auth_id="staff" if index < 12 else "other",
                              status="approved", base_token="token", content_version="1",
                              changes={"meta_title_en": str(index)})
            for index in range(105)
        ])
        PostSeoCorrection.objects.create(post=post, author_auth_id="staff",
                                         status="rejected", base_token="token", content_version="1")

    def test_admin_pagination_reaches_all_records_and_preserves_order(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        url = reverse("seo-correction-queue")
        ids = []
        for number in range(1, 12):
            response = self.client.get(url, {"status": "approved", "page": number})
            self.assertEqual(response.status_code, 200, response.data)
            self.assertEqual(response.data["total"], 105)
            self.assertEqual(response.data["page"], number)
            self.assertEqual(response.data["page_size"], 10)
            self.assertEqual(len(response.data["rows"]), 10 if number < 11 else 5)
            ids.extend(row["id"] for row in response.data["rows"])
        expected = list(PostSeoCorrection.objects.filter(status="approved")
                        .order_by("-created_at", "-pk").values_list("pk", flat=True))
        self.assertEqual(ids, expected)
        self.assertEqual(self.client.get(url, {"status": "approved", "page": 999}).data["page"], 11)
        self.assertEqual(self.client.get(url, {"status": "approved", "page": 0}).status_code, 400)
        self.assertEqual(self.client.get(url, {"status": "approved", "page": "invalid"}).status_code, 400)
        empty = self.client.get(url, {"status": "pending_review", "page": 3}).data
        self.assertEqual((empty["total"], empty["page"], empty["rows"]), (0, 1, []))
        legacy = self.client.get(url, {"status": "approved"}).data
        self.assertEqual(len(legacy["rows"]), 100)
        self.assertNotIn("page", legacy)

    def test_staff_queue_pagination_keeps_own_scope_and_legacy_response(self):
        self.client.force_authenticate(user=ExternalAuthUser("staff", {
            "roles": ["user"], "email_verified": True, "is_deletion_scheduled": False
        }))
        response = self.client.get(reverse("seo-correction-queue"), {"status": "approved", "page": 2})
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["total"], 12)
        self.assertEqual(len(response.data["rows"]), 2)
        self.assertEqual(response.data["page"], 2)
        self.assertEqual(response.data["page_size"], 10)
        first = self.client.get(reverse("seo-correction-queue"), {"status": "approved", "page": 1}).data
        rows = first["rows"] + response.data["rows"]
        self.assertEqual(len(rows), 12)
        self.assertTrue(all(row["author_auth_id"] == "staff" for row in rows))
        expected = list(PostSeoCorrection.objects.filter(author_auth_id="staff", status="approved")
                        .order_by("-created_at", "-pk").values_list("pk", flat=True))
        self.assertEqual([row["id"] for row in rows], expected)
        legacy = self.client.get(reverse("seo-correction-queue"), {"status": "approved"}).data
        self.assertNotIn("page", legacy)
        self.assertEqual([row["id"] for row in legacy["rows"]], expected)
