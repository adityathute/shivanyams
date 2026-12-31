from datetime import datetime, timedelta
from io import BytesIO
from unittest.mock import patch
from zipfile import ZipFile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import (
    AdminIdentity,
    Category,
    PortalStaff,
    Post,
    StaffSubmission,
    StaffSubmissionEvent,
    WebsiteView,
    WebsiteVisitor,
)
from apps.portal.visitor_analytics import VisitorAnalytics, account_key, browser_key

VERIFIED = {"roles": ["user"], "email_verified": True, "is_deletion_scheduled": False}
NOW = datetime.fromisoformat("2026-12-17T17:00:00+05:30")


class StaffStatisticsTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        Category.objects.create(name_en="Jobs", slug="jobs")
        Category.objects.create(name_en="Exams", slug="exams")
        PortalStaff.objects.create(auth_user_id="staff", display_name="Staff One", is_active=True,
                                   categories=["jobs"], permissions=["posts.create", "posts.import"])

    def login(self, admin=False):
        self.client.force_authenticate(user=ExternalAuthUser(
            "admin" if admin else "staff", {"roles": ["admin"]} if admin else VERIFIED,
        ))

    def proposal(self, author="staff", category="jobs", source="unknown", state="draft", age=0, target=None):
        item = StaffSubmission.objects.create(author_auth_id=author, category_slug=category,
                                              title="Example", slug="example", source=source,
                                              status=state, target_post_id=target)
        StaffSubmission.objects.filter(pk=item.pk).update(created_at=NOW - timedelta(days=age, hours=1))
        return item

    def event(self, item, action, revision, at):
        event = StaffSubmissionEvent.objects.create(submission=item, actor_auth_id="staff" if action == "submit" else "admin",
                                                    action=action, revision=revision)
        StaffSubmissionEvent.objects.filter(pk=event.pk).update(created_at=at)

    def report(self, admin=False, **params):
        self.login(admin)
        endpoint = reverse("admin-staff-statistics" if admin else "staff-statistics")
        with patch("apps.portal.staff_statistics.timezone.now", return_value=NOW):
            return self.client.get(endpoint, params)

    def test_period_scope_and_unknown_source(self):
        self.proposal(source="manual")
        self.proposal(source="json", target=12)
        self.proposal(age=40)
        self.proposal(category="exams", source="zip")
        self.proposal(author="another")
        response = self.report(period="month")
        self.assertEqual(response.status_code, 200, response.data)
        data = response.data
        self.assertEqual(data["totals"]["created"], 2)
        self.assertEqual(data["totals"]["new"], 1)
        self.assertEqual(data["totals"]["revisions"], 1)
        self.assertEqual(data["totals"]["manual"], 1)
        self.assertEqual(data["totals"]["json"], 1)
        self.assertEqual(data["current_status"]["draft"], 3)
        self.assertEqual(data["cohort_status"]["draft"], 2)
        self.assertEqual(sum(row["created"] for row in data["timeline"]["rows"]), 2)
        self.assertIsNone(data["review"]["approval_rate"])
        self.assertIsNone(data["review"]["average_hours"])
        self.assertEqual(self.report(period="all").data["totals"]["unknown"], 1)

    def test_review_rounds_and_duration_across_period_boundary(self):
        item = self.proposal(state="published", age=40)
        self.event(item, "submit", 2, NOW - timedelta(days=20))
        self.event(item, "request_changes", 3, NOW - timedelta(hours=10))
        self.event(item, "submit", 5, NOW - timedelta(hours=8))
        self.event(item, "approve", 6, NOW - timedelta(hours=6))
        # Returning an approved submission is not a new review round.
        self.event(item, "request_changes", 7, NOW - timedelta(hours=5))
        self.event(item, "submit", 9, NOW - timedelta(hours=4))
        self.event(item, "approve", 10, NOW - timedelta(hours=2))
        self.event(item, "publish", 11, NOW - timedelta(hours=1))
        data = self.report(period="month").data
        self.assertEqual(data["totals"]["created"], 0)
        self.assertEqual(data["movements"]["submit"], 2)
        self.assertEqual(data["totals"]["unique_submitted"], 1)
        self.assertEqual(data["totals"]["published_new"], 1)
        self.assertEqual(data["review"]["reviewed"], 3)
        self.assertEqual(data["review"]["approved"], 2)
        self.assertEqual(data["review"]["returned"], 1)
        self.assertEqual(data["review"]["approval_rate"], 66.7)
        self.assertEqual(data["review"]["average_hours"], 158.0)
        self.assertNotIn("actor_auth_id", data["activity"]["rows"][0])

    def test_admin_history_retained_after_registry_removal(self):
        item = self.proposal(source="zip", target=10, state="published")
        self.event(item, "publish", 4, NOW - timedelta(minutes=10))
        PortalStaff.objects.filter(pk="staff").delete()
        response = self.report(admin=True, period="all")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertEqual(response.data["contributors"]["rows"][0]["configuration"], "historical")
        self.assertEqual(response.data["totals"]["published_revisions"], 1)
        individual = self.report(admin=True, auth_user_id="staff", period="all")
        self.assertEqual(individual.data["totals"]["created"], 1)
        self.assertEqual(self.report(period="all").status_code, 403)
        self.assertTrue(StaffSubmission.objects.filter(pk=item.pk).exists())

    def test_admin_report_resolves_creator_actor_and_historical_account_names(self):
        AdminIdentity.objects.create(auth_user_id="admin", full_name="Review Admin", email="admin@example.test")
        AdminIdentity.objects.create(auth_user_id="former", full_name="Former Staff", email="former@example.test")
        item = self.proposal()
        self.event(item, "approve", 2, NOW - timedelta(minutes=3))
        former = self.proposal(author="former")
        self.event(former, "publish", 3, NOW - timedelta(minutes=2))
        missing = self.proposal(author="missing")
        self.event(missing, "publish", 4, NOW - timedelta(minutes=1))

        data = self.report(admin=True, period="all").data
        activity = {row["submission_id"]: row for row in data["activity"]["rows"]}
        self.assertEqual(activity[item.pk]["creator_name"], "Staff One")
        self.assertEqual(activity[item.pk]["actor_name"], "Review Admin")
        self.assertEqual(activity[former.pk]["creator_name"], "Former Staff")
        self.assertEqual(activity[missing.pk]["creator_name"], "Unknown Account")
        contributors = {row["author_auth_id"]: row for row in data["contributors"]["rows"]}
        self.assertEqual(contributors["former"]["display_name"], "Former Staff")
        self.assertEqual(contributors["former"]["configuration"], "historical")
        self.assertEqual(contributors["missing"]["display_name"], "Unknown Account")
        self.assertEqual(self.report(admin=True, auth_user_id="former", period="all").data["display_name"], "Former Staff")
        self.assertNotIn("@example.test", str(data))
        personal = self.report(period="all").data
        event = personal["activity"]["rows"][0]
        for key in ("creator_name", "actor_name", "actor_auth_id", "submission__author_auth_id"):
            self.assertNotIn(key, event)
        self.assertNotIn("contributors", personal)

    def test_permissions_filters_and_pagination(self):
        for _ in range(16):
            item = self.proposal()
            self.event(item, "created", 1, NOW - timedelta(minutes=1))
        result = self.report(period="today", page=2).data
        self.assertEqual(result["activity"]["total"], 16)
        self.assertEqual(len(result["activity"]["rows"]), 1)
        self.assertEqual(self.report(period="invalid").status_code, 400)
        self.assertEqual(self.report(auth_user_id="another").status_code, 400)
        self.assertEqual(self.report(page=0).status_code, 400)
        self.login()
        self.assertEqual(self.client.get(reverse("admin-staff-statistics")).status_code, 403)
        self.client.force_authenticate(user=None)
        self.assertIn(self.client.get(reverse("staff-statistics")).status_code, (401, 403))

    def test_new_sources_assigned_by_server(self):
        import json

        self.login()
        def document(slug):
            return {"schema_version": "1.0", "category": "jobs", "post": {"title_en": slug, "slug": slug}}

        response = self.client.post(reverse("staff-submissions"), {"document": document("manual")}, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        response = self.client.post(reverse("staff-submission-import"), document("json-post"), format="json")
        self.assertEqual(response.status_code, 201, response.data)
        content = BytesIO()
        with ZipFile(content, "w") as archive:
            archive.writestr("post.json", json.dumps(document("zip-post")))
        upload = SimpleUploadedFile("posts.zip", content.getvalue(), content_type="application/zip")
        response = self.client.post(reverse("staff-submission-import"), {"archive": upload}, format="multipart")
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(dict(StaffSubmission.objects.values_list("slug", "source")),
                         {"manual": "manual", "json-post": "json", "zip-post": "zip"})
        self.assertEqual(self.client.post(reverse("staff-submissions"), {
            "document": document("spoofed"), "source": "zip",
        }, format="json").status_code, 400)

    def test_dashboard_separates_private_submissions_from_live_posts(self):
        self.proposal(state="pending_review")
        self.proposal(category="exams", state="approved")
        self.login()
        response = self.client.get(reverse("staff-dashboard"))
        self.assertEqual(response.data["counts"]["total"], 0)
        self.assertEqual(response.data["submission_counts"], {"pending_review": 1})
        self.login(admin=True)
        response = self.client.get(reverse("admin-staff-registry"))
        self.assertEqual(response.data["submission_counts"], {"pending_review": 1, "approved": 1})

    def test_website_statistics_requires_explicit_permission(self):
        self.login()
        endpoint = reverse("staff-website-statistics")
        self.assertEqual(self.client.get(endpoint).status_code, 403)
        PortalStaff.objects.filter(pk="staff").update(permissions=["statistics.website"])
        self.assertEqual(self.client.get(endpoint).status_code, 200)
        self.assertIn("statistics.website", self.client.get(reverse("staff-dashboard")).data["configured_permissions"])
        PortalStaff.objects.filter(pk="staff").update(permissions=[])
        self.assertEqual(self.client.get(endpoint).status_code, 403)
        self.login(admin=True)
        self.assertEqual(self.client.get(endpoint).status_code, 403)
        self.client.force_authenticate(user=None)
        self.assertIn(self.client.get(endpoint).status_code, (401, 403))

    def test_website_statistics_aggregate_only_and_all_public_categories(self):
        PortalStaff.objects.filter(pk="staff").update(permissions=["statistics.website"])
        exams = Category.objects.get(slug="exams")
        Post.objects.create(category=exams, slug="public-exam", title_en="Public exam",
                            status=Post.Status.PUBLISHED, published_at=NOW, is_active=True)
        Post.objects.create(category=exams, slug="private-exam", title_en="Private exam")
        visitor = WebsiteVisitor.objects.create(visitor_id="test-visitor", full_name="Private Name", ip_address="192.0.2.1")
        for path in ("/jobs", "/exams", "/staff", "/admin/statistics"):
            view = WebsiteView.objects.create(visitor=visitor, path=path, full_name="Private Name")
            WebsiteView.objects.filter(pk=view.pk).update(viewed_at=NOW - timedelta(hours=1))
        old = WebsiteView.objects.create(visitor=visitor, path="/")
        WebsiteView.objects.filter(pk=old.pk).update(viewed_at=NOW - timedelta(days=40))
        self.login()
        endpoint = reverse("staff-website-statistics")
        with patch("apps.portal.staff_statistics.timezone.now", return_value=NOW):
            response = self.client.get(endpoint, {"period": "month"})
            self.assertEqual(response.status_code, 200, response.data)
            self.assertIn("no-store", response["Cache-Control"])
            self.assertEqual(response.data["views"], 2)
            self.assertEqual(sum(row["views"] for row in response.data["timeline"]["rows"]), 2)
            self.assertEqual(sum(row["views"] for row in response.data["devices"]), 2)
            self.assertEqual(sum(row["views"] for row in response.data["sources"]), 2)
            self.assertEqual(response.data["most_viewed_posts"], [])
            self.assertEqual(self.client.get(reverse("admin-dashboard-stats")).status_code, 403)
            self.assertEqual(self.client.get(reverse("admin-statistics-records")).status_code, 403)
            self.assertNotIn("non_public", response.data)
            self.assertNotIn("visitor_behaviour", response.data)
            self.assertEqual(response.data["visitor_identities"], 1)
            self.assertEqual(response.data["published_posts"], 1)
            self.assertEqual(response.data["categories"], [{"category__slug": "exams", "total": 1}])
            self.assertNotIn("Private Name", str(response.data))
            self.assertNotIn("192.0.2.1", str(response.data))
            self.assertNotIn("test-visitor", str(response.data))
            self.assertEqual(self.client.get(endpoint, {"period": "all"}).data["views"], 3)
            self.assertEqual(self.client.get(endpoint, {"period": "invalid"}).status_code, 400)
            self.assertEqual(self.client.get(endpoint, {"visitor_id": "test-visitor"}).status_code, 400)

    def test_website_identity_resolution_matches_admin_across_levels(self):
        browser = browser_key("same-browser")
        guest = WebsiteVisitor.objects.create(visitor_id=browser)
        account = WebsiteVisitor.objects.create(visitor_id=account_key("member"), auth_user_id="member")
        other = WebsiteVisitor.objects.create(visitor_id=browser_key("other-browser"))
        for visitor, key, auth, age in (
            (guest, browser, "", 3),
            (account, browser, "member", 2),
            (other, other.visitor_id, "", 1),
        ):
            row = WebsiteView.objects.create(visitor=visitor, browser_key=key, auth_user_id=auth, path="/jobs")
            WebsiteView.objects.filter(pk=row.pk).update(viewed_at=NOW - timedelta(hours=age))
        expected = VisitorAnalytics(upper=NOW).event_identity_count(WebsiteView.objects.all())
        self.assertEqual(expected, 2)
        self.login()
        for grant in ("statistics.website", "statistics.website.standard", "statistics.website.advanced"):
            PortalStaff.objects.filter(pk="staff").update(permissions=[grant])
            with patch("apps.portal.staff_statistics.timezone.now", return_value=NOW):
                result = self.client.get(reverse("staff-website-statistics"), {"period": "today"})
            self.assertEqual(result.status_code, 200, result.data)
            self.assertEqual(result.data["views"], 3)
            self.assertEqual(result.data["visitor_identities"], expected)
            if grant.endswith(".advanced"):
                self.assertEqual(result.data["advanced"]["registered_visitors"], 1)
                self.assertEqual(result.data["advanced"]["anonymous_visitors"], 1)
                self.assertEqual(result.data["advanced"]["windows"]["1"], 2)
            self.assertNotIn(browser, str(result.data))
