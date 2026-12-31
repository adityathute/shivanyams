from datetime import timedelta
from unittest.mock import patch

from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.content_verification import (
    eligible_exception,
    source_required_for_verification,
)
from apps.portal.duplicate_content import AUDIT_VERSION
from apps.portal.models import Category, ContentVerification, Post


class ContentVerificationTests(APITestCase):
    def setUp(self):
        category = Category.objects.create(slug="jobs", name_en="Jobs")
        self.post = Post.objects.create(category=category, slug="verification-job",
                                       title_en="Verification job", status=Post.Status.PUBLISHED,
                                       published_at=timezone.now())
        self.finding = "Review application closing date; may be open-ended"
        self.report = {"audit_version": AUDIT_VERSION,
                       "checked_at": (timezone.now() + timedelta(seconds=1)).isoformat(),
                       "rows": [{"post_id": self.post.pk, "issues": self.finding}]}
        self.url = reverse("content-verification", args=[self.post.pk])
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))

    def payload(self):
        return {"revision": self.post.updated_at.isoformat(), "finding": self.finding,
                "decision": "not_specified", "source_url": "https://example.gov.in/notice.pdf",
                "reason": "The notice does not specify a final closing date."}

    def test_exception_requires_evidence_and_exact_revision(self):
        with patch("apps.portal.content_verification.saved_report", return_value=self.report):
            self.assertEqual(self.client.post(self.url, {**self.payload(), "source_url": ""}, format="json").status_code, 400)
            self.assertEqual(self.client.post(self.url, {**self.payload(), "revision": "old"}, format="json").status_code, 400)
            response = self.client.post(self.url, self.payload(), format="json")
            self.assertEqual(response.status_code, 201, response.data)
            self.assertEqual(response.data["state"], "current")
            self.assertEqual(ContentVerification.objects.count(), 1)
            self.post.title_en = "Edited"
            self.post.save(update_fields=["title_en", "updated_at"])
            response = self.client.get(self.url)
            self.assertEqual(response.data["history"][0]["state"], "stale")

    def test_latest_decision_controls_readiness_without_hiding_original_finding(self):
        with patch("apps.portal.content_verification.saved_report", return_value=self.report), patch("apps.portal.adsense_readiness.saved_report", return_value=self.report):
            self.assertEqual(self.client.post(self.url, self.payload(), format="json").status_code, 201)
            row = self.client.get(reverse("adsense-readiness")).data["posts"][0]
            self.assertEqual(row["findings"][0]["issue"], self.finding)
            self.assertEqual(row["findings"][0]["status"], "resolved_manually")
            self.assertEqual(row["status"], "manual_review_required")
            self.assertEqual(self.client.post(self.url, {**self.payload(), "decision": "correction_required"}, format="json").status_code, 201)
            row = self.client.get(reverse("adsense-readiness")).data["posts"][0]
            self.assertEqual(row["findings"][0]["status"], "review_required")

    def test_stale_priority_is_kept_separate_from_freshness_and_new_posts_are_counted(self):
        Post.objects.create(category=self.post.category, slug="new-published-post",
                            title_en="New published post", status=Post.Status.PUBLISHED,
                            published_at=timezone.now())
        report = {"audit_version": AUDIT_VERSION,
                  "checked_at": (timezone.now() - timedelta(days=1)).isoformat(),
                  "compared_published_posts": 1,
                  "rows": [{"post_id": self.post.pk, "priority": "High",
                            "issues": "Placeholder title (en)"}]}
        with patch("apps.portal.admin_content_audit.saved_report", return_value=report), \
             patch("apps.portal.content_verification.snapshot_stale", return_value=True), \
             patch("apps.portal.incremental_audit.current_results", return_value={}):
            response = self.client.get(reverse("admin-content-audit"))
        self.assertEqual(response.status_code, 200, response.data)
        saved = response.data["report"]
        self.assertEqual(saved["review_counts"]["High"], 1)
        self.assertEqual(saved["freshness_counts"]["Stale"], 1)
        self.assertEqual(saved["current_published_posts"], 2)
        self.assertEqual(saved["not_checked_posts"], 1)
        self.assertEqual(saved["rows"][0]["review_status"], "High")
        self.assertEqual(saved["rows"][0]["freshness_status"], "Stale")

    def test_non_admin_and_non_exception_findings(self):
        self.assertFalse(eligible_exception("Missing title"))
        self.client.force_authenticate(user=ExternalAuthUser("member", {"roles": ["user"]}))
        self.assertEqual(self.client.get(self.url).status_code, 403)
        self.assertEqual(self.client.post(self.url, self.payload(), format="json").status_code, 403)


    def test_manual_checklist_requires_all_current_revision_items(self):
        with patch("apps.portal.content_verification.saved_report", return_value=self.report):
            response = self.client.get(self.url)
            self.assertEqual(response.data["manual_status"], "Pending")
            checklist = response.data["checklist"]
            self.assertEqual(len(checklist), 8)
            self.assertIn("Official recruitment notification", checklist[1])
            payload = self.payload()
            payload["decision"] = "verified"
            payload["reason"] = "Checked against the current official notice and rendered page."
            for item in checklist[:-1]:
                payload["finding"] = item
                saved = self.client.post(self.url, payload, format="json")
                self.assertEqual(saved.status_code, 201, saved.data)
            response = self.client.get(self.url)
            self.assertEqual(response.data["manual_status"], "In Progress")
            payload["finding"] = checklist[-1]
            saved = self.client.post(self.url, payload, format="json")
            self.assertEqual(saved.status_code, 201, saved.data)
            response = self.client.get(self.url)
            self.assertEqual(response.data["manual_status"], "Passed")
            self.assertTrue(all(item["status"] == "verified" for item in response.data["manual_checks"]))
            self.post.title_en = "Changed after verification"
            self.post.save(update_fields=["title_en", "updated_at"])
            response = self.client.get(self.url)
            self.assertEqual(response.data["manual_status"], "Needs Recheck")



    def test_adsense_dashboard_counts_current_manual_passed_posts(self):
        Post.objects.create(category=self.post.category, slug="pending-manual-post",
                            title_en="Pending manual post", status=Post.Status.PUBLISHED,
                            published_at=timezone.now())

        from apps.portal.content_verification import manual_checklist_for

        checklist = manual_checklist_for(self.post)
        payload = self.payload()
        payload.update({"decision": "not_applicable", "source_url": "",
                        "reason": "Reviewed; this item does not apply to the published post."})
        with patch("apps.portal.content_verification.saved_report", return_value=self.report), \
             patch("apps.portal.adsense_readiness.saved_report", return_value=self.report):
            for item in checklist:
                payload["finding"] = item
                saved = self.client.post(self.url, payload, format="json")
                self.assertEqual(saved.status_code, 201, saved.data)

            response = self.client.get(reverse("adsense-readiness"))
            self.assertEqual(response.status_code, 200, response.data)
            self.assertEqual(response.data["posts"][0]["manual_status"], "Passed")
            self.assertEqual(response.data["manual_counts"]["Passed"], 1)
            self.assertEqual(response.data["manual_counts"]["Pending"], 1)
            self.assertEqual(response.data["manual_verified_items"], len(checklist))

    def test_adsense_dashboard_counts_partial_manual_verification_as_in_progress(self):
        Post.objects.create(category=self.post.category, slug="pending-manual-post",
                            title_en="Pending manual post", status=Post.Status.PUBLISHED,
                            published_at=timezone.now())

        from apps.portal.content_verification import manual_checklist_for

        item = manual_checklist_for(self.post)[0]
        payload = self.payload()
        payload.update({"finding": item, "decision": "not_applicable", "source_url": "",
                        "reason": "This item does not apply to the published post."})
        with patch("apps.portal.content_verification.saved_report", return_value=self.report), \
             patch("apps.portal.adsense_readiness.saved_report", return_value=self.report):
            self.assertEqual(self.client.post(self.url, payload, format="json").status_code, 201)
            response = self.client.get(reverse("adsense-readiness"))
            self.assertEqual(response.data["posts"][0]["manual_status"], "In Progress")
            self.assertEqual(response.data["manual_counts"]["In Progress"], 1)
            self.assertEqual(response.data["manual_counts"]["Pending"], 1)

    def test_manual_not_applicable_and_unable_to_verify_do_not_require_source_url(self):
        with patch("apps.portal.content_verification.saved_report", return_value=self.report):
            checklist = self.client.get(self.url).data["checklist"]
            payload = self.payload()
            payload.update({"finding": checklist[0], "decision": "not_applicable",
                            "source_url": "", "reason": "This item genuinely does not apply to this post."})
            response = self.client.post(self.url, payload, format="json")
            self.assertEqual(response.status_code, 201, response.data)
            self.assertEqual(response.data["source_url"], "")
            payload.update({"finding": checklist[1], "decision": "unable_to_verify",
                            "reason": "No authoritative public source is available to verify this claim."})
            response = self.client.post(self.url, payload, format="json")
            self.assertEqual(response.status_code, 201, response.data)
            self.assertEqual(response.data["source_url"], "")
            self.assertEqual(self.client.get(self.url).data["manual_status"], "In Progress")

    def test_source_url_is_required_only_for_source_dependent_checks(self):
        from apps.portal.content_verification import manual_checklist_for

        checklist = manual_checklist_for(self.post)
        self.assertFalse(source_required_for_verification(self.post, checklist[0]))
        self.assertTrue(source_required_for_verification(self.post, checklist[1]))
        self.assertTrue(source_required_for_verification(self.post, checklist[2]))
        self.post.category.slug = "tools"
        self.assertFalse(source_required_for_verification(self.post, checklist[1]))
        self.post.category.slug = "videos"
        self.assertFalse(source_required_for_verification(self.post, checklist[2]))

    def test_verified_editorial_check_without_source_url_is_allowed_when_not_source_dependent(self):
        from apps.portal.content_verification import MANUAL_CHECKLIST

        with patch("apps.portal.content_verification.saved_report", return_value=self.report):
            payload = self.payload()
            payload.update({"finding": MANUAL_CHECKLIST[0], "decision": "verified",
                            "source_url": "", "reason": "Reviewed the published explanation for originality and usefulness."})
            response = self.client.post(self.url, payload, format="json")
            self.assertEqual(response.status_code, 201, response.data)

    def test_verified_official_source_check_still_requires_url(self):
        from apps.portal.content_verification import MANUAL_CHECKLIST

        with patch("apps.portal.content_verification.saved_report", return_value=self.report):
            payload = self.payload()
            payload.update({"finding": MANUAL_CHECKLIST[1], "decision": "verified",
                            "source_url": "", "reason": "Checked the links and PDFs."})
            response = self.client.post(self.url, payload, format="json")
            self.assertEqual(response.status_code, 400)

    def test_category_checklists_are_short_and_specific_for_tools_and_videos(self):
        with patch("apps.portal.content_verification.saved_report", return_value=self.report):
            for slug, expected_count, expected_phrase in (
                ("tools", 4, "Tool opens"),
                ("videos", 4, "Video opens"),
            ):
                self.post.category.slug = slug
                self.post.category.save(update_fields=["slug"])
                response = self.client.get(self.url)
                self.assertEqual(response.status_code, 200, response.data)
                self.assertEqual(len(response.data["checklist"]), expected_count)
                self.assertTrue(response.data["checklist"][0].startswith(expected_phrase))
                self.assertEqual(len(response.data["manual_checks"]), expected_count)
                self.assertEqual(response.data["manual_status"], "Pending")
