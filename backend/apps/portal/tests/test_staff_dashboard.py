from datetime import timedelta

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
    WebsiteView,
)

VERIFIED = {"roles": ["user"], "email_verified": True, "is_deletion_scheduled": False}


class StaffDashboardTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.jobs = Category.objects.create(name_en="Jobs", slug="jobs")
        exams = Category.objects.create(name_en="Exams", slug="exams")
        PortalStaff.objects.create(auth_user_id="staff-1", display_name="Staff One", is_active=True,
                                   permissions=["posts.create", "posts.import"], categories=["jobs"])
        cls.own = Post.objects.create(category=cls.jobs, owner_auth_id="staff-1", title_en="Own draft", slug="own-draft")
        Post.objects.create(category=cls.jobs, owner_auth_id="other", title_en="Other draft", slug="other-draft")
        Post.objects.create(category=exams, owner_auth_id="staff-1", title_en="Unpermitted exam", slug="unpermitted-exam")

    def login(self, identity="staff-1", **changes):
        self.client.force_authenticate(user=ExternalAuthUser(identity, {**VERIFIED, **changes}))

    def test_scoped_dashboard_and_counts(self):
        self.login()
        response = self.client.get(reverse("staff-dashboard"))
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertEqual(response.data["counts"]["total"], 1)
        self.assertEqual(response.data["counts"]["draft"], 1)
        self.assertEqual([row["id"] for row in response.data["rows"]], [self.own.pk])
        self.assertFalse(response.data["feature_access_enabled"])
        self.assertNotIn("owner_auth_id", response.data["rows"][0])

    def test_filters_cannot_expand_scope(self):
        self.login()
        endpoint = reverse("staff-dashboard")
        self.assertEqual(self.client.get(endpoint, {"q": "Other"}).data["total"], 0)
        self.assertEqual(self.client.get(endpoint, {"status": "published"}).data["total"], 0)
        self.assertEqual(self.client.get(endpoint, {"category": "exams"}).status_code, 400)
        self.assertEqual(self.client.get(endpoint, {"owner_auth_id": "other"}).status_code, 400)
        self.assertEqual(self.client.get(endpoint, {"page": 0}).status_code, 400)

    def test_exact_post_id_search_preserves_scope(self):
        self.login()
        endpoint = reverse("staff-dashboard")
        for prefix in ("", "#"):
            own = self.client.get(endpoint, {"q": prefix + str(self.own.pk)})
            self.assertEqual([row["id"] for row in own.data["rows"]], [self.own.pk])
            self.assertEqual(self.client.get(endpoint, {"q": prefix + str(self.own.pk), "status": "published"}).data["total"], 0)
            for slug in ("other-draft", "unpermitted-exam"):
                hidden = Post.objects.get(slug=slug)
                self.assertEqual(self.client.get(endpoint, {"q": prefix + str(hidden.pk)}).data["total"], 0)
        self.assertEqual(self.client.get(endpoint, {"q": "#9999999999999999999"}).data["total"], 0)
        Post.objects.create(category=self.jobs, owner_auth_id="staff-1", title_en="Recruitment 2026", slug="recruitment-2026")
        self.assertEqual(self.client.get(endpoint, {"q": "2026"}).data["total"], 1)

    def test_metric_sorting_is_global_and_scoped(self):
        from apps.portal.models import SeoMeasurement
        self.login()
        ids = []
        scores = {}
        for index in range(12):
            post = Post.objects.create(category=self.jobs, owner_auth_id="staff-1", title_en=f"Metric {index}",
                slug=f"metric-{index}", status=Post.Status.PUBLISHED, published_at=timezone.now(), views_count=index + 1)
            ids.append(post.pk)
            scores[str(post.pk)] = {"score": index + 1, "priority": "Review"}
        SeoMeasurement.objects.create(origin="internal:content-audit:v1", service="content-audit", latest={"scores": scores})
        endpoint = reverse("staff-dashboard")
        for sort, expected in (("views", list(reversed(ids))), ("audit_asc", ids), ("audit_desc", list(reversed(ids)))):
            first = self.client.get(endpoint, {"sort": sort, "page_size": 10})
            second = self.client.get(endpoint, {"sort": sort, "page_size": 10, "page": 2})
            self.assertEqual(first.status_code, 200, first.data)
            self.assertEqual(second.status_code, 200, second.data)
            actual = [row["id"] for row in first.data["rows"] + second.data["rows"]]
            self.assertEqual(actual, expected + [self.own.pk])
        low = self.client.get(endpoint, {"sort": "views_asc", "page_size": 10})
        self.assertEqual(low.data["rows"][0]["id"], self.own.pk)
        for sort in ("seo_asc", "seo_desc"):
            first = self.client.get(endpoint, {"sort": sort, "page_size": 10})
            second = self.client.get(endpoint, {"sort": sort, "page_size": 10, "page": 2})
            self.assertEqual(first.status_code, 200, first.data)
            self.assertEqual(second.status_code, 200, second.data)
            rows = first.data["rows"] + second.data["rows"]
            self.assertEqual({row["id"] for row in rows}, set(ids + [self.own.pk]))
            values = [row["seo_score"] for row in rows if row["seo_score"] is not None]
            self.assertEqual(values, sorted(values, reverse=sort.endswith("_desc")))

    def test_pagination_and_unfiltered_counts(self):
        self.login()
        for index in range(16):
            Post.objects.create(category=self.jobs, owner_auth_id="staff-1",
                                title_en=f"Extra {index}", slug=f"extra-{index}")
        response = self.client.get(reverse("staff-dashboard"), {"page": 2})
        self.assertEqual(response.data["total"], 17)
        self.assertEqual(response.data["counts"]["total"], 17)
        self.assertEqual(len(response.data["rows"]), 2)

    def test_guest_nonstaff_admin_and_unverified_denied(self):
        endpoint = reverse("staff-dashboard")
        self.assertIn(self.client.get(endpoint).status_code, (401, 403))
        for identity, changes in (("other", {}), ("staff-1", {"roles": ["admin"]}),
                                  ("staff-1", {"email_verified": False}),
                                  ("staff-1", {"is_deletion_scheduled": True})):
            self.login(identity, **changes)
            self.assertEqual(self.client.get(endpoint).status_code, 403)
            self.assertFalse(self.client.get(reverse("staff-access")).data["available"])

    def test_revocation_and_invalid_grants_fail_closed(self):
        self.login()
        self.assertTrue(self.client.get(reverse("staff-access")).data["available"])
        PortalStaff.objects.filter(pk="staff-1").update(is_active=False)
        self.assertEqual(self.client.get(reverse("staff-dashboard")).status_code, 403)
        PortalStaff.objects.filter(pk="staff-1").update(is_active=True, permissions=[{"invalid": True}])
        self.assertEqual(self.client.get(reverse("staff-dashboard")).status_code, 403)
        self.assertFalse(self.client.get(reverse("staff-access")).data["available"])
        self.assertTrue(Post.objects.filter(pk=self.own.pk).exists())

    def test_no_categories_means_no_posts(self):
        self.login()
        PortalStaff.objects.filter(pk="staff-1").update(categories=[])
        response = self.client.get(reverse("staff-dashboard"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["counts"]["total"], 0)

    def test_write_and_admin_routes_remain_blocked(self):
        self.login()
        self.assertEqual(self.client.post(reverse("staff-dashboard"), {}, format="json").status_code, 405)
        self.assertEqual(self.client.post(reverse("admin-content-list", kwargs={"kind": "jobs"}),
                                          {"title_en": "Blocked"}, format="json").status_code, 403)
        self.assertEqual(self.client.post(reverse("post-transfer-import"), {}, format="json").status_code, 403)
        self.assertEqual(self.client.post(reverse("admin-post-review", kwargs={"post_id": self.own.pk}),
                                          {"status": "published"}, format="json").status_code, 403)
        self.assertEqual(self.client.get(reverse("admin-staff-registry")).status_code, 403)
        self.own.refresh_from_db()
        self.assertEqual(self.own.status, Post.Status.DRAFT)

    def test_staff_route_not_public_traffic(self):
        self.login()
        response = self.client.post(reverse("track-website-view"), {"visitor_id": "staff-browser", "path": "/staff"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data["tracked"])
        self.assertFalse(WebsiteView.objects.exists())

    def test_admin_style_filters_and_page_sizes_are_scoped(self):
        self.login()
        recent = Post.objects.create(category=self.jobs, owner_auth_id="staff-1", slug="recent", title_en="A recent", is_active=False)
        Post.objects.filter(pk=self.own.pk).update(updated_at=timezone.now() - timedelta(days=40))
        endpoint = reverse("staff-dashboard")
        response = self.client.get(endpoint, {"active": "inactive", "changed": "7", "sort": "title", "page_size": "10"})
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual([row["id"] for row in response.data["rows"]], [recent.pk])
        self.assertEqual(response.data["page_size"], 10)
        self.assertEqual(response.data["counts"]["total"], 2)
        for params in ({"active": "bad"}, {"changed": "2"}, {"sort": "bad"}, {"page_size": "1000"}):
            self.assertEqual(self.client.get(endpoint, params).status_code, 400)

    def test_own_post_export_requires_permission_and_scope(self):
        self.login()
        endpoint = reverse("staff-own-post-export")
        self.assertEqual(self.client.post(endpoint, {"ids": [self.own.pk]}, format="json").status_code, 403)
        PortalStaff.objects.filter(pk="staff-1").update(permissions=["posts.export"])
        response = self.client.post(endpoint, {"ids": [self.own.pk]}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["documents"][0]["post"]["slug"], self.own.slug)
        other = Post.objects.get(slug="other-draft")
        self.assertEqual(self.client.post(endpoint, {"ids": [self.own.pk, other.pk]}, format="json").status_code, 400)
        exam = Post.objects.get(slug="unpermitted-exam")
        self.assertEqual(self.client.post(endpoint, {"ids": [exam.pk]}, format="json").status_code, 403)

    def test_all_posts_includes_only_owned_and_permitted_public_posts(self):
        self.login()
        public = Post.objects.create(category=self.jobs, owner_auth_id="other", title_en="Other public",
                                     slug="other-public", status=Post.Status.PUBLISHED, published_at=timezone.now())
        Post.objects.create(category=self.jobs, owner_auth_id="other", title_en="Inactive public",
                            slug="inactive-public", status=Post.Status.PUBLISHED, published_at=timezone.now(), is_active=False)
        Post.objects.create(category=self.jobs, owner_auth_id="other", title_en="Not yet published",
                            slug="not-yet-published", status=Post.Status.PUBLISHED)
        Post.objects.create(category=Category.objects.get(slug="exams"), owner_auth_id="other",
                            title_en="Other category", slug="other-category", status=Post.Status.PUBLISHED,
                            published_at=timezone.now())
        endpoint = reverse("staff-dashboard")
        response = self.client.get(endpoint, {"scope": "all"})
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["scope"], "all")
        self.assertEqual(response.data["counts"]["total"], 2)
        self.assertEqual(response.data["published_total"], 1)
        self.assertEqual({row["id"]: row["is_own"] for row in response.data["rows"]},
                         {self.own.pk: True, public.pk: False})
        self.assertTrue(all("owner_auth_id" not in row for row in response.data["rows"]))
        self.assertEqual(self.client.get(endpoint, {"scope": "mine"}).data["counts"]["total"], 1)
        self.assertEqual(self.client.get(endpoint, {"scope": "all", "status": "draft"}).data["total"], 1)
        self.assertEqual(self.client.get(endpoint, {"scope": "all", "q": "Other draft"}).data["total"], 0)
        self.assertEqual(self.client.get(endpoint, {"scope": "other"}).status_code, 400)

    def test_all_posts_does_not_extend_export_or_revision_permissions(self):
        self.login()
        public = Post.objects.create(category=self.jobs, owner_auth_id="other", title_en="Other public",
                                     slug="other-public", status=Post.Status.PUBLISHED, published_at=timezone.now())
        PortalStaff.objects.filter(pk="staff-1").update(permissions=["posts.export", "posts.edit_own"])
        self.assertEqual(self.client.get(reverse("staff-dashboard"), {"scope": "all"}).data["total"], 2)
        self.assertEqual(self.client.post(reverse("staff-own-post-export"), {"ids": [public.pk]}, format="json").status_code, 403)
        self.assertEqual(self.client.get(reverse("staff-revision-source", args=[public.pk])).status_code, 403)
        PortalStaff.objects.filter(pk="staff-1").update(is_active=False)
        self.assertEqual(self.client.get(reverse("staff-dashboard"), {"scope": "all"}).status_code, 403)

    def test_export_other_public_post_requires_separate_grant(self):
        from apps.portal.models import PostVersion

        self.login()
        public = Post.objects.create(category=self.jobs, owner_auth_id="other", title_en="Public",
                                     slug="export-public", status=Post.Status.PUBLISHED, published_at=timezone.now())
        PostVersion.objects.create(post=public, version_number=101, is_published=False,
                                   payload={"title_en": "SECRET pending revision"})
        endpoint = reverse("staff-own-post-export")
        preview = reverse("staff-post-preview", args=[public.pk])
        PortalStaff.objects.filter(pk="staff-1").update(permissions=["posts.export"])
        self.assertEqual(self.client.post(endpoint, {"ids": [public.pk]}, format="json").status_code, 403)
        self.assertFalse(self.client.get(preview).data["preview_actions"]["can_export"])
        PortalStaff.objects.filter(pk="staff-1").update(permissions=["posts.export", "posts.export_others"])
        result = self.client.post(endpoint, {"ids": [public.pk]}, format="json")
        self.assertEqual(result.status_code, 200, result.data)
        self.assertEqual(result.data["documents"][0]["post"]["title_en"], "Public")
        self.assertTrue(self.client.get(preview).data["preview_actions"]["can_export"])
        PortalStaff.objects.filter(pk="staff-1").update(permissions=["posts.export_others"], role="family_member")
        self.assertEqual(self.client.post(endpoint, {"ids": [public.pk]}, format="json").status_code, 200)
        self.assertTrue(self.client.get(preview).data["preview_actions"]["can_export"])
        self.assertEqual(self.client.post(endpoint, {"ids": [self.own.pk]}, format="json").status_code, 403)
        manager = self.client.post(reverse("staff-post-export-manager"), {
            "action": "plan", "scope": "accessible", "category": "all",
            "status": "published", "part_size": 20,
        }, format="json")
        self.assertEqual(manager.status_code, 403)
        for slug in ("other-draft", "unpermitted-exam"):
            denied = Post.objects.get(slug=slug)
            self.assertEqual(self.client.post(endpoint, {"ids": [denied.pk]}, format="json").status_code, 403)
        public.is_active = False
        public.save(update_fields=["is_active"])
        self.assertEqual(self.client.post(endpoint, {"ids": [public.pk]}, format="json").status_code, 403)
        PortalStaff.objects.filter(pk="staff-1").update(permissions=["posts.export_others"])
        self.assertEqual(self.client.post(endpoint, {"ids": [self.own.pk]}, format="json").status_code, 403)

    def test_private_submissions_in_same_table_and_preview_scope(self):
        item = StaffSubmission.objects.create(author_auth_id="staff-1", author_label="Staff One", category_slug="jobs",
                                              slug="proposal", title="Private proposal", status="pending_review", source="manual",
                                              document={"post": {"slug": "proposal", "title_en": "Private proposal"}})
        other = StaffSubmission.objects.create(author_auth_id="other", category_slug="jobs", slug="other-proposal", title="Other")
        self.login()
        endpoint = reverse("staff-dashboard")
        response = self.client.get(endpoint, {"scope": "all", "status": "pending_review"})
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["table_total"], 2)
        self.assertEqual([(row["row_kind"], row["id"]) for row in response.data["rows"]], [("submission", item.pk)])
        self.assertEqual(self.client.get(reverse("staff-submission-preview", args=[item.pk])).status_code, 200)
        self.assertEqual(self.client.get(reverse("staff-submission-preview", args=[other.pk])).status_code, 404)
        other_post = Post.objects.get(slug="other-draft")
        self.assertEqual(self.client.get(reverse("staff-post-preview", args=[other_post.pk])).status_code, 404)

    def test_post_statistics_is_opt_in(self):
        public = Post.objects.create(category=self.jobs, owner_auth_id="other", title_en="Public", slug="stats-public",
                                     status=Post.Status.PUBLISHED, published_at=timezone.now(), views_count=12)
        self.login()
        endpoint = reverse("staff-post-statistics", args=[public.pk])
        self.assertEqual(self.client.get(endpoint).status_code, 403)
        PortalStaff.objects.filter(pk="staff-1").update(permissions=["posts.statistics"])
        response = self.client.get(endpoint)
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["views"], 12)
        self.assertNotIn("owner_auth_id", response.data)
        self.assertEqual(self.client.get(reverse("staff-post-statistics", args=[self.own.pk])).status_code, 403)

    def test_preview_sidebar_is_bounded_owned_and_filtered(self):
        self.login()
        for index in range(23):
            Post.objects.create(category=self.jobs, owner_auth_id="staff-1", title_en=f"Extra {index}", slug=f"sidebar-{index}")
        Post.objects.create(category=self.jobs, owner_auth_id="other", title_en="Other public", slug="sidebar-other",
                            status=Post.Status.PUBLISHED, published_at=timezone.now())
        endpoint = reverse("staff-preview-posts")
        data = self.client.get(endpoint).data
        self.assertEqual(data["total"], 24)
        self.assertEqual(len(data["rows"]), 20)
        self.assertTrue(all(row["row_slug"] != "sidebar-other" for row in data["rows"]))
        self.assertEqual(self.client.get(endpoint, {"status": "published"}).data["total"], 0)
        self.assertEqual(self.client.get(endpoint, {"owner_auth_id": "other"}).status_code, 400)
        self.client.force_authenticate(user=ExternalAuthUser("other", {"roles": ["admin"]}))
        self.assertEqual(self.client.get(endpoint).status_code, 403)
        admin_endpoint = reverse("admin-preview-posts")
        draft = self.client.get(admin_endpoint).data
        self.assertEqual(draft["total"], 1)
        self.assertEqual([row["row_slug"] for row in draft["rows"]], ["other-draft"])
        all_posts = self.client.get(admin_endpoint, {"status": "all"}).data
        self.assertEqual(all_posts["total"], 2)
        self.assertEqual({row["row_slug"] for row in all_posts["rows"]}, {"other-draft", "sidebar-other"})
        published = self.client.get(admin_endpoint, {"status": "published"}).data
        self.assertEqual(published["total"], 1)
        self.assertEqual([row["row_slug"] for row in published["rows"]], ["sidebar-other"])

    def test_admin_preview_sidebar_distinguishes_saved_edits_and_live_content(self):
        post = Post.objects.create(category=self.jobs, owner_auth_id="admin", title_en="Live title", slug="edited-admin",
                                   status=Post.Status.PUBLISHED, published_at=timezone.now(), content_major=1, content_minor=0)
        PostVersion.objects.create(post=post, version_number=1, is_published=True, published_at=timezone.now(),
                                   content_major=1, content_minor=0, created_by_auth_id="admin", payload={"title_en": "Live title"})
        PostVersion.objects.create(post=post, version_number=2, content_major=1, content_minor=1,
                                   created_by_auth_id="admin", payload={"title_en": "Edited title"})
        Post.objects.create(category=self.jobs, owner_auth_id="admin", title_en="New draft", slug="new-admin")
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        url = reverse("admin-preview-posts")
        draft = self.client.get(url).data
        self.assertEqual(draft["total"], 2)
        self.assertEqual({row["row_status"] for row in draft["rows"]}, {"draft", "edited"})
        edited = self.client.get(url, {"status": "edited"}).data["rows"][0]
        self.assertEqual((edited["row_title"], edited["row_status"], edited["working_version"], edited["live_version"]),
                         ("Edited title", "edited", "1.01", "1.00"))
        self.assertFalse(edited["preview_live"])
        live = self.client.get(url, {"status": "published"}).data["rows"][0]
        self.assertEqual((live["row_title"], live["row_status"], live["working_version"]), ("Live title", "published", "1.00"))
        self.assertTrue(live["preview_live"])

    def test_staff_preview_sidebar_distinguishes_own_revision_from_new_draft(self):
        target = Post.objects.create(category=self.jobs, owner_auth_id="other", title_en="Live post", slug="live-target",
                                     status=Post.Status.PUBLISHED, published_at=timezone.now(), content_major=1, content_minor=0)
        edit = StaffSubmission.objects.create(author_auth_id="staff-1", category_slug="jobs", title="My revision",
                                              slug="live-target", target_post_id=target.pk, status="draft", content_major=1, content_minor=1)
        StaffSubmission.objects.create(author_auth_id="other", category_slug="jobs", title="Private other",
                                       slug="live-target", target_post_id=target.pk, status="draft")
        StaffSubmission.objects.create(author_auth_id="staff-1", category_slug="exams", title="Forbidden",
                                       slug="forbidden", status="draft")
        self.login()
        url = reverse("staff-preview-posts")
        draft = self.client.get(url).data
        self.assertEqual(draft["total"], 2)
        self.assertEqual({row["row_status"] for row in draft["rows"]}, {"draft", "edited"})
        edited = self.client.get(url, {"status": "edited"}).data
        self.assertEqual(edited["total"], 1)
        row = edited["rows"][0]
        self.assertEqual((row["row_kind"], row["row_id"], row["working_version"], row["live_version"]),
                         ("submission", edit.pk, "1.01", "1.00"))
        self.assertEqual(self.client.get(url, {"status": "published"}).data["total"], 0)
