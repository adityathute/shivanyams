from unittest.mock import patch

from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, PortalStaff, Post, SeoMeasurement


class AdminContentAuditTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.url = reverse("admin-content-audit")
        self.category = Category.objects.create(name_en="Guides", slug="guides", is_active=True)
        self.post = Post.objects.create(category=self.category, slug="published-guide", title_en="Aadhaar guide",
                                        status=Post.Status.PUBLISHED, published_at=timezone.now(),
                                        meta_keywords=["Aadhaar"])
        Post.objects.create(category=self.category, slug="private-draft", title_en="Private draft")
        Post.objects.create(category=self.category, slug="inactive-guide", title_en="Inactive",
                            status=Post.Status.PUBLISHED, published_at=timezone.now(), is_active=False)

    def admin(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))

    def test_manual_report_admin_only_and_read_only(self):
        with patch("apps.portal.admin_content_audit.build_published_audit") as builder:
            self.assertIn(self.client.post(self.url, {"manual": True}, format="json").status_code, (401, 403))
            self.client.force_authenticate(user=ExternalAuthUser("member", {"roles": ["user"]}))
            self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 403)
            self.admin()
            self.assertEqual(self.client.get(self.url).data, {"report": None})
            self.assertEqual(self.client.post(self.url, {"manual": False}, format="json").status_code, 400)
            self.assertEqual(self.client.post(self.url, {"manual": 1}, format="json").status_code, 400)
            builder.assert_not_called()
        before = list(Post.objects.order_by("pk").values())
        response = self.client.post(self.url, {"manual": True}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Cache-Control"], "private, no-store")
        self.assertEqual(response.data["compared_published_posts"], 1)
        self.assertEqual([row["post_id"] for row in response.data["rows"]], [self.post.pk])
        self.assertEqual(response.data["tags"][0]["preferred_existing_label"], "Aadhaar")
        self.assertEqual(before, list(Post.objects.order_by("pk").values()))

    def test_comparison_progress_preserves_duplicate_findings(self):
        from apps.portal.duplicate_content import duplicate_evidence

        signatures = [
            (1, "guides", "en", "same", frozenset(range(30)), frozenset(("one", "two", "three", "four"))),
            (2, "guides", "en", "same", frozenset(range(30)), frozenset(("one", "two", "three", "four"))),
            (3, "jobs", "mr", "different", frozenset(range(40, 70)), frozenset(("a", "b", "c", "d"))),
        ]
        updates = []
        result = duplicate_evidence(signatures, progress=lambda done, total: updates.append((done, total)))
        self.assertEqual(result, duplicate_evidence(signatures))
        self.assertTrue(updates)
        total = updates[-1][1]
        self.assertGreater(total, 0)
        self.assertEqual(updates, [(done, total) for done in range(total + 1)])

    def test_audit_progress_reports_all_work_phases(self):
        from apps.portal.management.commands.audit_published_content import (
            build_published_audit,
        )

        updates = []
        rows, _ = build_published_audit(max_posts=10, progress=lambda *args: updates.append(args))
        self.assertEqual(len(rows), 1)
        phases = {update[2] for update in updates}
        self.assertTrue({"scanning", "comparing", "finalizing", "saving"}.issubset(phases))
        self.assertEqual(updates[-1], (1, 1, "saving"))

    def test_progress_uses_real_counts_and_requires_admin(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from uuid import uuid4

        run_id = str(uuid4())
        self.admin()
        with TemporaryDirectory() as directory, patch("apps.portal.audit_run_progress.progress_path", return_value=Path(directory) / "progress.json"):
            self.assertEqual(self.client.get(self.url, {"progress": run_id}).data, {"progress": None})
            self.assertEqual(self.client.post(self.url, {"manual": True, "run_id": "invalid"}, format="json").status_code, 400)
            response = self.client.post(self.url, {"manual": True, "run_id": run_id}, format="json")
            self.assertEqual(response.status_code, 200)
            progress = self.client.get(self.url, {"progress": run_id}).data["progress"]
            self.assertEqual((progress["processed"], progress["total"], progress["phase"]), (1, 1, "complete"))
            self.assertIsNone(self.client.get(self.url, {"progress": str(uuid4())}).data["progress"])
            self.client.force_authenticate(user=ExternalAuthUser("member", {"roles": ["user"]}))
            self.assertEqual(self.client.get(self.url, {"progress": run_id}).status_code, 403)

    def test_interactive_capacity_and_busy_guard(self):
        self.admin()
        with patch("apps.portal.admin_content_audit.MAX_POSTS", 0):
            self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 422)
        with patch("apps.portal.admin_content_audit.MAX_REPORT_BYTES", 1):
            self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 422)
        with patch("apps.portal.admin_content_audit.local_lock") as lock:
            lock.acquire.return_value = False
            with patch("apps.portal.admin_content_audit.build_published_audit") as builder:
                self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 409)
                builder.assert_not_called()
        self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 200)

    def test_saved_report_restores_without_rebuilding_and_retains_on_failure(self):
        self.admin()
        result = self.client.post(self.url, {"manual": True}, format="json")
        self.assertEqual(result.status_code, 200)
        with patch("apps.portal.admin_content_audit.build_published_audit") as builder:
            restored = self.client.get(self.url)
            self.assertEqual(restored.status_code, 200)
            self.assertEqual(restored.data["report"], result.data)
            builder.assert_not_called()
        with patch("apps.portal.admin_content_audit.MAX_POSTS", 0):
            self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 422)
        self.assertEqual(self.client.get(self.url).data["report"], result.data)
        self.assertEqual(SeoMeasurement.objects.filter(service="content-audit").count(), 1)

    def test_individual_audits_authorize_current_staff_scope_and_never_change_posts(self):
        self.admin()
        self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 200)
        detail = reverse("published-content-audit-detail", kwargs={"post_id": self.post.pk})
        document = reverse("content-document-audit")
        self.assertEqual(self.client.get(detail).data["row"]["post_id"], self.post.pk)
        other_category = Category.objects.create(name_en="Jobs", slug="jobs", is_active=True)
        other = Post.objects.create(category=other_category, slug="other", title_en="Other",
                                    status=Post.Status.PUBLISHED, published_at=timezone.now())
        PortalStaff.objects.create(auth_user_id="staff-1", display_name="Staff One", is_active=True,
                                   permissions=["posts.create"], categories=["guides"])
        self.client.force_authenticate(user=ExternalAuthUser("staff-1", {
            "roles": ["user"], "email_verified": True, "is_deletion_scheduled": False,
        }))
        self.assertEqual(self.client.get(self.url).status_code, 403)
        result = self.client.get(detail)
        self.assertEqual(result.status_code, 200)
        self.assertTrue(result.data["cross_post_details_restricted"])
        self.assertEqual(result.data["row"]["repeated_with"], "")
        self.assertEqual(self.client.get(reverse("published-content-audit-detail", kwargs={"post_id": other.pk})).status_code, 404)
        before = list(Post.objects.order_by("pk").values())
        working = {"slug": "draft", "title_en": "Working title", "summary_en": "Working summary", "body_en": "Working body"}
        result = self.client.post(document, {"category": "guides", "document": working}, format="json")
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.data["row"]["title"], "Working title")
        self.assertEqual(self.client.post(document, {"category": "jobs", "document": working}, format="json").status_code, 403)
        self.assertEqual(before, list(Post.objects.order_by("pk").values()))
    
    def test_staff_audit_queue_is_scoped_and_edit_permission_is_separate(self):
        self.admin()
        jobs = Category.objects.create(name_en="Jobs", slug="jobs", is_active=True)
        hidden = Post.objects.create(category=jobs, slug="hidden", title_en="Hidden",
                                     status=Post.Status.PUBLISHED, published_at=timezone.now())
        self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 200)
        PortalStaff.objects.create(auth_user_id="audit-staff", display_name="Audit Staff", is_active=True,
                                   permissions=["posts.edit_others"], categories=["guides"])
        self.client.force_authenticate(user=ExternalAuthUser("audit-staff", {
            "roles": ["user"], "email_verified": True, "is_deletion_scheduled": False,
        }))
        queue = reverse("staff-content-audit")
        response = self.client.get(queue)
        self.assertEqual(response.status_code, 200)
        report = response.data["report"]
        self.assertEqual(report["audit_version"], 8)
        self.assertEqual([row["post_id"] for row in report["rows"]], [self.post.pk])
        self.assertTrue(report["rows"][0]["can_edit"])
        self.assertNotIn(hidden.pk, [row["post_id"] for row in report["rows"]])
        self.assertEqual(report["rows"][0]["repeated_with"], "")
        self.assertEqual(self.client.post(queue, {"manual": True}, format="json").status_code, 405)
        PortalStaff.objects.filter(pk="audit-staff").update(permissions=["posts.create"])
        self.assertFalse(self.client.get(queue).data["report"]["rows"][0]["can_edit"])
        PortalStaff.objects.filter(pk="audit-staff").update(is_active=False)
        self.assertEqual(self.client.get(queue).status_code, 403)



    def test_table_score_snapshot_stale_after_edit_and_refreshes_after_audit(self):
        self.admin()
        self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 200)
        endpoint = reverse("content-audit-scores")
        params = {"ids": str(self.post.pk)}
        key = str(self.post.pk)
        first = self.client.get(endpoint, params).data["scores"][key]
        self.assertFalse(first["stale"])
        published = reverse("published-content-audit-detail", kwargs={"post_id": self.post.pk})
        self.assertFalse(self.client.get(published).data["stale"])
        self.post.title_en = "Updated guide"
        self.post.save(update_fields=["title_en", "updated_at"])
        stale = self.client.get(endpoint, params).data["scores"][key]
        self.assertTrue(stale["stale"])
        self.assertEqual(stale["score"], first["score"])
        self.assertTrue(self.client.get(published).data["stale"])
        individual = self.client.get(reverse("content-item-audit", args=["post", self.post.pk]), {"individual": "1"})
        self.assertEqual(individual.status_code, 200)
        self.assertFalse(individual.data["snapshot"])
        self.assertFalse(individual.data["can_refresh_catalogue"])
        self.assertTrue(self.client.get(published).data["stale"])
        self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 200)
        latest = self.client.get(endpoint, params).data["scores"][key]
        self.assertFalse(latest["stale"])
        self.assertNotEqual(latest["checked_at"], first["checked_at"])
        self.assertFalse(self.client.get(published).data["stale"])
        detail = self.client.get(reverse("content-item-audit", args=["post", self.post.pk]))
        self.assertEqual(latest["score"], detail.data["row"]["audit_score"])

    def test_content_scores_are_scoped_and_match_saved_modal(self):
        from apps.portal.content_audit_score import content_audit_score

        self.assertEqual(content_audit_score({"priority": "No flags", "issues": ""}), 100)
        self.assertEqual(content_audit_score({"priority": "Review", "issues": "A | A | B"}), 90)
        self.assertEqual(content_audit_score({"priority": "High", "issues": "A"}), 59)
        self.assertIsNone(content_audit_score(None))
        jobs = Category.objects.create(name_en="Jobs", slug="jobs", is_active=True)
        hidden = Post.objects.create(category=jobs, slug="hidden-score", title_en="Hidden",
                                     status=Post.Status.PUBLISHED, published_at=timezone.now())
        self.admin()
        response = self.client.post(self.url, {"manual": True}, format="json")
        self.assertEqual(response.status_code, 200)
        scores = reverse("content-audit-scores")
        detail = reverse("content-item-audit", args=["post", self.post.pk])
        params = {"ids": f"{self.post.pk},{hidden.pk}"}
        result = self.client.get(scores, params)
        self.assertEqual(result.status_code, 200)
        self.assertEqual(set(result.data["scores"]), {str(self.post.pk), str(hidden.pk)})
        self.assertEqual(self.client.get(scores, {"all": "1"}).data, result.data)
        self.assertEqual(result.data["scores"][str(self.post.pk)]["score"],
                         self.client.get(detail).data["row"]["audit_score"])
        self.assertEqual(self.client.get(scores, {"ids": "invalid"}).status_code, 400)
        # Previously saved reports without a score index still work.
        measurement = SeoMeasurement.objects.get(service="content-audit")
        payload = measurement.latest
        payload.pop("scores")
        measurement.latest = payload
        measurement.save(update_fields=["latest"])
        self.assertEqual(self.client.get(scores, params).data, result.data)
        PortalStaff.objects.create(auth_user_id="score-staff", is_active=True,
                                   permissions=[], categories=["guides"])
        self.client.force_authenticate(user=ExternalAuthUser("score-staff", {
            "roles": ["user"], "email_verified": True, "is_deletion_scheduled": False,
        }))
        self.assertEqual(set(self.client.get(scores, params).data["scores"]), {str(self.post.pk)})
        self.assertEqual(self.client.get(scores, {"all": "1"}).status_code, 403)
        self.assertEqual(self.client.get(reverse("content-item-audit", args=["post", hidden.pk])).status_code, 404)
        draft = Post.objects.get(slug="private-draft")
        self.assertEqual(self.client.get(reverse("content-item-audit", args=["post", draft.pk])).status_code, 404)
        draft.owner_auth_id = "score-staff"
        draft.save(update_fields=["owner_auth_id"])
        result = self.client.get(reverse("content-item-audit", args=["post", draft.pk]))
        self.assertEqual(result.status_code, 200)
        self.assertFalse(result.data["snapshot"])
        self.assertIsInstance(result.data["row"]["audit_score"], int)
        self.assertEqual(self.client.get(scores, {"ids": str(draft.pk)}).data["scores"], {})

    def test_new_published_post_has_document_score_until_catalogue_refresh(self):
        self.admin()
        self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 200)
        new = Post.objects.create(category=self.category, slug="new-guide", title_en="New guide",
                                  status=Post.Status.PUBLISHED, published_at=timezone.now())
        endpoint = reverse("content-audit-scores")
        detail = reverse("content-item-audit", args=["post", new.pk])
        with patch("apps.portal.admin_content_audit.build_published_audit") as builder:
            score = self.client.get(endpoint, {"ids": str(new.pk)}).data["scores"][str(new.pk)]
            self.assertTrue(score["document_only"])
            self.assertEqual(score["score"], self.client.get(detail).data["row"]["audit_score"])
            builder.assert_not_called()
        self.assertEqual(self.client.post(self.url, {"manual": True}, format="json").status_code, 200)
        score = self.client.get(endpoint, {"ids": str(new.pk)}).data["scores"][str(new.pk)]
        self.assertNotIn("document_only", score)
        self.assertTrue(self.client.get(detail).data["snapshot"])
