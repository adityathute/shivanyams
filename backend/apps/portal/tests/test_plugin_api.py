from datetime import datetime, date, time, timezone as dt_timezone
from django.core.cache import cache
from django.utils import timezone
from apps.portal.models import Category, Post, JobDetails, PostDate, PostLink
from apps.portal.plugin_api.deadlines import with_application_status
from django.test import TestCase
from rest_framework.test import APIClient


class PluginApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.base = "/api/v1/portal/plugin/v1/"

    def test_health(self):
        response = self.client.get(self.base + "health/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["version"], "1.0.0")

    def test_read_only(self):
        self.assertEqual(self.client.post(self.base + "health/", {}).status_code, 405)

    def test_invalid_language(self):
        self.assertEqual(self.client.get(self.base + "latest/?lang=xx").status_code, 400)

    def test_invalid_page_size(self):
        self.assertEqual(self.client.get(self.base + "latest/?page_size=21").status_code, 400)

    def test_missing_post(self):
        self.assertEqual(self.client.get(self.base + "posts/jobs/nonexistent/").status_code, 404)

    def make_post(self, slug="plugin-test", category="guides", **kwargs):
        cat, _ = Category.objects.get_or_create(slug=category, defaults={"name_en": category})
        defaults = dict(category=cat, slug=slug, title_en="Plugin test guide",
                        title_mr="मराठी माहिती", owner_auth_id="private-owner",
                        status=Post.Status.PUBLISHED, is_active=True, published_at=timezone.now())
        defaults.update(kwargs)
        return Post.objects.create(**defaults)

    def test_public_detail_allowlist_and_fallback(self):
        p = self.make_post()
        for lang, title in (("en", p.title_en), ("mr", p.title_mr), ("hi", p.title_en)):
            r = self.client.get(self.base + f"posts/guides/{p.slug}/?lang={lang}")
            self.assertEqual(r.status_code, 200)
            self.assertEqual(r.json()["title"], title)
            self.assertNotIn("owner_auth_id", r.json())
            self.assertNotIn("review_note", r.json())

    def test_draft_and_inactive_excluded(self):
        for slug, fields in (("draft-test", {"status": Post.Status.DRAFT}),
                             ("inactive-test", {"is_active": False}),
                             ("unpublished-test", {"published_at": None})):
            self.make_post(slug=slug, **fields)
            self.assertEqual(self.client.get(self.base + f"posts/guides/{slug}/").status_code, 404)
        self.assertEqual(self.client.get(self.base + "latest/?category=guides").json()["count"], 0)

    def test_cache_unpublish_bulk_update(self):
        p = self.make_post()
        url = self.base + f"posts/guides/{p.slug}/"
        self.assertEqual(self.client.get(url)["X-Plugin-Cache"], "MISS")
        self.assertEqual(self.client.get(url)["X-Plugin-Cache"], "HIT")
        Post.objects.filter(pk=p.pk).update(status=Post.Status.DRAFT)
        self.assertEqual(self.client.get(url).status_code, 404)

    def test_category_cache_invalidation(self):
        p = self.make_post()
        url = self.base + "categories/?lang=en"
        self.assertEqual(self.client.get(url)["X-Plugin-Cache"], "MISS")
        self.assertEqual(self.client.get(url)["X-Plugin-Cache"], "HIT")
        Category.objects.filter(pk=p.category_id).update(is_active=False)
        r = self.client.get(url)
        self.assertEqual(r["X-Plugin-Cache"], "MISS")
        self.assertNotIn("guides", [x["slug"] for x in r.json()["results"]])

    def test_pagination(self):
        for i in range(3):
            self.make_post(slug=f"guide-{i}")
        r = self.client.get(self.base + "latest/?category=guides&page_size=2&page=2")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["count"], 3)
        self.assertEqual(len(r.json()["results"]), 1)

    def test_deadline_time_and_revised_date(self):
        p = self.make_post(category="jobs")
        JobDetails.objects.create(post=p, applications_open=True)
        PostDate.objects.create(post=p, date_type="application_end", date=date(2027, 1, 10), label_en="Old")
        PostDate.objects.create(post=p, date_type="application_end", date_format="revised_with_time",
                                old_date=date(2027, 1, 10), new_date=date(2027, 1, 5),
                                new_time=time(18, 15), label_en="Revised")
        for hour, minute, expected in ((12, 44, "open"), (12, 46, "closed")):
            now = datetime(2027, 1, 5, hour, minute, tzinfo=dt_timezone.utc)
            qs = with_application_status(Post.objects.filter(pk=p.pk), now=now)
            row = qs.get()
            self.assertEqual(row.deadline, date(2027, 1, 5))
            self.assertEqual(row.application_status, expected)
            self.assertTrue(qs.filter(application_status=expected).exists())

    def test_unknown_and_upcoming(self):
        p = self.make_post(category="jobs")
        JobDetails.objects.create(post=p, applications_open=True)
        now = datetime(2027, 1, 5, tzinfo=dt_timezone.utc)
        qs = Post.objects.filter(pk=p.pk)
        self.assertEqual(with_application_status(qs, now).get().application_status, "unknown")
        PostDate.objects.create(post=p, date_type="application_start", date=date(2027, 1, 6), label_en="Start")
        self.assertEqual(with_application_status(qs, now).get().application_status, "upcoming")

    def test_job_cache_bypass(self):
        p = self.make_post(category="jobs")
        JobDetails.objects.create(post=p, applications_open=True)
        r = self.client.get(self.base + f"posts/jobs/{p.slug}/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r["X-Plugin-Cache"], "BYPASS")

    def test_child_link_bulk_update_invalidates(self):
        p = self.make_post()
        link = PostLink.objects.create(post=p, name_en="Official", url="https://example.org/old")
        url = self.base + f"posts/guides/{p.slug}/"
        self.assertEqual(self.client.get(url)["X-Plugin-Cache"], "MISS")
        self.assertEqual(self.client.get(url)["X-Plugin-Cache"], "HIT")
        PostLink.objects.filter(pk=link.pk).update(url="https://example.org/new")
        r = self.client.get(url)
        self.assertEqual(r["X-Plugin-Cache"], "MISS")
        self.assertEqual(r.json()["links"][0]["url"], "https://example.org/new")

    def test_search_live_and_language(self):
        self.make_post()
        r = self.client.get(self.base + "search/", {"q": "मराठी", "lang": "mr", "category": "guides"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["count"], 1)
        self.assertEqual(r["X-Plugin-Cache"], "BYPASS")

    def test_all_category_filters(self):
        kinds = ("jobs", "schemes", "exams", "admit-cards", "results", "guides", "tools", "videos")
        for kind in kinds:
            self.make_post(slug="test-" + kind, category=kind)
        for kind in kinds:
            r = self.client.get(self.base + "latest/", {"category": kind})
            self.assertEqual(r.status_code, 200)
            # Videos without a public video URL must remain hidden.
            self.assertEqual(r.json()["count"], 0 if kind == "videos" else 1)

    def test_rate_limit_and_retry_after(self):
        for _ in range(60):
            self.assertEqual(self.client.get(self.base + "health/").status_code, 200)
        response = self.client.get(self.base + "health/")
        self.assertEqual(response.status_code, 429)
        self.assertGreater(int(response["Retry-After"]), 0)
        self.assertEqual(self.client.get(self.base + "health/", REMOTE_ADDR="192.0.2.10").status_code, 200)

    def test_invalid_query_parameters(self):
        for endpoint, params in (
            ("search/", {"q": "x"}),
            ("search/", {"q": "x" * 101}),
            ("search/", {"q": "ab\x00cd"}),
            ("latest/", {"page": "abc"}),
            ("latest/", {"page": 0}),
            ("latest/", {"page": 10001}),
            ("latest/", {"page_size": 0}),
            ("latest/", {"category": "private"}),
            ("latest/", {"application_status": "invalid"}),
            ("latest/", {"location": "x" * 101}),
            ("latest/", {"qualification": "x" * 101}),
        ):
            with self.subTest(endpoint=endpoint, params=params):
                self.assertEqual(self.client.get(self.base + endpoint, params).status_code, 400)

    def test_private_fields_not_in_public_responses(self):
        p = self.make_post(review_note="private-review-marker")
        for endpoint in ("latest/?category=guides", "search/?q=Plugin",
                         f"posts/guides/{p.slug}/"):
            response = self.client.get(self.base + endpoint)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response["Cache-Control"], "no-store")
            for marker in ("private-owner", "private-review-marker", '"owner_auth_id"', '"review_note"'):
                self.assertNotContains(response, marker)

    def test_write_methods_rejected(self):
        p = self.make_post()
        url = self.base + f"posts/guides/{p.slug}/"
        for method in ("post", "put", "patch", "delete"):
            with self.subTest(method=method):
                self.assertEqual(getattr(self.client, method)(url, {}, format="json").status_code, 405)
        p.refresh_from_db()
        self.assertEqual(p.status, Post.Status.PUBLISHED)
        self.assertEqual(p.title_en, "Plugin test guide")

    def test_browser_search_omits_workflow_graphs(self):
        self.make_post(slug="search-workflow", title_en="Kotwal search result")
        response = self.client.get(
            "/api/v1/portal/search/results/",
            {"q": "kotwal", "page_size": 1},
        )
        self.assertEqual(response.status_code, 200)
        result = response.json()["results"][0]
        self.assertEqual(result["title_en"], "Kotwal search result")
        self.assertIn("important_links", result)
        self.assertIn("important_dates", result)
        self.assertNotIn("related_posts", result)
        self.assertNotIn("workflow_connections", result)
        self.assertNotIn("body_en", result)
        self.assertNotIn("scheme_details", result)
        self.assertIn("important_dates", result)
        self.assertIn("important_links", result)

    def test_browser_search_pagination_and_visibility(self):
        self.make_post(slug="public-one", title_en="Kotwal Buldhana")
        self.make_post(slug="public-two", title_en="Buldhana Kotwal", category="jobs")
        self.make_post(slug="private-one", title_en="Kotwal Buldhana", status=Post.Status.DRAFT)
        url = "/api/v1/portal/search/results/"
        r = self.client.get(url, {"q": "kotwal buldhana", "page_size": 1})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["count"], 2)
        self.assertEqual(len(r.json()["results"]), 1)
        self.assertEqual(r.json()["category_counts"], {"guides": 1, "jobs": 1})
        r = self.client.get(url, {"q": "kotwal buldhana", "category": "jobs"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["count"], 1)
        self.assertEqual(r.json()["results"][0]["slug"], "public-two")
        self.assertEqual(self.client.get(url, {"q": "kotwal", "page_size": 51}).status_code, 400)
