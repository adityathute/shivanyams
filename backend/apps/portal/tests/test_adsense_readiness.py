from datetime import timedelta
from unittest.mock import patch

from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.portal.adsense_readiness import post_readiness, website_checks
from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, PortalStaff, Post, WebsiteVerification


class AdsenseReadinessTests(APITestCase):
    def setUp(self):
        jobs = Category.objects.create(slug="jobs", name_en="Jobs")
        guides = Category.objects.create(slug="guides", name_en="Guides")
        self.job = Post.objects.create(category=jobs, title_en="Public job", slug="job",
                                       owner_auth_id="other", status=Post.Status.PUBLISHED,
                                       published_at=timezone.now())
        self.guide = Post.objects.create(category=guides, title_en="Public guide", slug="guide",
                                         owner_auth_id="other", status=Post.Status.PUBLISHED,
                                         published_at=timezone.now())
        Post.objects.create(category=jobs, title_en="Private draft", slug="draft", owner_auth_id="other")
        self.staff = PortalStaff.objects.create(auth_user_id="staff", is_active=True,
                                                categories=["jobs"], permissions=["posts.export"])
        self.url = reverse("adsense-readiness")

    def login_staff(self):
        self.client.force_authenticate(user=ExternalAuthUser("staff", {"roles": ["user"],
            "email_verified": True, "is_deletion_scheduled": False}))

    def test_website_checks_do_not_claim_verification(self):
        checks = website_checks()
        self.assertEqual(len(checks), 72)
        self.assertTrue(all(row["status"] == "not_verified" for row in checks))

    def test_post_findings_are_not_approval_scores(self):
        self.assertEqual(post_readiness(None, "current")["status"], "not_checked")
        self.assertEqual(post_readiness({"issues": ""}, "current")["status"], "manual_review_required")
        row = {"issues": "Placeholder narrative | Review SEO guidance; see SEO findings"}
        result = post_readiness(row, "current")
        self.assertEqual(result["status"], "review_required")
        self.assertEqual(len(result["findings"]), 1)
        self.assertEqual(result["findings"][0]["priority"], "high")
        self.assertEqual(post_readiness(row, "stale")["status"], "stale")

    @patch("apps.portal.adsense_readiness.saved_report", return_value=None)
    def test_admin_and_staff_scope(self, _saved):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual({row["post_id"] for row in response.data["posts"]}, {self.job.pk, self.guide.pk})
        self.assertEqual(len(response.data["website_checks"]), 72)
        self.login_staff()
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual([row["post_id"] for row in response.data["posts"]], [self.job.pk])
        self.assertEqual(response.data["website_checks"], [])
        self.staff.permissions = []
        self.staff.save(update_fields=["permissions"])
        self.assertEqual(self.client.get(self.url).status_code, 403)

    def test_stale_snapshot_and_no_public_access(self):
        snapshot = {"checked_at": (timezone.now() - timedelta(days=1)).isoformat(),
                    "rows": [{"post_id": self.job.pk, "issues": "Placeholder narrative"}]}
        with patch("apps.portal.adsense_readiness.saved_report", return_value=snapshot):
            self.login_staff()
            response = self.client.get(self.url)
            self.assertEqual(response.status_code, 200, response.data)
            self.assertEqual(response.data["posts"][0]["status"], "stale")
        self.client.force_authenticate(user=ExternalAuthUser("member", {"roles": ["user"]}))
        self.assertEqual(self.client.get(self.url).status_code, 403)

    def test_website_verification_is_admin_only_and_append_only(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        endpoint = reverse("website-readiness-verification")
        initial = self.client.get(endpoint)
        self.assertEqual(initial.status_code, 200, initial.data)
        check = initial.data["website_checks"][0]
        self.assertEqual(check["status"], "not_verified")
        payload = {"key": check["key"], "decision": "verified", "source_url": "https://example.gov.in/notice",
                   "reason": "Checked the current official publisher evidence."}
        saved = self.client.post(endpoint, payload, format="json")
        self.assertEqual(saved.status_code, 201, saved.data)
        self.assertEqual(WebsiteVerification.objects.filter(check_key=check["key"]).count(), 1)
        refreshed = self.client.get(self.url)
        self.assertEqual(refreshed.status_code, 200, refreshed.data)
        saved_check = next(row for row in refreshed.data["website_checks"] if row["key"] == check["key"])
        self.assertEqual(saved_check["status"], "verified")
        self.assertEqual(saved_check["source_url"], payload["source_url"])
        payload["decision"] = "correction_required"
        payload["source_url"] = ""
        payload["reason"] = "The public evidence needs correction."
        second = self.client.post(endpoint, payload, format="json")
        self.assertEqual(second.status_code, 201, second.data)
        self.assertEqual(WebsiteVerification.objects.filter(check_key=check["key"]).count(), 2)
        latest = self.client.get(endpoint).data["website_checks"][0]
        self.assertEqual(latest["status"], "correction_required")

    def test_verified_website_check_requires_evidence_url_and_reason(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        endpoint = reverse("website-readiness-verification")
        check = self.client.get(endpoint).data["website_checks"][0]
        response = self.client.post(endpoint, {"key": check["key"], "decision": "verified",
            "source_url": "", "reason": "Reviewed."}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(WebsiteVerification.objects.count(), 0)

    def test_staff_cannot_read_or_write_website_verification(self):
        self.login_staff()
        endpoint = reverse("website-readiness-verification")
        self.assertEqual(self.client.get(endpoint).status_code, 403)
        self.assertEqual(self.client.post(endpoint, {}, format="json").status_code, 403)
