# File Location: shivanyams/backend/apps/portal/tests/test_post_transfer.py
# Cleanup Status: Cleanup Pending
# Cleanup Info: All-category transfer and draft safety regression tests; not executed.
import json
from io import BytesIO
from unittest.mock import patch
from zipfile import ZipFile

from django.urls import reverse
from rest_framework.test import APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import Category, Post, PostVersion
from apps.portal.post_transfer import CATEGORIES, MAX_BULK_EXPORT_POSTS, contract


class PostTransferTests(APITestCase):
    def setUp(self):
        self.client.force_authenticate(user=ExternalAuthUser("admin", {"roles": ["admin"]}))
        for kind in CATEGORIES:
            Category.objects.create(slug=kind, name_en=kind)

    def payload(self, kind):
        return {"schema_version": "1.0", "category": kind, "post": {
            "title_en": "Example " + kind, "title_mr": "उदाहरण", "title_hi": "उदाहरण",
            "slug": "transfer-" + kind, "meta_keywords": ["example"],
            CATEGORIES[kind]: {},
        }}

    def test_import_progress_is_scoped_and_validation_rolls_back(self):
        from uuid import uuid4
        run_id = str(uuid4())
        url = reverse("post-transfer-import")
        payload = self.payload("jobs")
        payload["post"].pop(CATEGORIES["jobs"])
        response = self.client.post(url + "?validate=1", payload, format="json", HTTP_X_IMPORT_RUN=run_id)
        self.assertEqual(response.status_code, 200, response.data)
        self.assertFalse(Post.objects.filter(slug=payload["post"]["slug"]).exists())
        status = self.client.get(url + "?progress=" + run_id)
        self.assertEqual(status.data["progress"], {"processed": 1, "total": 1, "phase": "finalizing"})
        self.client.force_authenticate(user=ExternalAuthUser("other-admin", {"roles": ["admin"]}))
        self.assertIsNone(self.client.get(url + "?progress=" + run_id).data["progress"])

    def test_video_upload_date_contract_and_transfer(self):
        response = self.client.get(reverse("post-transfer-contract", args=["videos"]))
        self.assertEqual(response.status_code, 200)
        detail = response.data["schema"]["properties"]["post"]["properties"]["video_details"]
        self.assertEqual(detail["properties"]["upload_date"], {
            "anyOf": [{"type": "string", "format": "date"}, {"type": "null"}],
        })
        self.assertNotIn("upload_date", detail.get("required", []))
        self.assertIsNone(response.data["template"]["post"]["video_details"]["upload_date"])
        payload = self.payload("videos")
        payload["post"]["video_details"] = {
            "video_url": "https://example.com/tutorial.mp4", "upload_date": "2020-02-29",
        }
        response = self.client.post(reverse("post-transfer-import"), payload, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        export = self.client.get(reverse("post-transfer-export", args=["videos", payload["post"]["slug"]]))
        self.assertEqual(export.status_code, 200)
        self.assertEqual(export.data["post"]["video_details"]["upload_date"], "2020-02-29")

    def test_contracts_and_drafts(self):
        for kind in CATEGORIES:
            with self.subTest(kind=kind):
                contract = self.client.get(reverse("post-transfer-contract", args=[kind]))
                self.assertEqual(contract.status_code, 200)
                self.assertIn(CATEGORIES[kind], contract.data["schema"]["properties"]["post"]["properties"])
                payload = self.payload(kind)
                # Required model-specific data can be supplied through the same writer.
                payload["post"].pop(CATEGORIES[kind])
                response = self.client.post(reverse("post-transfer-import") + "?validate=1", payload, format="json")
                self.assertEqual(response.status_code, 200, response.data)
                self.assertFalse(Post.objects.filter(slug=payload["post"]["slug"]).exists())
                response = self.client.post(reverse("post-transfer-import"), payload, format="json")
                self.assertEqual(response.status_code, 201, response.data)
                post = Post.objects.get(pk=response.data["id"])
                self.assertEqual(post.status, Post.Status.DRAFT)
                self.assertIsNone(post.published_at)
                self.assertFalse(PostVersion.objects.get(post=post).is_published)
                export = self.client.get(reverse("post-transfer-export", args=[kind, post.slug]))
                self.assertEqual(export.status_code, 200)
                self.assertEqual(export.data["post"]["title_mr"], "उदाहरण")
                self.assertNotIn("status", export.data["post"])
                self.assertEqual(self.client.post(reverse("post-transfer-import"), payload, format="json").status_code, 400)

    def test_optional_choice_contract_accepts_blank(self):
        from rest_framework import serializers
        from rest_framework.exceptions import ValidationError

        from apps.portal.post_transfer import contract, field_schema, inspect_value

        schema = contract("jobs")["properties"]["post"]["properties"]["job_details"]
        age_schema = schema["properties"]["age_criteria_type"]
        self.assertIn("", age_schema["enum"])
        inspect_value("", age_schema)
        inspect_value("age_range", age_schema)
        with self.assertRaises(ValidationError):
            inspect_value("invalid_age_type", age_schema)
        required_choice = field_schema(serializers.ChoiceField(choices=["valid"]))
        with self.assertRaises(ValidationError):
            inspect_value("", required_choice)

    def test_update_omits_unrelated_category_details(self):
        url = reverse("post-transfer-import")
        for kind, detail_key in CATEGORIES.items():
            with self.subTest(kind=kind):
                payload = self.payload(kind)
                payload["post"].pop(detail_key)
                created = self.client.post(url, payload, format="json")
                self.assertEqual(created.status_code, 201, created.data)
                post = Post.objects.get(pk=created.data["id"])
                pending = PostVersion.objects.get(post=post, is_published=False)
                snapshot = dict(pending.payload)
                for unrelated in CATEGORIES.values():
                    if unrelated != detail_key:
                        snapshot[unrelated] = None
                pending.payload = snapshot
                pending.save(update_fields=["payload"])
                payload["post"]["title_mr"] = "सुधारित"
                update_url = url + f"?mode=update&target_id={post.pk}"
                validated = self.client.post(update_url + "&validate=1", payload, format="json")
                self.assertEqual(validated.status_code, 200, validated.data)
                updated = self.client.post(update_url, payload, format="json")
                self.assertIn(updated.status_code, (200, 201), updated.data)
                post.refresh_from_db()
                self.assertEqual(post.title_mr, "सुधारित")
                for unrelated in CATEGORIES.values():
                    if unrelated != detail_key:
                        self.assertIsNone(getattr(post, unrelated, None))

    def test_review_changes_and_stale_token(self):
        url = reverse("post-transfer-import")
        payload = self.payload("jobs")
        payload["post"].pop("job_details")
        created = self.client.post(url, payload, format="json")
        self.assertEqual(created.status_code, 201, created.data)
        post = Post.objects.get(pk=created.data["id"])
        update_url = url + f"?mode=update&target_id={post.pk}"
        payload["post"]["title_mr"] = "सुधारित"
        validated = self.client.post(update_url + "&validate=1", payload, format="json")
        self.assertEqual(validated.status_code, 200, validated.data)
        self.assertIn({"path": ["title_mr"], "before": "उदाहरण", "after": "सुधारित", "kind": "modified"}, validated.data["changes"])
        post.refresh_from_db()
        self.assertEqual(post.title_mr, "उदाहरण")
        rejected = self.client.post(update_url + "&review_token=stale", payload, format="json")
        self.assertEqual(rejected.status_code, 400, rejected.data)
        applied = self.client.post(update_url + "&review_token=" + validated.data["review_token"], payload, format="json")
        self.assertEqual(applied.status_code, 201, applied.data)
        post.refresh_from_db()
        self.assertEqual(post.title_mr, "सुधारित")
        unchanged = self.client.post(update_url + "&validate=1", payload, format="json")
        self.assertEqual(unchanged.status_code, 200, unchanged.data)
        self.assertEqual(unchanged.data["changes"], [])
        self.assertEqual(unchanged.data["action"], "unchanged")
        versions = post.versions.count()
        stamp = post.updated_at
        repeated = self.client.post(update_url + "&review_token=" + unchanged.data["review_token"], payload, format="json")
        self.assertEqual(repeated.status_code, 200, repeated.data)
        self.assertEqual(repeated.data["action"], "unchanged")
        post.refresh_from_db()
        self.assertEqual(post.versions.count(), versions)
        self.assertEqual(post.updated_at, stamp)

    def test_mixed_import_skips_identical_posts_and_rejects_changed_review_plan(self):
        url = reverse("post-transfer-import")
        first = self.payload("jobs")
        first["post"].pop("job_details")
        second = self.payload("schemes")
        second["post"].pop(CATEGORIES["schemes"])
        for document in (first, second):
            response = self.client.post(url, document, format="json")
            self.assertEqual(response.status_code, 201, response.data)
        untouched = Post.objects.get(slug=first["post"]["slug"])
        stamp, versions = untouched.updated_at, untouched.versions.count()
        second["post"]["title_mr"] = "नवीन योजना"
        target = url + "?mode=upsert"
        preview = self.client.post(target + "&validate=1", [first, second], format="json")
        self.assertEqual(preview.status_code, 200, preview.data)
        self.assertEqual([row["action"] for row in preview.data["results"]], ["unchanged", "update"])
        token = preview.data["review_token"]
        first["post"]["title_hi"] = "बदला हुआ"
        stale = self.client.post(target + "&review_token=" + token, [first, second], format="json")
        self.assertEqual(stale.status_code, 400, stale.data)
        first["post"]["title_hi"] = "उदाहरण"
        applied = self.client.post(target + "&review_token=" + token, [first, second], format="json")
        self.assertEqual(applied.status_code, 201, applied.data)
        self.assertEqual([row["action"] for row in applied.data["results"]], ["unchanged", "update"])
        untouched.refresh_from_db()
        self.assertEqual(untouched.updated_at, stamp)
        self.assertEqual(untouched.versions.count(), versions)

    def test_rejects_publication_unknown_fields_and_unsafe_urls(self):
        url = reverse("post-transfer-import")
        for key, value in (("status", "published"), ("owner_auth_id", "other"), ("tool_details", {}), ("featured_image_url", "javascript:alert(1)"), ("body_en", "<script>alert(1)</script>")):
            payload = self.payload("jobs")
            payload["post"][key] = value
            self.assertEqual(self.client.post(url, payload, format="json").status_code, 400)
        self.assertFalse(Post.objects.exists())

    def test_duplicate_checks_before_import(self):
        url = reverse("post-transfer-import")
        payload = self.payload("jobs")
        payload["post"].pop("job_details")
        payload["post"]["body_en"] = "Official recruitment notification with detailed eligibility and application information."
        self.assertEqual(self.client.post(url, payload, format="json").status_code, 201)
        duplicate = self.client.post(url + "?validate=1", payload, format="json")
        self.assertEqual(duplicate.status_code, 400)
        self.assertEqual(duplicate.data["matches"][0]["slug"], payload["post"]["slug"])
        payload["post"]["slug"] = "another-recruitment-slug"
        self.assertEqual(self.client.post(url + "?validate=1", payload, format="json").status_code, 400)
        self.assertEqual(self.client.post(url + "?confirm_duplicates=1", payload, format="json").status_code, 400)
        payload["post"]["body_en"] = "Different official notification for another recruitment cycle."
        response = self.client.post(url + "?validate=1", payload, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertTrue(response.data["matches"])
        self.assertEqual(self.client.post(url, payload, format="json").status_code, 400)
        self.assertEqual(self.client.post(url + "?confirm_duplicates=1", payload, format="json").status_code, 201)

    def test_non_admin_denied(self):
        self.client.force_authenticate(user=ExternalAuthUser("member", {"roles": ["user"]}))
        self.assertEqual(self.client.post(reverse("post-transfer-import"), self.payload("jobs"), format="json").status_code, 403)

    def test_bulk_export_matches_single_export(self):
        posts = [Post.objects.create(category=Category.objects.get(slug=kind), title_en=kind,
            slug=f"bulk-{kind}", owner_auth_id="admin") for kind in ("jobs", "tools")]
        url = reverse("post-transfer-bulk-export")
        single = self.client.post(url, {"ids": [posts[0].pk]}, format="json")
        self.assertEqual(single.status_code, 200)
        direct = self.client.get(reverse("post-transfer-export", args=["jobs", posts[0].slug])).data
        self.assertEqual(single.data["post"], direct["post"])
        for document in (single.data, direct):
            self.assertTrue(document["_reports"]["seo"].pop("checked_at"))
            current = document["_reports"]["current_document_audit"]
            self.assertTrue(current.pop("checked_at"))
            self.assertEqual(current["status"], "current")
            self.assertIn("no cross-post comparison", current["scope"])
            self.assertIsInstance(current["score"], int)
            self.assertIn("en", document["_reports"]["seo"]["languages"])
        self.assertEqual(single.data, direct)
        response = self.client.post(url, {"ids": [post.pk for post in posts]}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/zip")
        with ZipFile(BytesIO(response.content)) as archive:
            self.assertEqual(len(archive.namelist()), 10)
            self.assertIn("AI-INSTRUCTIONS.md", archive.namelist())
            self.assertIn("reports/combined-adsense-readiness.json", archive.namelist())
            self.assertEqual(json.loads(archive.read("reports/export-summary.json"))["total_posts"], 2)
            for post in posts:
                payload = json.loads(archive.read(f"{post.category.slug}/{post.pk}-{post.slug}.json"))
                self.assertEqual(payload["post"]["slug"], post.slug)
                self.assertEqual(payload["_reports"], json.loads(archive.read(f"reports/individual/{post.pk}-report.json")))
        self.assertEqual(self.client.post(url, {"ids": []}, format="json").status_code, 400)
        self.client.force_authenticate(user=ExternalAuthUser("member", {"roles": ["user"]}))
        self.assertEqual(self.client.post(url, {"ids": [posts[0].pk]}, format="json").status_code, 403)

    def test_bulk_export_accepts_more_than_500_posts(self):
        category = Category.objects.get(slug="guides")
        Post.objects.bulk_create([
            Post(category=category, title_en=f"Export {i}", slug=f"large-export-{i}", owner_auth_id="admin")
            for i in range(501)
        ])
        ids = list(Post.objects.filter(category=category).values_list("pk", flat=True))
        self.assertEqual(len(ids), 501)

        # Exercise real endpoint selection and ZIP creation without 501 expensive
        # serializer calls. The existing small export test covers real payloads.
        def payload(post, *, schema, reports):
            self.assertIsNotNone(schema)
            return reports.attach(post, {"schema_version": "1.0", "category": post.category.slug, "post": {"slug": post.slug}})

        with (
            patch("apps.portal.post_transfer.export_post_payload", side_effect=payload) as export,
            patch("apps.portal.post_transfer.contract", wraps=contract) as build_contract,
        ):
            response = self.client.post(reverse("post-transfer-bulk-export"), {"ids": ids}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/zip")
        self.assertEqual(export.call_count, 501)
        build_contract.assert_called_once_with("guides")
        with ZipFile(BytesIO(response.content)) as archive:
            names = [name for name in archive.namelist() if name.startswith("guides/")]
            self.assertEqual(len(names), 501)
            self.assertEqual({int(name.split("/")[1].split("-")[0]) for name in names}, set(ids))
            self.assertEqual(json.loads(archive.read("reports/export-summary.json"))["total_posts"], 501)

    def test_bulk_export_rejects_excessive_or_invalid_selection(self):
        url = reverse("post-transfer-bulk-export")
        for ids in (list(range(1, MAX_BULK_EXPORT_POSTS + 2)), [], [True], [0], ["1"], [999999999]):
            with self.subTest(count=len(ids)):
                self.assertEqual(self.client.post(url, {"ids": ids}, format="json").status_code, 400)


    def test_admin_archive_accepts_1000_posts_and_keeps_staff_limit(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        from rest_framework.exceptions import ValidationError

        from apps.portal.post_transfer import (
            MAX_STAFF_IMPORT_POSTS,
            read_import_archive,
        )

        def archive(count, array=False):
            data = BytesIO()
            with ZipFile(data, "w") as zipped:
                if array:
                    zipped.writestr("posts.json", json.dumps([{"post": {"slug": str(i)}} for i in range(count)]))
                else:
                    for i in range(count):
                        zipped.writestr(f"jobs/{i}.json", json.dumps({"post": {"slug": str(i)}}))
                zipped.writestr("reports/export-summary.json", "{}")
            return SimpleUploadedFile("posts.zip", data.getvalue(), content_type="application/zip")

        self.assertEqual(len(read_import_archive(archive(1000))), 1000)
        self.assertEqual(len(read_import_archive(archive(1000, array=True))), 1000)
        for array in (False, True):
            with self.assertRaises(ValidationError):
                read_import_archive(archive(1001, array=array))
        with self.assertRaises(ValidationError):
            read_import_archive(archive(101), max_posts=MAX_STAFF_IMPORT_POSTS)

    def test_admin_json_batch_limit_allows_more_than_100_but_rejects_1001(self):
        from rest_framework.exceptions import ValidationError
        url = reverse("post-transfer-import") + "?validate=1"
        # Stop before expensive database writes; confirm that count validation
        # passes for 1,000 documents and rejects larger batches before preparation.
        with patch("apps.portal.post_transfer.prepare", side_effect=ValidationError({"detail": "Reached document validation"})) as prepare:
            accepted = self.client.post(url, [self.payload("jobs")] * 1000, format="json")
            self.assertEqual(accepted.status_code, 400)
            self.assertEqual(str(accepted.data["detail"]), "Reached document validation")
            prepare.assert_called_once()
            prepare.reset_mock()
            rejected = self.client.post(url, [self.payload("jobs")] * 1001, format="json")
            self.assertEqual(rejected.status_code, 400)
            self.assertIn("1,000", str(rejected.data["file"]))
            prepare.assert_not_called()

    def test_imported_working_revision_visible_in_management_and_seo(self):
        from django.utils import timezone
        document = self.payload("jobs")
        document["post"].pop("job_details")
        url = reverse("post-transfer-import")
        post = Post.objects.create(category=Category.objects.get(slug="jobs"),
                                   slug=document["post"]["slug"], title_en="Published original",
                                   status=Post.Status.PUBLISHED, published_at=timezone.now(),
                                   owner_auth_id="admin")
        document["post"]["meta_title_en"] = "Updated recruitment information"
        response = self.client.post(url + f"?mode=update&target_id={post.pk}", document, format="json")
        self.assertIn(response.status_code, (200, 201), response.data)
        listing = self.client.get(reverse("admin-post-listing"))
        row = next(item for item in listing.data if item["id"] == post.pk)
        self.assertTrue(row["has_unpublished_changes"])
        seo = self.client.get(reverse("post-seo-audit", args=["post", post.pk]))
        self.assertEqual(seo.data["score"], row["seo_score"])
        self.assertEqual(seo.data["effective_title"], "Updated recruitment information")
        post.refresh_from_db()
        self.assertEqual(post.title_en, "Published original")
