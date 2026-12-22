# File Location: shivanyams/backend/apps/portal/tests/test_category_workflows.py
# Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
# Repository Commit: 96f7817db543bb024683f4a308f689218ef75689
# Both repositories are read-only references.
# Cleanup Status: Cleanup Pending
# Result ancestor regression: inherited and reciprocal exam links, deduplication, translations and public visibility. UI/CSS: 0; runtime execution pending.
# Cleanup Info: Category workflow tests retained; added linked tools visibility, validation and version snapshot regression coverage. Added structured instruction translation persistence, public visibility and invalid payload tests. UI/CSS: 0. Compact version responses and disabled post newsletter regression coverage added. Registry key/type tests added for eight extra tools. Runtime execution pending. Document Generator registration; runtime verification pending. Board-exam metadata, unknown/tentative date and reciprocal relationship regression tests; runtime pending. Job linked exam summary and date separation; runtime verification pending. Independent exam nested data, translations, partial update preservation and invalid fees regression coverage; not executed. Regression coverage for recursive version publication, review publish/archive, draft protection and reparenting; runtime pending. Linked exam summary regression covers exam type, custom Other dates, range and exclusion of recruitment application dates; not executed. Regression reproduces notification/application-only exam schedule and compares parent summary to public exam dates; mixed schedule, localization, revised dates and archive coverage retained. UI/CSS: 0. Not executed. Admit Card and Result multilingual fixture coverage plus published-only nested workflow summary, fallback dates/links and archive regression. UI/CSS: 0. Runtime pending. Extended linked exam regression for active links, saved group/action translations, fallback website and URL deduplication against detail fields. Existing publication and child regressions retained. UI/CSS: 0. Not executed. Added scheme public round-trip, invalid benefit row and partial update preservation regression. UI/CSS: 0. Not run. D: Add exact workflow graph and relation-type policy regression. UI/SDK/custom/CSS: 0. Local runtime verification pending. Ruff I001 workflow import formatting corrected; UI/SDK/custom/CSS: 0; runtime verification pending. E: shared publication query predicates or duplicate-query removal; UI/SDK/custom/CSS: 0; local runtime verification pending. F: eager-load read-only detail relations and nested metadata; query-count regression pending. UI/SDK/custom/CSS: 0. G: remove redundant read relation prefetch or batch FAQ helpful counts; UI/SDK/custom/CSS: 0; local verification pending. H: direct public ancestor lookup and reciprocal query-count regression; UI/SDK/custom/CSS: 0; local verification pending. I: batch public descendant dates, active links and category details; UI/SDK/custom/CSS: 0; runtime verification pending. J: public thread depth batching and reaction/report annotations; UI/SDK/custom/CSS: 0; local verification pending. K: batch admin comment report rows and reporter snapshots; UI/SDK/custom/CSS: 0; local verification pending. L: reuse thread batching for selected moderation rows and deduplicate overlapping traversal; UI/SDK/custom/CSS: 0; local verification pending. M: isolated endpoint profiling fixture; UI/SDK/custom/CSS: 0; runtime measurement pending. N: isolate distinct viewer aggregation and add PostgreSQL plan comparison; UI/SDK/custom/CSS: 0; runtime verification pending. O: single-query bidirectional adjacency and serializer-context cache; UI/SDK/custom/CSS: 0; runtime verification pending. P: batch outgoing list relationships and reuse public exam summaries in serializer context; UI/SDK/custom/CSS: 0; runtime verification pending. Q: batch root adjacency across list serialization with visibility parity; UI/SDK/custom/CSS: 0; runtime verification pending. R: batch public admit descendant adjacency before exam summary expansion; UI/SDK/custom/CSS: 0; runtime verification pending. S: narrow related-post query projection; UI/SDK/custom/CSS: 0; runtime verification pending. T: add remaining category read performance coverage; runtime verification pending. U: all-category authorization and visibility regression matrix; runtime verification pending.

from datetime import timedelta
from statistics import median
from time import perf_counter

from django.core import mail
from django.db import connection
from django.db.models import Count, Q
from django.test import override_settings
from django.test.utils import CaptureQueriesContext
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIRequestFactory, APITestCase

from apps.portal.authentication import ExternalAuthUser
from apps.portal.models import (
    Category,
    Comment,
    CommentReaction,
    CommentReport,
    NewsletterSubscription,
    Post,
    PostLink,
    PostQuestion,
    PostQuestionHelpfulVote,
    PostRelation,
    PostVersion,
    PostView,
    PostVisitor,
    VideoDetails,
)
from apps.portal.public_content import public_post_filter
from apps.portal.serializers import (
    CommentSerializer,
    PostDateSerializer,
    PostSerializer,
    RelatedPostSerializer,
)
from apps.portal.views import AdminComments, AdminContent, public_posts_for_kind
from apps.portal.workflow import (
    WORKFLOW_CATEGORY_PAIRS,
    WORKFLOW_CATEGORY_RANKS,
    WORKFLOW_RELATION_TYPES,
    published_workflow_parent_ids,
)

CATEGORY_CASES = (
    ("schemes", "scheme_details", {
        "scheme_type": "state", "benefits": "Fixture benefit",
        "application_url": "https://example.com/apply",
    }, "benefits", "Updated benefit"),
    ("exams", "examination_details", {
        "exam_type": "board", "exam_name": "Fixture examination",
        "academic_year": "2026-27", "exam_languages": "Marathi, English",
        "eligibility": "Fixture eligibility", "eligibility_mr": "पात्रता",
        "application_fees": "Fixture fee", "exam_status": "normal",
        "exam_duration_minutes": 120,
        "official_website": "https://example.com/exam",
    }, "exam_duration_minutes", 90),
    ("admit-cards", "admit_card_details", {
        "exam_name": "Fixture examination", "exam_name_mr": "परीक्षा",
        "exam_name_hi": "परीक्षा", "release_date": "2026-12-01",
        "academic_year": "2026-27", "exam_stage": "preliminary",
        "issuing_authority_mr": "परीक्षा कक्ष", "required_credentials_hi": "पंजीकरण संख्या",
        "download_instructions_mr": "प्रवेशपत्र डाउनलोड करा", "important_instructions_hi": "पहचान पत्र लाएं",
        "download_url": "https://example.com/admit",
    }, "download_url", "https://example.com/updated-admit"),
    ("results", "result_details", {
        "result_type": "final", "examination_name": "Fixture examination",
        "examination_name_mr": "परीक्षा", "examination_name_hi": "परीक्षा",
        "academic_year": "2026-27", "exam_stage": "main", "examination_date": "2026-12-01",
        "issuing_authority": "Fixture authority", "issuing_authority_hi": "परीक्षा कक्ष",
        "required_credentials_mr": "नोंदणी क्रमांक", "download_instructions_hi": "परिणाम देखें",
        "instructions_mr": "गुणपत्रक जतन करा",
        "result_url": "https://example.com/result",
    }, "result_url", "https://example.com/updated-result"),
    ("guides", "article_guide_details", {
        "article_type": "how_to", "reading_time_minutes": 5,
        "source_url": "https://example.com/guide",
    }, "reading_time_minutes", 8),
    ("tools", "tool_details", {
        "tool_key": "age", "tool_type": "calculator",
        "instructions_en": "Fixture instructions",
        "instructions_mr": "सूचना", "instructions_hi": "निर्देश",
        "configuration": {"display_mode": "both", "fixture": True}, "is_interactive": True,
    }, "instructions_en", "Updated instructions"),
)


class RemainingCategoryWorkflowTests(APITestCase):
    def test_shared_workflow_policy_preserves_existing_relationships(self):
        self.assertEqual(WORKFLOW_CATEGORY_PAIRS, {
            ("jobs", "exams"), ("exams", "admit-cards"),
            ("admit-cards", "results"), ("exams", "results"),
        })
        self.assertEqual(WORKFLOW_RELATION_TYPES, (
            "job", "examination", "admit_card", "result", "related",
        ))
        for parent, child in WORKFLOW_CATEGORY_PAIRS:
            self.assertLess(WORKFLOW_CATEGORY_RANKS[parent], WORKFLOW_CATEGORY_RANKS[child])

    @classmethod
    def setUpTestData(cls):
        for kind, *_ in CATEGORY_CASES:
            Category.objects.create(name_en=kind.title(), slug=kind)

    def setUp(self):
        self.admin = ExternalAuthUser("test-admin", {"roles": ["admin"]})
        self.client.force_authenticate(user=self.admin)

    def create_post(self, kind, detail_key, details, slug=None):
        payload = {
            "slug": slug or f"{kind}-workflow-fixture",
            "title_en": "Workflow fixture",
            "title_mr": "चाचणी शीर्षक",
            "title_hi": "परीक्षण शीर्षक",
            "status": Post.Status.PUBLISHED,
            detail_key: details,
        }
        response = self.client.post(
            reverse("admin-content-list", kwargs={"kind": kind}),
            payload, format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        post = Post.objects.get(slug=payload["slug"])
        self.assertEqual(post.category.slug, kind)
        self.assertEqual(post.owner_auth_id, "test-admin")
        self.assertEqual(post.status, Post.Status.DRAFT)
        self.assertIsNone(post.published_at)
        self.assertEqual(post.title_mr, payload["title_mr"])
        self.assertEqual(post.title_hi, payload["title_hi"])
        return post

    def detail_url(self, kind, post, public=False):
        return reverse(
            "content-detail" if public else "admin-content-detail",
            kwargs={"kind": kind, "slug": post.slug},
        )

    def review(self, post, status):
        response = self.client.post(
            reverse("admin-post-review", kwargs={"post_id": post.pk}),
            {"status": status}, format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)

    def assert_details(self, response, detail_key, expected):
        self.assertEqual(response.status_code, 200, response.data)
        for field, value in expected.items():
            self.assertEqual(response.data[detail_key][field], value, field)

    def test_admin_users_count_matches_distinct_authenticated_view_events(self):
        exam = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "viewer-count-exam")
        empty = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "viewer-count-empty")
        visitor = PostVisitor.objects.create(post=exam, visitor_id="fixture-visitor")
        for user_id in ("", "first", "first", "second"):
            PostView.objects.create(post=exam, visitor=visitor, auth_user_id=user_id)
        self.assertEqual(self.client.get(self.detail_url("exams", exam)).data["users_count"], 2)
        self.assertEqual(self.client.get(self.detail_url("exams", empty)).data["users_count"], 0)

    def test_workflow_neighbour_query_cache_preserves_direction_and_visibility(self):
        exam = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "cache-exam")
        admit = self.create_post("admit-cards", "admit_card_details", {}, "cache-admit")
        draft = self.create_post("results", "result_details", {"result_type": "final"}, "cache-draft")
        self.review(exam, Post.Status.PUBLISHED)
        self.review(admit, Post.Status.PUBLISHED)
        exam.refresh_from_db()
        admit.refresh_from_db()
        PostRelation.objects.create(source_post=exam, target_post=admit, relation_type="admit_card", sort_order=5)
        PostRelation.objects.create(source_post=admit, target_post=exam, relation_type="examination", sort_order=1)
        PostRelation.objects.create(source_post=exam, target_post=draft, relation_type="result", sort_order=2)
        exam = Post.objects.select_related("category").get(pk=exam.pk)
        cache = {}
        with self.assertNumQueries(1):
            public = PostSerializer._workflow_neighbours(exam, cache=cache)
        self.assertEqual([(post.pk, direction, order) for post, direction, order in public],
                         [(admit.pk, "child", 5)])
        public.clear()
        with self.assertNumQueries(0):
            repeated = PostSerializer._workflow_neighbours(exam, cache=cache)
        self.assertEqual([post.pk for post, _, _ in repeated], [admit.pk])
        with self.assertNumQueries(1):
            admin = PostSerializer._workflow_neighbours(exam, public=False, cache=cache)
        self.assertEqual([(post.pk, direction, order) for post, direction, order in admin],
                         [(draft.pk, "child", 2), (admit.pk, "child", 5)])

    def test_shared_exam_summary_and_outgoing_batch_preserve_listing_rows(self):
        exam = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "batch-exam")
        self.review(exam, Post.Status.PUBLISHED)
        admits = []
        for index in range(3):
            admit = self.create_post("admit-cards", "admit_card_details", {}, f"batch-admit-{index}")
            self.review(admit, Post.Status.PUBLISHED)
            PostRelation.objects.create(source_post=admit, target_post=exam, relation_type="examination")
            admits.append(admit.pk)
        posts = list(Post.objects.filter(pk__in=admits).select_related("category").order_by("pk"))
        for admin in (False, True):
            context = {"include_unpublished_relations": admin}
            expected = [PostSerializer(post, context=dict(context)).get_related_posts(post) for post in posts]
            serializer = PostSerializer(context=dict(context))
            with self.assertNumQueries(1):
                serializer.load_outgoing_relations(posts)
            with CaptureQueriesContext(connection) as first:
                first_rows = serializer.get_related_posts(posts[0])
            with CaptureQueriesContext(connection) as repeated:
                remaining = [serializer.get_related_posts(post) for post in posts[1:]]
            self.assertEqual([first_rows, *remaining], expected)
            self.assertLess(len(repeated), len(first) * 2)
            self.assertEqual(len(serializer.context["workflow_exam_summary_cache"]), 1)

    def test_listing_workflow_metadata_batches_distinct_exams_with_payload_parity(self):
        category, _ = Category.objects.get_or_create(slug="jobs", defaults={"name_en": "Jobs"})
        job_ids = []
        for index in range(4):
            job = Post.objects.create(
                category=category, title_en=f"Job {index}", slug=f"metadata-job-{index}",
                status=Post.Status.PUBLISHED, published_at=timezone.now(),
            )
            job_ids.append(job.pk)
            exam = self.create_post("exams", "examination_details", {
                "exam_type": "recruitment", "official_website": "https://example.com/exam",
            }, f"metadata-exam-{index}")
            admit = self.create_post("admit-cards", "admit_card_details", {
                "release_date": "2027-01-10", "download_url": "https://example.com/admit",
            }, f"metadata-admit-{index}")
            result = self.create_post("results", "result_details", {
                "result_type": "final", "result_date": "2027-02-10",
                "result_url": "https://example.com/result",
            }, f"metadata-result-{index}")
            for post in (exam, admit, result):
                self.review(post, Post.Status.PUBLISHED)
            PostRelation.objects.create(source_post=exam, target_post=job, relation_type="job")
            PostRelation.objects.create(source_post=admit, target_post=exam, relation_type="examination")
            PostRelation.objects.create(source_post=result, target_post=admit, relation_type="admit_card")
            PostLink.objects.create(post=exam, name_en="Official", name_mr="अधिकृत",
                                    url="https://example.com/notice", sort_order=1)
            PostLink.objects.create(post=exam, name_en="Hidden", url="https://example.com/hidden",
                                    is_active=False)

        posts = list(Post.objects.filter(pk__in=job_ids).select_related("category").order_by("pk"))
        with CaptureQueriesContext(connection) as individual:
            expected = [PostSerializer(context={}).get_related_posts(post) for post in posts]
        serializer = PostSerializer(context={})
        with CaptureQueriesContext(connection) as batched:
            serializer.load_outgoing_relations(posts)
            serializer.load_listing_neighbours(posts)
            serializer.load_listing_workflow_metadata(posts)
            actual = [serializer.get_related_posts(post) for post in posts]
        self.assertEqual(actual, expected)
        self.assertLess(len(batched), len(individual))
        for rows in actual:
            summary = next(row["post"]["examination_summary"] for row in rows
                           if row["post"]["category"]["slug"] == "exams")
            self.assertEqual(len(summary["updates"]), 2)
            self.assertEqual(summary["important_links"][0]["name_mr"], "अधिकृत")
            self.assertNotIn("https://example.com/hidden", [row["url"] for row in summary["important_links"]])

    def test_listing_neighbour_batch_matches_individual_visibility_and_order(self):
        exam = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "adjacency-exam")
        self.review(exam, Post.Status.PUBLISHED)
        admits = []
        for index in range(5):
            admit = self.create_post("admit-cards", "admit_card_details", {}, f"adjacency-admit-{index}")
            if index != 4:
                self.review(admit, Post.Status.PUBLISHED)
            PostRelation.objects.create(source_post=admit, target_post=exam, relation_type="examination", sort_order=5)
            PostRelation.objects.create(source_post=exam, target_post=admit, relation_type="admit_card", sort_order=index)
            admits.append(admit.pk)
        posts = list(Post.objects.filter(pk__in=[exam.pk, *admits]).select_related("category").order_by("pk"))
        for public in (True, False):
            expected = [PostSerializer._workflow_neighbours(post, public=public) for post in posts]
            cache = {}
            with self.assertNumQueries(1):
                PostSerializer._load_workflow_neighbours(posts, public, cache)
            with self.assertNumQueries(0):
                actual = [PostSerializer._workflow_neighbours(post, public=public, cache=cache) for post in posts]
            self.assertEqual(actual, expected)
            exam_rows = actual[0]
            self.assertEqual([target.pk for target, _, _ in exam_rows], admits[:4] if public else admits)
            self.assertEqual([order for _, _, order in exam_rows], list(range(4 if public else 5)))

    def test_exam_summary_batches_public_admit_descendants_in_admin_context(self):
        exam = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "descendant-exam")
        self.review(exam, Post.Status.PUBLISHED)
        admits = []
        results = []
        for index in range(3):
            admit = self.create_post("admit-cards", "admit_card_details", {}, f"descendant-admit-{index}")
            self.review(admit, Post.Status.PUBLISHED)
            PostRelation.objects.create(source_post=admit, target_post=exam, relation_type="examination")
            result = self.create_post("results", "result_details", {"result_type": "final"}, f"descendant-result-{index}")
            if index != 2:
                self.review(result, Post.Status.PUBLISHED)
            PostRelation.objects.create(source_post=result, target_post=admit, relation_type="admit_card")
            admits.append(admit.pk)
            results.append(result.pk)
        exam = Post.objects.select_related("category", "examination_details").get(pk=exam.pk)
        serializer = RelatedPostSerializer(context={"include_unpublished_relations": True})
        cache = serializer.context.setdefault("workflow_neighbour_cache", {})
        children = list(Post.objects.filter(pk__in=admits).select_related("category"))
        PostSerializer._load_workflow_neighbours(children, False, cache)
        PostSerializer._workflow_neighbours(exam, cache=cache)
        # One child adjacency query, two exam metadata queries, and four
        # descendant metadata queries (dates, links and two detail types).
        with self.assertNumQueries(7):
            summary = serializer.get_examination_summary(exam)
        self.assertEqual([row["id"] for row in summary["updates"]], admits + results[:2])
        with self.assertNumQueries(0):
            self.assertEqual(serializer.get_examination_summary(exam), summary)
            for child in children:
                PostSerializer._workflow_neighbours(child, cache=cache)
        self.assertIn(results[2], [target.pk for target, _, _ in cache[admits[2], False]])
        self.assertNotIn(results[2], [target.pk for target, _, _ in cache[admits[2], True]])

    def test_relationship_projection_preserves_related_payload_without_body_queries(self):
        job_category = Category.objects.create(slug="jobs", name_en="Jobs")
        job = Post.objects.create(
            category=job_category, title_en="Projection job", slug="projection-job",
            status=Post.Status.PUBLISHED, published_at=timezone.now(),
        )
        exam = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "projection-exam")
        self.review(exam, Post.Status.PUBLISHED)
        Post.objects.filter(pk=job.pk).update(body_en="Long body " * 1000, title_mr="नोकरी", summary_hi="सारांश")
        PostRelation.objects.create(source_post=exam, target_post=job, relation_type="job")
        full = Post.objects.select_related("category", "video_details", "tool_details").get(pk=job.pk)
        expected = RelatedPostSerializer(full).data
        with self.assertNumQueries(1):
            target = PostSerializer._workflow_neighbours(exam)[0][0]
        self.assertIn("body_en", target.get_deferred_fields())
        with self.assertNumQueries(0):
            self.assertEqual(RelatedPostSerializer(target).data, expected)
        for admin in (False, True):
            serializer = PostSerializer(context={"include_unpublished_relations": admin})
            with self.assertNumQueries(1):
                serializer.load_outgoing_relations([exam])
            relation = serializer.context["workflow_outgoing_cache"][exam.pk][0]
            self.assertIn("body_en", relation.target_post.get_deferred_fields())
            with self.assertNumQueries(0):
                self.assertEqual(RelatedPostSerializer(relation.target_post).data, expected)

    def test_remaining_category_performance_profile(self):
        """Profile non-recruitment categories without changing the original fixture."""
        fixtures = []
        for kind, key, details, *_ in CATEGORY_CASES:
            if kind in ("schemes", "guides", "tools"):
                post = self.create_post(kind, key, details, f"profile-extra-{kind}")
                self.review(post, Post.Status.PUBLISHED)
                fixtures.append((kind, post, key))
        category = Category.objects.create(slug="videos", name_en="Videos")
        video = Post.objects.create(
            category=category, slug="profile-extra-video", title_en="Fixture video",
            title_mr="व्हिडिओ", title_hi="वीडियो",
            status=Post.Status.PUBLISHED, published_at=timezone.now(),
        )
        VideoDetails.objects.create(
            post=video, video_url="https://www.youtube.com/watch?v=abcdefghijk",
            embed_url="https://www.youtube.com/embed/abcdefghijk",
            thumbnail_url="https://example.com/video.jpg", available_languages=["en", "mr", "hi"],
        )
        fixtures.append(("videos", video, "video_details"))
        for admin in (False, True):
            self.client.force_authenticate(user=self.admin if admin else None)
            mode = "admin" if admin else "public"
            for kind, post, detail_key in fixtures:
                for action, url in (
                    ("list", reverse("admin-content-list" if admin else "content-list", kwargs={"kind": kind})),
                    ("detail", self.detail_url(kind, post, public=not admin)),
                ):
                    warm = self.client.get(url)
                    self.assertEqual(warm.status_code, 200, warm.data)
                    if action == "list":
                        rows = warm.data["results"] if isinstance(warm.data, dict) else warm.data
                        row = next(item for item in rows if item["id"] == post.pk)
                    else:
                        row = warm.data
                    self.assertEqual(row["id"], post.pk)
                    self.assertIsNotNone(row[detail_key])
                    samples = []
                    for _ in range(3):
                        start = perf_counter()
                        with CaptureQueriesContext(connection) as queries:
                            response = self.client.get(url)
                            size = len(response.content)
                        elapsed = (perf_counter() - start) * 1000
                        self.assertEqual(response.status_code, 200, response.data)
                        self.assertEqual(response.data, warm.data)
                        sql_times = [float(query["time"]) * 1000 for query in queries.captured_queries]
                        samples.append((len(sql_times), elapsed, sum(sql_times), max(sql_times, default=0), size))
                    counts, times, totals, slowest, sizes = zip(*samples, strict=True)
                    print(
                        f"PROFILE {mode}-{kind}-{action}: queries={min(counts)}..{max(counts)} "
                        f"median_ms={median(times):.2f} sql_ms={median(totals):.2f} "
                        f"slowest_sql_ms={max(slowest):.2f} bytes={int(median(sizes))}"
                    )

    def test_content_admin_permissions_and_public_visibility_matrix(self):
        """Protect optimized reads and writes across every content category."""
        job_category = Category.objects.create(slug="jobs", name_en="Jobs")
        video_category = Category.objects.create(slug="videos", name_en="Videos")
        fixtures = []
        for category in [job_category, video_category, *Category.objects.filter(
            slug__in=[kind for kind, *_ in CATEGORY_CASES],
        )]:
            posts = {}
            for label, state, active, dated in (
                ("published", Post.Status.PUBLISHED, True, True),
                ("draft", Post.Status.DRAFT, True, False),
                ("archived", Post.Status.ARCHIVED, True, True),
                ("inactive", Post.Status.PUBLISHED, False, True),
                ("undated", Post.Status.PUBLISHED, True, False),
            ):
                post = Post.objects.create(
                    category=category, slug=f"security-{category.slug}-{label}",
                    title_en=f"Security fixture {label}", status=state,
                    is_active=active, published_at=timezone.now() if dated else None,
                )
                if category.slug == "videos":
                    VideoDetails.objects.create(post=post, video_url="https://example.com/video.mp4")
                posts[label] = post
            fixtures.append((category.slug, posts))
        for identity in (None, ExternalAuthUser("viewer", {"roles": ["user"]}),
                         ExternalAuthUser("malformed", {"roles": {"admin": True}})):
            self.client.force_authenticate(user=identity)
            denied = 401 if identity is None else 403
            for kind, posts in fixtures:
                with self.subTest(kind=kind, identity=identity):
                    admin_list = reverse("admin-content-list", kwargs={"kind": kind})
                    admin_detail = self.detail_url(kind, posts["draft"])
                    self.assertEqual(self.client.get(admin_list).status_code, denied)
                    self.assertEqual(self.client.get(admin_detail).status_code, denied)
                    self.assertEqual(self.client.post(admin_list, {}, format="json").status_code, denied)
                    self.assertEqual(self.client.patch(admin_detail, {"title_en": "Unauthorized"}, format="json").status_code, denied)
                    self.assertEqual(self.client.delete(admin_detail).status_code, denied)
                    public = self.client.get(reverse("content-list", kwargs={"kind": kind}))
                    self.assertEqual(public.status_code, 200, public.data)
                    rows = public.data["results"] if isinstance(public.data, dict) else public.data
                    self.assertEqual([row["id"] for row in rows], [posts["published"].pk])
                    self.assertIn("no-store", public["Cache-Control"])
                    for label, post in posts.items():
                        response = self.client.get(self.detail_url(kind, post, public=True))
                        self.assertEqual(response.status_code, 200 if label == "published" else 404)
                    posts["draft"].refresh_from_db()
                    self.assertEqual(posts["draft"].title_en, "Security fixture draft")
        self.client.force_authenticate(user=self.admin)
        for kind, posts in fixtures:
            response = self.client.get(self.detail_url(kind, posts["draft"]))
            self.assertEqual(response.status_code, 200, response.data)

    def test_endpoint_performance_profile(self):
        """Repeatable in-process read benchmarks on isolated synthetic data."""
        job_category = Category.objects.create(slug="jobs", name_en="Jobs")
        job = Post.objects.create(
            category=job_category, title_en="Profile job", slug="profile-job",
            status=Post.Status.PUBLISHED, published_at=timezone.now(), comments_enabled=True,
        )
        exam = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "profile-exam")
        admit = self.create_post("admit-cards", "admit_card_details", {}, "profile-admit")
        result = self.create_post("results", "result_details", {"result_type": "final"}, "profile-result")
        for child, parent, kind in (
            (exam, job, "job"), (admit, exam, "examination"), (result, admit, "admit_card"),
        ):
            PostRelation.objects.create(source_post=child, target_post=parent, relation_type=kind)
            self.review(child, Post.Status.PUBLISHED)

        def profile(label, url, params=None):
            warm = self.client.get(url, params or {})
            self.assertEqual(warm.status_code, 200, warm.data)
            samples = []
            for _ in range(3):
                start = perf_counter()
                with CaptureQueriesContext(connection) as queries:
                    response = self.client.get(url, params or {})
                    size = len(response.content)
                elapsed = (perf_counter() - start) * 1000
                self.assertEqual(response.status_code, 200, response.data)
                sql_times = [float(row["time"]) * 1000 for row in queries.captured_queries]
                samples.append((len(sql_times), elapsed, sum(sql_times), max(sql_times, default=0), size))
            counts, times, sql_totals, slowest, sizes = zip(*samples, strict=True)
            print(
                f"PROFILE {label}: queries={min(counts)}..{max(counts)} "
                f"median_ms={median(times):.2f} sql_ms={median(sql_totals):.2f} "
                f"slowest_sql_ms={max(slowest):.2f} bytes={int(median(sizes))}"
            )

        self.client.force_authenticate(user=None)
        for kind, post in (("jobs", job), ("exams", exam), ("admit-cards", admit), ("results", result)):
            profile(f"public-{kind}-list", reverse("content-list", kwargs={"kind": kind}))
            profile(f"public-{kind}-detail", self.detail_url(kind, post, public=True))
        self.client.force_authenticate(user=self.admin)
        for kind, post in (("jobs", job), ("exams", exam), ("admit-cards", admit), ("results", result)):
            profile(f"admin-{kind}-list", reverse("admin-content-list", kwargs={"kind": kind}))
            profile(f"admin-{kind}-detail", self.detail_url(kind, post))

        # Add shared-parent listing fixtures after the 16 original content
        # scenarios have captured their comparable single-post baselines.
        for index in range(4):
            sibling = self.create_post("admit-cards", "admit_card_details", {}, f"profile-admit-{index}")
            PostRelation.objects.create(source_post=sibling, target_post=exam, relation_type="examination")
            self.review(sibling, Post.Status.PUBLISHED)
        self.client.force_authenticate(user=None)
        profile("public-admit-cards-list-5-posts", reverse("content-list", kwargs={"kind": "admit-cards"}))
        self.client.force_authenticate(user=self.admin)
        profile("admin-admit-cards-list-5-posts", reverse("admin-content-list", kwargs={"kind": "admit-cards"}))

        for index in range(4, 14):
            sibling = self.create_post("admit-cards", "admit_card_details", {}, f"profile-admit-{index}")
            PostRelation.objects.create(source_post=sibling, target_post=exam, relation_type="examination")
            self.review(sibling, Post.Status.PUBLISHED)
        self.client.force_authenticate(user=None)
        profile("public-admit-cards-list-15-posts", reverse("content-list", kwargs={"kind": "admit-cards"}))
        self.client.force_authenticate(user=self.admin)
        profile("admin-admit-cards-list-15-posts", reverse("admin-content-list", kwargs={"kind": "admit-cards"}))

        # Explain the actual admin detail SELECT with bound parameters, not
        # interpolated debug SQL. Run only in the isolated PostgreSQL test.
        if connection.vendor == "postgresql":
            view = AdminContent()
            view.action = "retrieve"
            view.kwargs = {"kind": "exams"}
            queryset = view.get_queryset().filter(pk=exam.pk)
            with connection.cursor() as cursor:
                cursor.execute("SHOW jit")
                print(f"PLAN admin-exams-detail jit={cursor.fetchone()[0]}")
            print("PLAN admin-exams-detail optimized:")
            print(queryset.explain(analyze=True, buffers=True, verbose=False))
            # Compare the same selected rows with the former wide aggregate.
            legacy = queryset.annotate(users_count=Count(
                "view_events__auth_user_id", filter=~Q(view_events__auth_user_id=""), distinct=True,
            ))
            print("PLAN admin-exams-detail legacy aggregate:")
            print(legacy.explain(analyze=True, buffers=True, verbose=False))

        for count in (3, 15):
            existing = Comment.objects.filter(post=job, parent__isnull=True).count()
            for index in range(existing, count):
                root = Comment.objects.create(
                    post=job, user_auth_id="profile-author", content=f"Root {index}",
                    status=Comment.Status.APPROVED,
                )
                reply = Comment.objects.create(
                    post=job, parent=root, user_auth_id="profile-author", content="Reply",
                    status=Comment.Status.APPROVED,
                )
                Comment.objects.create(
                    post=job, parent=reply, user_auth_id="profile-author", content="Nested",
                    status=Comment.Status.APPROVED,
                )
                CommentReaction.objects.create(comment=root, user_auth_id="profile-viewer", reaction="like")
                CommentReport.objects.create(comment=root, reporter_auth_id="profile-viewer", reason="spam")
            self.client.force_authenticate(user=None)
            profile(f"public-comments-{count}-roots", reverse("post-comments", kwargs={"post_id": job.pk}))
            self.client.force_authenticate(user=self.admin)
            profile(f"admin-comments-{count}-roots", reverse("admin-comments"), {"post": job.pk})
            profile(f"admin-reported-{count}-roots", reverse("admin-comments"), {"post": job.pk, "reported": "true"})

    def test_shared_public_post_filter_preserves_publication_requirements(self):
        category = Category.objects.get(slug="exams")
        for slug, status, active, published_at in (
            ("visible", Post.Status.PUBLISHED, True, timezone.now()),
            ("inactive", Post.Status.PUBLISHED, False, timezone.now()),
            ("missing-date", Post.Status.PUBLISHED, True, None),
            ("draft", Post.Status.DRAFT, True, timezone.now()),
        ):
            Post.objects.create(
                category=category, slug=slug, title_en=slug, owner_auth_id="test-admin",
                status=status, is_active=active, published_at=published_at,
            )
        self.assertEqual(
            list(Post.objects.filter(public_post_filter()).values_list("slug", flat=True)),
            ["visible"],
        )
        category.is_active = False
        category.save(update_fields=["is_active"])
        self.assertEqual(Post.objects.filter(public_post_filter()).count(), 1)
        self.assertFalse(Post.objects.filter(public_post_filter(), category__is_active=True).exists())

    def test_exam_unknown_and_tentative_dates(self):
        for kind, values in (("announced_later", {}), ("tentative", {"date": "2027-01-01"})):
            serializer = PostDateSerializer(data={"date_type":"other_exam", "date_format":kind, "label_en":"Session 1", **values})
            self.assertTrue(serializer.is_valid(), serializer.errors)
        for kind, values in (("announced_later", {"date":"2027-01-01"}), ("tentative", {})):
            serializer = PostDateSerializer(data={"date_type":"other_exam", "date_format":kind, "label_en":"Session 1", **values})
            self.assertFalse(serializer.is_valid())

    def test_exam_links_are_reciprocal_only_in_public_reads(self):
        exam = self.create_post("exams", "examination_details", {"exam_type": "entrance"}, "exam-link-fixture")
        admit = self.create_post("admit-cards", "admit_card_details", {"exam_name": "Fixture"}, "exam-admit-fixture")
        response = self.client.patch(self.detail_url("exams", exam), {"related_posts": [{"target_post_id": admit.pk, "relation_type": "admit_card", "sort_order": 0}]}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.review(exam, Post.Status.PUBLISHED)
        self.assertEqual(self.client.get(self.detail_url("exams", exam, public=True)).data["related_posts"], [])
        self.review(admit, Post.Status.PUBLISHED)
        self.assertEqual(self.client.get(self.detail_url("admit-cards", admit)).data["related_posts"], [])
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get(self.detail_url("exams", exam, public=True)).data["related_posts"][0]["post"]["id"], admit.pk)
        self.assertEqual(self.client.get(self.detail_url("admit-cards", admit, public=True)).data["related_posts"][0]["post"]["id"], exam.pk)

    def test_structured_scheme_round_trip_and_validation(self):
        detail = {"government_level": "central", "scheme_category": "farmer", "scheme_status": "ongoing",
                  "benefits": "Legacy description", "benefits_mr": "लाभ", "eligibility_hi": "पात्रता",
                  "benefit_rows": [{"name_en": "Annual Benefit", "value_en": "Fixture amount", "value_mr": "रक्कम"}],
                  "application_process_mr": "१. अर्ज करा", "required_documents": "Legacy documents"}
        post = self.create_post("schemes", "scheme_details", detail, "structured-scheme-fixture")
        url = self.detail_url("schemes", post)
        self.assertEqual(self.client.patch(url, {"scheme_details": {"benefit_rows": [{"name_en": "Invalid"}]}}, format="json").status_code, 400)
        response = self.client.patch(url, {"scheme_details": {"scheme_status": "closed"}}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.review(post, Post.Status.PUBLISHED)
        self.client.force_authenticate(user=None)
        public = self.client.get(self.detail_url("schemes", post, public=True)).data["scheme_details"]
        self.assertEqual(public["government_level"], "central")
        self.assertEqual(public["scheme_category"], "farmer")
        self.assertEqual(public["scheme_status"], "closed")
        self.assertEqual(public["benefit_rows"][0]["value_mr"], "रक्कम")
        self.assertEqual(public["required_documents"], "Legacy documents")
        self.assertEqual(public["eligibility_hi"], "पात्रता")

    def test_admit_card_result_connections_are_read_only_in_admin(self):
        admit = self.create_post("admit-cards", "admit_card_details", {"exam_name": "Fixture"}, "parent-admit-fixture")
        self.review(admit, Post.Status.PUBLISHED)
        result = self.create_post("results", "result_details", {"result_type": "final"}, "child-result-fixture")
        response = self.client.patch(self.detail_url("results", result), {"related_posts": [{"target_post_id": admit.pk, "relation_type": "admit_card", "sort_order": 0}]}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        admin = self.client.get(self.detail_url("admit-cards", admit)).data
        self.assertEqual(admin["related_posts"], [])
        self.assertEqual(admin["workflow_connections"][0]["direction"], "child")
        self.assertEqual(admin["workflow_connections"][0]["post"]["id"], result.pk)
        self.assertEqual(self.client.get(self.detail_url("admit-cards", admit, public=True)).data["related_posts"], [])
        self.review(result, Post.Status.PUBLISHED)
        self.client.force_authenticate(user=None)
        public = self.client.get(self.detail_url("admit-cards", admit, public=True)).data
        self.assertEqual(public["related_posts"][0]["post"]["id"], result.pk)
        self.assertEqual(public["workflow_connections"], [])

    def test_result_inherits_public_exam_through_admit_card(self):
        exam = self.create_post("exams", "examination_details", {}, "result-ancestor-exam")
        admit = self.create_post("admit-cards", "admit_card_details", {}, "result-ancestor-admit")
        result = self.create_post("results", "result_details", {"result_type": "final"}, "result-ancestor-result")
        unrelated = self.create_post("exams", "examination_details", {}, "result-unrelated-exam")
        for post in (exam, admit, result, unrelated):
            self.review(post, Post.Status.PUBLISHED)
        PostRelation.objects.create(source_post=admit, target_post=exam, relation_type="examination")
        PostRelation.objects.create(source_post=result, target_post=admit, relation_type="admit_card")
        admin_url = self.detail_url("results", result)
        public_url = self.detail_url("results", result, public=True)

        def public_exams():
            response = self.client.get(public_url)
            self.assertEqual(response.status_code, 200, response.data)
            return [row["post"] for row in response.data["related_posts"]
                    if row["post"]["category"]["slug"] == "exams"]

        self.assertEqual([row["post"]["id"] for row in self.client.get(admin_url).data["related_posts"]], [admit.pk])
        self.client.force_authenticate(user=None)
        self.assertEqual([row["id"] for row in public_exams()], [exam.pk])
        self.assertEqual(public_exams()[0]["title_mr"], exam.title_mr)
        self.assertEqual(public_exams()[0]["title_hi"], exam.title_hi)
        self.assertEqual(PostRelation.objects.filter(source_post=result).count(), 1)

        # Direct and inherited links to the same exam must not duplicate it.
        direct = PostRelation.objects.create(source_post=result, target_post=exam, relation_type="examination")
        self.assertEqual([row["id"] for row in public_exams()], [exam.pk])
        direct.delete()

        # Legacy reciprocal relationships are resolved in either direction.
        PostRelation.objects.filter(source_post=admit, target_post=exam).delete()
        PostRelation.objects.create(source_post=exam, target_post=admit, relation_type="admit_card")
        self.assertEqual([row["id"] for row in public_exams()], [exam.pk])

        Post.objects.filter(pk=exam.pk).update(is_active=False)
        self.assertEqual(public_exams(), [])
        Post.objects.filter(pk=exam.pk).update(is_active=True, status=Post.Status.DRAFT, published_at=None)
        self.assertEqual(public_exams(), [])
        Post.objects.filter(pk=exam.pk).update(status=Post.Status.PUBLISHED, published_at=timezone.now())
        Category.objects.filter(pk=exam.category_id).update(is_active=False)
        self.assertEqual(public_exams(), [])
        Category.objects.filter(pk=exam.category_id).update(is_active=True)
        Post.objects.filter(pk=admit.pk).update(is_active=False)
        self.assertEqual(public_exams(), [])

    def test_new_result_parent_must_be_published_and_unique(self):
        exam = self.create_post("exams", "examination_details", {"exam_type": "entrance"}, "parent-exam-choice-fixture")
        admit = self.create_post("admit-cards", "admit_card_details", {"exam_name": "Fixture"}, "parent-admit-choice-fixture")
        result = self.create_post("results", "result_details", {"result_type": "final"}, "result-parent-choice-fixture")
        url = self.detail_url("results", result)
        parents = [{"target_post_id": exam.pk, "relation_type": "examination"}, {"target_post_id": admit.pk, "relation_type": "admit_card"}]
        self.assertEqual(self.client.patch(url, {"related_posts": parents[:1]}, format="json").status_code, 400)
        self.review(exam, Post.Status.PUBLISHED)
        self.review(admit, Post.Status.PUBLISHED)
        self.assertEqual(self.client.patch(url, {"related_posts": parents}, format="json").status_code, 400)
        self.assertEqual(self.client.patch(url, {"related_posts": parents[1:]}, format="json").status_code, 200)

    def test_job_related_exam_summary_matches_all_published_exam_dates(self):
        category, _ = Category.objects.get_or_create(slug="jobs", defaults={"name_en": "Jobs"})
        job = Post.objects.create(category=category, title_en="Job fixture", slug="job-exam-summary-fixture")
        self.review(job, Post.Status.PUBLISHED)
        exam = self.create_post("exams", "examination_details", {"exam_type": "recruitment", "exam_mode": "offline", "official_website": "https://example.com/exam"}, "job-linked-exam-summary-fixture")
        response = self.client.patch(self.detail_url("exams", exam), {
            "related_posts": [{"target_post_id": job.pk, "relation_type": "job"}],
            "important_dates": [
                {"date_type": "notification", "date_format": "single", "label_en": "Notification", "date": "2027-01-10", "sort_order": 0},
                {"date_type": "application_start", "date_format": "single", "label_en": "Application Start Date", "date": "2027-01-12", "sort_order": 1},
                {"date_type": "application_end", "date_format": "revised", "label_en": "Application Last Date", "label_mr": "अर्जाची अंतिम तारीख", "label_hi": "आवेदन की अंतिम तिथि", "old_date": "2027-02-15", "new_date": "2027-02-25", "sort_order": 2},
            ],
        }, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        url = self.detail_url("jobs", job, public=True)
        self.assertEqual(self.client.get(url).data["related_posts"], [])
        self.review(exam, Post.Status.PUBLISHED)
        rows = self.client.get(url).data["related_posts"]
        self.assertEqual(len(rows), 1)
        summary = rows[0]["post"]["examination_summary"]
        self.assertEqual(summary["exam_mode"], "offline")
        self.assertEqual(summary["exam_type"], "recruitment")
        self.assertEqual([row["date_type"] for row in summary["important_dates"]], ["notification", "application_start", "application_end"])
        self.assertEqual(summary["important_dates"][0]["date"], "2027-01-10")
        self.assertEqual(summary["important_dates"][2]["old_date"], "2027-02-15")
        self.assertEqual(summary["important_dates"][2]["new_date"], "2027-02-25")
        self.assertEqual(summary["important_dates"][2]["label_mr"], "अर्जाची अंतिम तारीख")
        public_exam = self.client.get(self.detail_url("exams", exam, public=True)).data
        self.assertEqual(summary["important_dates"], public_exam["important_dates"])
        self.assertEqual([row["url"] for row in summary["important_links"]], ["https://example.com/exam"])
        PostLink.objects.create(post=exam, name_en="Notification", name_mr="जाहिरात",
                                group_key="notice", action_text_en="New",
                                url="https://example.com/new.pdf", sort_order=0)
        PostLink.objects.create(post=exam, name_en="Notification", group_key="notice",
                                action_text_en="Old", url="https://example.com/old.pdf", sort_order=1)
        PostLink.objects.create(post=exam, name_en="Website", url="https://example.com/exam", sort_order=2)
        PostLink.objects.create(post=exam, name_en="Hidden", url="https://example.com/hidden", is_active=False)
        links = self.client.get(url).data["related_posts"][0]["post"]["examination_summary"]["important_links"]
        self.assertEqual([row["url"] for row in links], [
            "https://example.com/new.pdf", "https://example.com/old.pdf", "https://example.com/exam",
        ])
        self.assertEqual([row["group_key"] for row in links[:2]], ["notice", "notice"])
        self.assertEqual([row["action_text_en"] for row in links[:2]], ["New", "Old"])
        self.assertEqual(links[0]["name_mr"], "जाहिरात")
        # A republished exam with a mixed schedule must also expose all dates.
        response = self.client.patch(self.detail_url("exams", exam), {
            "important_dates": [
                {"date_type": "preliminary_exam", "date_format": "revised", "label_en": "Preliminary exam", "old_date": "2027-01-01", "new_date": "2027-01-24", "sort_order": 0},
                {"date_type": "admit_card", "date_format": "announced_later", "label_en": "Admit card", "sort_order": 1},
                {"date_type": "other", "date_format": "range", "label_en": "PCM group", "start_date": "2027-04-15", "end_date": "2027-04-20", "sort_order": 2},
            ],
        }, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.review(exam, Post.Status.PUBLISHED)
        summary = self.client.get(url).data["related_posts"][0]["post"]["examination_summary"]
        self.assertEqual([row["date_type"] for row in summary["important_dates"]], ["preliminary_exam", "admit_card", "other"])
        self.assertEqual(summary["important_dates"][0]["new_date"], "2027-01-24")
        self.assertEqual(summary["important_dates"][1]["date_format"], "announced_later")
        self.assertEqual(summary["important_dates"][2]["start_date"], "2027-04-15")
        self.assertEqual(summary["important_dates"][2]["label_en"], "PCM group")
        self.review(exam, Post.Status.ARCHIVED)
        self.assertEqual(self.client.get(url).data["related_posts"], [])

    def test_workflow_ancestor_queries_preserve_public_parent_policy(self):
        job_category = Category.objects.create(slug="jobs", name_en="Jobs")
        job = Post.objects.create(category=job_category, title_en="Job", slug="query-parent-job",
                                  status=Post.Status.PUBLISHED, published_at=timezone.now())
        exam = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "query-parent-exam")
        admit = self.create_post("admit-cards", "admit_card_details", {}, "query-parent-admit")
        result = self.create_post("results", "result_details", {}, "query-child-result")
        Post.objects.filter(pk__in=[exam.pk, admit.pk]).update(
            status=Post.Status.PUBLISHED, published_at=timezone.now(),
        )
        draft = Post.objects.create(category=job_category, title_en="Draft", slug="query-draft-job")
        inactive = Post.objects.create(
            category=job_category, title_en="Inactive", slug="query-inactive-job",
            status=Post.Status.PUBLISHED, published_at=timezone.now(), is_active=False,
        )
        wrong_type = Post.objects.create(
            category=job_category, title_en="Other", slug="query-other-job",
            status=Post.Status.PUBLISHED, published_at=timezone.now(),
        )
        for source, target, kind in (
            (exam, job, "job"), (job, exam, "related"),
            (exam, admit, "admit_card"), (result, admit, "admit_card"),
            (exam, draft, "job"), (exam, inactive, "job"), (exam, wrong_type, "video"),
        ):
            PostRelation.objects.create(source_post=source, target_post=target, relation_type=kind)
        loaded = Post.objects.select_related("category").get(pk=result.pk)
        with self.assertNumQueries(3):
            parents = published_workflow_parent_ids(loaded)
        self.assertEqual(parents, {job.pk, exam.pk, admit.pk})

    def test_workflow_publication_refreshes_all_published_ancestors(self):
        job_category = Category.objects.create(slug="jobs", name_en="Jobs")
        job = Post.objects.create(category=job_category, title_en="Job", slug="workflow-parent-job")
        self.review(job, Post.Status.PUBLISHED)
        exam = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "workflow-child-exam")
        admit = self.create_post("admit-cards", "admit_card_details", {}, "workflow-child-admit")
        result = self.create_post("results", "result_details", {}, "workflow-child-result")
        for child, kind, parent, relation_type in (
            (exam, "exams", job, "job"),
            (admit, "admit-cards", exam, "examination"),
            (result, "results", admit, "admit_card"),
        ):
            response = self.client.patch(self.detail_url(kind, child), {
                "related_posts": [{"target_post_id": parent.pk, "relation_type": relation_type}],
            }, format="json")
            self.assertEqual(response.status_code, 200, response.data)
            if child != result:
                self.review(child, Post.Status.PUBLISHED)
        past = timezone.now() - timedelta(days=1)
        Post.objects.filter(pk__in=[job.pk, exam.pk, admit.pk]).update(published_at=past, updated_at=past)
        pending = PostVersion.objects.create(post=job, version_number=job.versions.count() + 1, payload={"title_en": "Unpublished job edit"}, is_published=False)
        # The editor publishes through the version endpoint.
        payload = {"title_en": result.title_en, "slug": result.slug,
                   "result_details": {"result_type": "final"},
                   "related_posts": [{"target_post_id": admit.pk, "relation_type": "admit_card"}]}
        revision = self.client.post(reverse("admin-post-versions", kwargs={"post_id": result.pk}), payload, format="json")
        self.assertEqual(revision.status_code, 200, revision.data)
        published = self.client.post(reverse("admin-post-version-publish", kwargs={"post_id": result.pk, "version_id": revision.data["id"]}), {}, format="json")
        self.assertEqual(published.status_code, 200, published.data)
        result.refresh_from_db()
        for parent in (job, exam, admit):
            parent.refresh_from_db()
            self.assertEqual(parent.published_at, result.published_at)
            self.assertGreater(parent.updated_at, past)
            self.assertEqual(parent.status, Post.Status.PUBLISHED)
        pending.refresh_from_db()
        self.assertFalse(pending.is_published)
        self.assertEqual(job.title_en, "Job")
        self.assertEqual(self.client.get(self.detail_url("jobs", job, public=True)).data["related_posts"][0]["post"]["id"], exam.pk)

    def test_workflow_republish_and_unpublish_refresh_parent_not_draft(self):
        category = Category.objects.create(slug="jobs", name_en="Jobs")
        job = Post.objects.create(category=category, title_en="Published job", slug="workflow-review-parent")
        draft = Post.objects.create(category=category, title_en="Draft job", slug="workflow-draft-parent")
        self.review(job, Post.Status.PUBLISHED)
        exam = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "workflow-review-child")
        PostRelation.objects.create(source_post=exam, target_post=job, relation_type="job")
        PostRelation.objects.create(source_post=exam, target_post=draft, relation_type="job")
        past = timezone.now() - timedelta(days=1)
        Post.objects.filter(pk=job.pk).update(published_at=past, updated_at=past)
        self.review(exam, Post.Status.PUBLISHED)
        job.refresh_from_db()
        self.assertGreater(job.published_at, past)
        draft.refresh_from_db()
        self.assertEqual(draft.status, Post.Status.DRAFT)
        self.assertIsNone(draft.published_at)
        Post.objects.filter(pk=job.pk).update(published_at=past, updated_at=past)
        self.review(exam, Post.Status.ARCHIVED)
        job.refresh_from_db()
        self.assertGreater(job.published_at, past)
        self.assertEqual(self.client.get(self.detail_url("jobs", job, public=True)).data["related_posts"], [])

    def test_workflow_reparent_revision_refreshes_old_and_new_job(self):
        category = Category.objects.create(slug="jobs", name_en="Jobs")
        old = Post.objects.create(category=category, title_en="Old job", slug="workflow-old-parent")
        new = Post.objects.create(category=category, title_en="New job", slug="workflow-new-parent")
        for job in (old, new):
            self.review(job, Post.Status.PUBLISHED)
        exam = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "workflow-moving-exam")
        PostRelation.objects.create(source_post=exam, target_post=old, relation_type="job")
        self.review(exam, Post.Status.PUBLISHED)
        past = timezone.now() - timedelta(days=1)
        Post.objects.filter(pk__in=[old.pk, new.pk]).update(published_at=past, updated_at=past)
        payload = {"title_en": exam.title_en, "slug": exam.slug, "examination_details": {"exam_type": "recruitment"},
                   "related_posts": [{"target_post_id": new.pk, "relation_type": "job"}]}
        revision = self.client.post(reverse("admin-post-versions", kwargs={"post_id": exam.pk}), payload, format="json")
        self.assertEqual(revision.status_code, 200, revision.data)
        old.refresh_from_db()
        self.assertEqual(old.published_at, past)
        response = self.client.post(reverse("admin-post-version-publish", kwargs={"post_id": exam.pk, "version_id": revision.data["id"]}), {}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        for parent in (old, new):
            parent.refresh_from_db()
            self.assertGreater(parent.published_at, past)
        self.assertEqual(self.client.get(self.detail_url("jobs", old, public=True)).data["related_posts"], [])
        self.assertEqual(self.client.get(self.detail_url("jobs", new, public=True)).data["related_posts"][0]["post"]["id"], exam.pk)

    def test_admin_thread_batch_preserves_overlapping_moderation_rows(self):
        post = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "admin-thread-batch")
        hidden = Comment.objects.create(post=post, user_auth_id="author", content="Hidden",
                                        status=Comment.Status.HIDDEN)
        reply = Comment.objects.create(post=post, parent=hidden, user_auth_id="author",
                                       content="Approved", status=Comment.Status.APPROVED)
        pending = Comment.objects.create(post=post, parent=hidden, user_auth_id="author",
                                         content="Pending", status=Comment.Status.PENDING)
        leaf = Comment.objects.create(post=post, parent=reply, user_auth_id="author",
                                      content="Nested", status=Comment.Status.APPROVED)
        CommentReaction.objects.create(comment=reply, user_auth_id="viewer", reaction="like")
        CommentReport.objects.create(comment=reply, reporter_auth_id="viewer", reason="spam")
        CommentReport.objects.create(comment=reply, reporter_auth_id="viewer", reason="other",
                                     status=CommentReport.Status.DISMISSED)
        request = APIRequestFactory().get("/")
        request.user = ExternalAuthUser("viewer", {})
        context = {"request": request}
        queryset = Comment.objects.filter(pk__in=[hidden.pk, reply.pk, pending.pk]).order_by("pk")
        expected = CommentSerializer(queryset, many=True, context=context).data
        with self.assertNumQueries(3):
            loaded = CommentSerializer.load_public_threads(queryset, str(request.user.id))
        with self.assertNumQueries(0):
            actual = CommentSerializer(loaded, many=True, context=context).data
        self.assertEqual(actual, expected)
        self.assertEqual([row["id"] for row in actual], [hidden.pk, reply.pk, pending.pk])
        self.assertEqual([row["id"] for row in actual[0]["replies"]], [reply.pk])
        self.assertEqual(actual[1]["replies"][0]["id"], leaf.pk)
        self.assertEqual(actual[1]["report_count"], 2)

    def test_admin_comment_report_batch_preserves_rows_and_profiles(self):
        post = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "admin-report-batch")
        comments = [
            Comment.objects.create(post=post, user_auth_id="author", content=f"Comment {index}",
                                   status=Comment.Status.APPROVED)
            for index in range(3)
        ]
        Comment.objects.create(post=post, user_auth_id="reporter", author_name="Reporter",
                               author_avatar="https://example.com/avatar.png", content="Profile")
        for comment in comments:
            CommentReport.objects.create(comment=comment, reporter_auth_id="reporter", reason="spam")
            CommentReport.objects.create(comment=comment, reporter_auth_id="reporter", reason="other",
                                         status=CommentReport.Status.DISMISSED)
        expected = {
            comment.pk: list(comment.reports.order_by("-created_at").values(
                "id", "reporter_auth_id", "reason", "details", "status", "created_at",
            ))
            for comment in comments
        }
        with self.assertNumQueries(1):
            reports = AdminComments._load_comment_reports(comments)
        self.assertEqual(reports, expected)
        with self.assertNumQueries(3):
            profiles = AdminComments._reporter_profiles({"reporter", "unknown"})
        self.assertEqual(profiles, {"reporter": {
            "reporter_name": "Reporter", "reporter_avatar": "https://example.com/avatar.png",
        }})
        for rows in reports.values():
            self.assertEqual(sum(row["status"] != CommentReport.Status.DISMISSED for row in rows), 1)

    def test_public_comment_thread_batch_matches_recursive_serialization(self):
        post = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "thread-query-exam")
        roots = [
            Comment.objects.create(post=post, user_auth_id="author", content=f"Root {index}",
                                   status=Comment.Status.APPROVED)
            for index in range(3)
        ]
        for root in roots:
            reply = Comment.objects.create(post=post, parent=root, user_auth_id="author",
                                           content="Reply", status=Comment.Status.APPROVED)
            Comment.objects.create(post=post, parent=reply, user_auth_id="author",
                                   content="Nested", status=Comment.Status.APPROVED)
            Comment.objects.create(post=post, parent=root, user_auth_id="author",
                                   content="Hidden", status=Comment.Status.HIDDEN)
            CommentReaction.objects.create(comment=root, user_auth_id="viewer", reaction="like")
            CommentReaction.objects.create(comment=root, user_auth_id="other", reaction="dislike")
            for _ in range(3):
                CommentReport.objects.create(comment=root, reporter_auth_id="viewer", reason="spam")
        request = APIRequestFactory().get("/")
        request.user = ExternalAuthUser("viewer", {})
        context = {"request": request}
        queryset = Comment.objects.filter(post=post, parent__isnull=True).order_by("created_at")
        expected = CommentSerializer(queryset, many=True, context=context).data
        with self.assertNumQueries(4):
            loaded = CommentSerializer.load_public_threads(queryset, str(request.user.id))
        with self.assertNumQueries(0):
            actual = CommentSerializer(loaded, many=True, context=context).data
        self.assertEqual(actual, expected)
        self.assertEqual(actual[0]["likes_count"], 1)
        self.assertEqual(actual[0]["dislikes_count"], 1)
        self.assertEqual(actual[0]["report_count"], 3)
        self.assertTrue(actual[0]["report_limit_reached"])
        self.assertEqual(len(actual[0]["replies"]), 1)

    def test_workflow_descendant_metadata_batch_preserves_summary(self):
        posts = [
            self.create_post("results", "result_details", {
                "result_type": "final", "result_date": "2027-02-10",
                "result_url": "https://example.com/result",
            }, f"batch-result-{index}")
            for index in range(3)
        ]
        Post.objects.filter(pk__in=[post.pk for post in posts]).update(
            status=Post.Status.PUBLISHED, published_at=timezone.now(),
        )
        for post in posts:
            PostLink.objects.create(post=post, name_en="Official", name_mr="अधिकृत",
                                    url="https://example.com/result", sort_order=1)
            PostLink.objects.create(post=post, name_en="Hidden", url="https://example.com/hidden",
                                    is_active=False)
        serializer = RelatedPostSerializer()
        ids = [post.pk for post in posts]
        expected = [serializer.get_workflow_update(post) for post in
                    Post.objects.filter(pk__in=ids).select_related("category").order_by("pk")]
        loaded = list(Post.objects.filter(pk__in=ids).select_related("category").order_by("pk"))
        with self.assertNumQueries(3):
            serializer._load_workflow_metadata(loaded)
        with self.assertNumQueries(0):
            actual = [serializer.get_workflow_update(post) for post in loaded]
        self.assertEqual(actual, expected)
        self.assertEqual(actual[0]["important_links"][0]["name_mr"], "अधिकृत")
        self.assertEqual(len(actual[0]["important_links"]), 1)

    def test_job_exam_summary_includes_only_published_child_updates(self):
        category, _ = Category.objects.get_or_create(slug="jobs", defaults={"name_en": "Jobs"})
        job = Post.objects.create(category=category, title_en="Job", slug="linked-child-summary-job")
        self.review(job, Post.Status.PUBLISHED)
        exam = self.create_post("exams", "examination_details", {"exam_type": "recruitment"}, "linked-child-summary-exam")
        PostRelation.objects.create(source_post=exam, target_post=job, relation_type="job")
        self.review(exam, Post.Status.PUBLISHED)
        admit = self.create_post("admit-cards", "admit_card_details", {
            "release_date": "2027-01-10", "download_url": "https://example.com/admit",
        }, "linked-child-summary-admit")
        PostRelation.objects.create(source_post=admit, target_post=exam, relation_type="examination")
        result = self.create_post("results", "result_details", {
            "result_type": "final", "result_date": "2027-02-10",
            "scorecard_url": "https://example.com/scorecard",
        }, "linked-child-summary-result")
        PostRelation.objects.create(source_post=result, target_post=admit, relation_type="admit_card")
        url = self.detail_url("jobs", job, public=True)
        def updates():
            return self.client.get(url).data["related_posts"][0]["post"]["examination_summary"]["updates"]
        self.assertEqual(updates(), [])
        self.review(admit, Post.Status.PUBLISHED)
        rows = updates()
        self.assertEqual([row["id"] for row in rows], [admit.pk])
        self.assertEqual(rows[0]["important_dates"][0]["date"], "2027-01-10")
        self.assertEqual(rows[0]["important_links"][0]["url"], "https://example.com/admit")
        self.review(result, Post.Status.PUBLISHED)
        rows = updates()
        self.assertEqual([row["id"] for row in rows], [admit.pk, result.pk])
        self.assertEqual(rows[1]["important_dates"][0]["date"], "2027-02-10")
        self.assertEqual(rows[1]["important_links"][0]["url"], "https://example.com/scorecard")
        self.review(admit, Post.Status.ARCHIVED)
        self.assertEqual(updates(), [])

    def test_public_faq_helpful_counts_use_loaded_annotations(self):
        post = self.create_post("exams", "examination_details", {
            "exam_type": "entrance",
        }, "query-profile-faq")
        self.review(post, Post.Status.PUBLISHED)
        for index in range(3):
            question = PostQuestion.objects.create(
                post=post, question=f"Question {index}", answer="Answer",
            )
            for vote in range(index):
                PostQuestionHelpfulVote.objects.create(
                    question=question, visitor_hash=f"visitor-{vote}",
                )
        loaded = public_posts_for_kind("exams").get(pk=post.pk)
        serializer = PostSerializer()
        with self.assertNumQueries(0):
            rows = serializer.get_faqs(loaded)
        self.assertEqual([row["helpful_count"] for row in rows], [0, 1, 2])
        self.assertEqual(rows, serializer.get_faqs(Post.objects.get(pk=post.pk)))

    def test_public_exam_nested_metadata_is_loaded_without_extra_queries(self):
        post = self.create_post("exams", "examination_details", {
            "exam_type": "entrance",
            "groups": [{"name_en": "Group", "subjects": [{"name_en": "Math"}]}],
            "fees": [{"name_en": "General", "amount": "500.00"}],
        }, "query-profile-exam")
        self.review(post, Post.Status.PUBLISHED)
        loaded = public_posts_for_kind("exams").get(pk=post.pk)
        serializer = PostSerializer()
        with self.assertNumQueries(0):
            details = serializer.get_examination_details(loaded)
            self.assertIsNone(serializer.get_scheme_details(loaded))
            self.assertEqual(details["groups"][0]["subjects"][0]["name_en"], "Math")
            self.assertEqual(details["fees"][0]["amount"], "500.00")
            self.assertEqual(list(loaded.photo_requirements.all()), [])
            self.assertEqual(list(loaded.signature_requirements.all()), [])

    def test_independent_exam_structured_groups_fees_and_translations(self):
        details = {
            "exam_type": "entrance", "exam_status": "scheduled",
            "exam_name": "Entrance fixture", "exam_name_mr": "प्रवेश परीक्षा",
            "application_mode": "online", "question_type": "mcq",
            "groups": [{"name_en": "PCM", "name_hi": "पीसीएम",
                        "qualification_mr": "बारावी", "duration_minutes": 180,
                        "subjects": [{"name_en": "Mathematics", "name_mr": "गणित", "questions": 50, "marks": "100.00"}]}],
            "fees": [{"name_en": "General", "name_hi": "सामान्य", "amount": "500.00"}],
        }
        post = self.create_post("exams", "examination_details", details, "independent-structured-exam")
        url = self.detail_url("exams", post)
        saved = self.client.get(url).data["examination_details"]
        self.assertEqual(saved["groups"][0]["subjects"][0]["marks"], "100.00")
        self.assertEqual(saved["groups"][0]["qualification_mr"], "बारावी")
        self.assertEqual(saved["fees"][0]["amount"], "500.00")
        response = self.client.patch(url, {"examination_details": {"exam_stage": "single"}}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(len(self.client.get(url).data["examination_details"]["groups"]), 1)
        response = self.client.patch(url, {"examination_details": {"fees": [{"name_en": "Invalid", "amount": "-1.00"}]}}, format="json")
        self.assertEqual(response.status_code, 400)
        self.review(post, Post.Status.PUBLISHED)
        public = self.client.get(self.detail_url("exams", post, public=True)).data
        self.assertEqual(public["examination_details"]["fees"][0]["name_hi"], "सामान्य")
        self.assertEqual(public["related_posts"], [])

    def test_create_draft_and_read_structured_metadata(self):
        for kind, key, details, *_ in CATEGORY_CASES:
            with self.subTest(kind=kind):
                post = self.create_post(kind, key, details)
                self.assert_details(
                    self.client.get(self.detail_url(kind, post)), key, details,
                )
                self.assertEqual(
                    self.client.get(self.detail_url(kind, post, public=True)).status_code,
                    404,
                )

    def test_partial_updates_preserve_unmodified_metadata(self):
        for kind, key, details, field, value in CATEGORY_CASES:
            with self.subTest(kind=kind):
                post = self.create_post(kind, key, details)
                url = self.detail_url(kind, post)
                response = self.client.patch(url, {"title_en": "Updated title"}, format="json")
                self.assertEqual(response.status_code, 200, response.data)
                self.assert_details(self.client.get(url), key, details)
                response = self.client.patch(url, {key: {field: value}}, format="json")
                self.assertEqual(response.status_code, 200, response.data)
                self.assert_details(self.client.get(url), key, {**details, field: value})

    def test_publish_and_archive_public_visibility(self):
        for kind, key, details, *_ in CATEGORY_CASES:
            with self.subTest(kind=kind):
                post = self.create_post(kind, key, details)
                self.review(post, Post.Status.PUBLISHED)
                public_url = self.detail_url(kind, post, public=True)
                list_url = reverse("content-list", kwargs={"kind": kind})
                try:
                    self.client.force_authenticate(user=None)
                    self.assert_details(self.client.get(public_url), key, details)
                    response = self.client.get(list_url)
                    self.assertEqual(response.status_code, 200)
                    self.assertIn(post.slug, [row["slug"] for row in response.data["results"]])
                finally:
                    self.client.force_authenticate(user=self.admin)
                self.review(post, Post.Status.ARCHIVED)
                self.assertEqual(self.client.get(public_url).status_code, 404)
                self.assertEqual(self.client.get(list_url).data["count"], 0)

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_publish_and_updates_do_not_send_newsletter_and_compact_history(self):
        NewsletterSubscription.objects.create(email="reader@example.com", is_active=True)
        post = self.create_post("guides", "article_guide_details", {"article_type": "how_to"})
        versions_url = reverse("admin-post-versions", kwargs={"post_id": post.pk})
        compact_url = versions_url + "?compact=1"
        with self.captureOnCommitCallbacks(execute=True):
            saved = self.client.post(compact_url, {"title_en": "First draft", "slug": post.slug}, format="json")
            self.assertEqual(saved.status_code, 200, saved.data)
            version_id = saved.data["id"]
            self.assertIn("payload", saved.data["versions"][0])
            publish_url = reverse("admin-post-version-publish", kwargs={"post_id": post.pk, "version_id": version_id})
            result = self.client.post(publish_url + "?compact=1", {}, format="json")
            self.assertEqual(result.status_code, 200, result.data)
            self.assertNotIn("versions", result.data)
            self.assertNotIn("payload", self.client.get(compact_url).data[0])
            self.assertIn("payload", self.client.get(versions_url).data[0])
            revision = self.client.post(compact_url, {"title_en": "Updated draft", "slug": post.slug}, format="json")
            self.assertEqual(revision.status_code, 200, revision.data)
            pending = [row for row in revision.data["versions"] if not row["is_published"]]
            self.assertEqual(pending[0]["payload"]["title_en"], "Updated draft")
            self.assertTrue(all("payload" not in row for row in revision.data["versions"] if row["is_published"]))
            revision_url = reverse("admin-post-version-publish", kwargs={"post_id": post.pk, "version_id": revision.data["id"]})
            self.assertEqual(self.client.post(revision_url + "?compact=1", {}, format="json").status_code, 200)
            response = self.client.patch(self.detail_url("guides", post), {"title_en": "Direct update"}, format="json")
            self.assertEqual(response.status_code, 200, response.data)
            self.review(post, Post.Status.DRAFT)
            self.review(post, Post.Status.PUBLISHED)
        self.assertEqual(len(mail.outbox), 0)

    def test_delete_draft_cascades_to_structured_metadata(self):
        for kind, key, details, *_ in CATEGORY_CASES:
            with self.subTest(kind=kind):
                post = self.create_post(kind, key, details)
                detail_model = type(getattr(post, key))
                response = self.client.delete(self.detail_url(kind, post))
                self.assertEqual(response.status_code, 204)
                self.assertFalse(Post.objects.filter(pk=post.pk).exists())
                self.assertFalse(detail_model.objects.filter(post_id=post.pk).exists())

    def test_tools_reject_retired_key_and_invalid_display_mode(self):
        url = reverse("admin-content-list", kwargs={"kind": "tools"})
        for details in (
            {"tool_key": "pdf-merge", "tool_type": "other"},
            {"tool_key": "age", "tool_type": "other"},
            {"tool_key": "passport-photo", "tool_type": "calculator"},
            {"tool_key": "signature", "tool_type": "calculator"},
            {"tool_key": "age", "tool_type": "calculator", "configuration": {"display_mode": "modal"}},
        ):
            with self.subTest(details=details):
                response = self.client.post(url, {
                    "slug": "invalid-tool", "title_en": "Invalid tool",
                    "tool_details": details,
                }, format="json")
                self.assertEqual(response.status_code, 400, response.data)

    def test_passport_photo_tool_is_publishable_with_quick_use(self):
        details = {
            "tool_key": "passport-photo",
            "tool_type": "generator",
            "is_interactive": True,
            "configuration": {"display_mode": "both"},
        }
        post = self.create_post("tools", "tool_details", details)
        self.assert_details(self.client.get(self.detail_url("tools", post)), "tool_details", details)
        self.assertEqual(self.client.get(self.detail_url("tools", post, public=True)).status_code, 404)
        self.review(post, Post.Status.PUBLISHED)
        self.client.force_authenticate(user=None)
        self.assert_details(self.client.get(self.detail_url("tools", post, public=True)), "tool_details", details)

    def test_signature_tool_is_publishable_with_quick_use(self):
        details = {
            "tool_key": "signature",
            "tool_type": "generator",
            "is_interactive": True,
            "configuration": {"display_mode": "both"},
        }
        post = self.create_post("tools", "tool_details", details)
        self.assert_details(self.client.get(self.detail_url("tools", post)), "tool_details", details)
        self.assertEqual(self.client.get(self.detail_url("tools", post, public=True)).status_code, 404)
        self.review(post, Post.Status.PUBLISHED)
        self.client.force_authenticate(user=None)
        self.assert_details(self.client.get(self.detail_url("tools", post, public=True)), "tool_details", details)

    def test_additional_tools_accept_registered_types(self):
        for key, tool_type in (
            ("image-compressor", "converter"), ("image-converter", "converter"),
            ("image-resizer", "converter"), ("passport-sheet", "generator"),
            ("background-remover", "converter"), ("document-scanner", "converter"),
            ("image-to-pdf", "converter"), ("qr-code", "generator"),
            ("pdf-compressor", "converter"),
            ("pdf-resizer", "converter"),
            ("pdf-unlock", "converter"),
            ("pdf-protect", "converter"),
            ("pdf-merge", "converter"),
            ("pdf-split", "converter"),
            ("pdf-rotate", "converter"),
            ("pdf-remove-pages", "converter"),
            ("pdf-organizer", "converter"),
            ("document-generator", "generator"),
        ):
            with self.subTest(key=key):
                details = {"tool_key": key, "tool_type": tool_type, "is_interactive": True, "configuration": {"display_mode": "both"}}
                post = self.create_post("tools", "tool_details", details, slug=f"tools-{key}-fixture")
                self.assert_details(self.client.get(self.detail_url("tools", post)), "tool_details", details)

    def test_structured_tool_instructions_preserve_translations_and_legacy_text(self):
        instructions = {
            "steps": [{"title": {"en": "Step", "mr": "पायरी", "hi": "चरण"},
                       "description": {"en": "Description", "mr": "माहिती", "hi": "विवरण"}}],
            "guidelines": [{"en": "Guideline", "mr": "सूचना", "hi": "निर्देश"}],
            "note": {"en": "Note", "mr": "नोंद", "hi": "ध्यान दें"},
        }
        configuration = {"display_mode": "both", "instructions": instructions, "fixture": True}
        post = self.create_post("tools", "tool_details", {
            "tool_key": "age", "tool_type": "calculator",
            "instructions_en": "Previous instructions", "configuration": configuration,
        })
        url = self.detail_url("tools", post)
        self.assert_details(self.client.get(url), "tool_details", {
            "configuration": configuration, "instructions_en": "Previous instructions",
        })
        self.review(post, Post.Status.PUBLISHED)
        self.client.force_authenticate(user=None)
        self.assert_details(self.client.get(self.detail_url("tools", post, public=True)), "tool_details", {
            "configuration": configuration, "instructions_en": "Previous instructions",
        })

    def test_structured_tool_instructions_revision_isolated_until_publish(self):
        old_config = {"display_mode": "both", "instructions": {"note": {"en": "Old note"}}}
        new_config = {"display_mode": "both", "instructions": {
            "steps": [{"title": {"en": "New step"}, "description": {"mr": "नवीन माहिती"}}],
            "guidelines": [{"hi": "नई सूचना"}], "note": {"en": "New note"},
        }}
        post = self.create_post("tools", "tool_details", {
            "tool_key": "age", "tool_type": "calculator", "configuration": old_config,
        })
        self.review(post, Post.Status.PUBLISHED)
        versions_url = reverse("admin-post-versions", kwargs={"post_id": post.pk})
        response = self.client.post(versions_url, {
            "title_en": post.title_en, "slug": post.slug,
            "tool_details": {"tool_key": "age", "tool_type": "calculator", "configuration": new_config},
        }, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        pending = next(row for row in self.client.get(versions_url).data if not row["is_published"])
        self.assertEqual(pending["payload"]["tool_details"]["configuration"], new_config)
        public_url = self.detail_url("tools", post, public=True)
        self.assert_details(self.client.get(public_url), "tool_details", {"configuration": old_config})
        published = self.client.post(reverse("admin-post-version-publish", kwargs={
            "post_id": post.pk, "version_id": pending["id"],
        }), {}, format="json")
        self.assertEqual(published.status_code, 200, published.data)
        self.assert_details(self.client.get(public_url), "tool_details", {"configuration": new_config})

    def test_structured_tool_instructions_reject_invalid_shapes(self):
        url = reverse("admin-content-list", kwargs={"kind": "tools"})
        for instructions in (
            [],
            {"steps": "not a list"},
            {"steps": [{"title": {"en": 7}, "description": {}}]},
            {"guidelines": ["not a translation object"]},
            {"note": {"fr": "unsupported language"}},
            {"note": {"en": ["not text"]}},
        ):
            with self.subTest(instructions=instructions):
                response = self.client.post(url, {
                    "slug": "invalid-instructions", "title_en": "Invalid instructions",
                    "tool_details": {"configuration": {"display_mode": "page", "instructions": instructions}},
                }, format="json")
                self.assertEqual(response.status_code, 400, response.data)

    def test_age_tool_display_mode_update(self):
        post = self.create_post("tools", "tool_details", {
            "tool_key": "age", "tool_type": "calculator",
            "is_interactive": True, "configuration": {"display_mode": "page"},
        })
        response = self.client.patch(self.detail_url("tools", post), {
            "tool_details": {"configuration": {"display_mode": "both"}},
        }, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assert_details(self.client.get(self.detail_url("tools", post)), "tool_details", {
            "tool_key": "age", "is_interactive": True,
            "configuration": {"display_mode": "both"},
        })

    def test_linked_tools_are_reusable_and_public_only_when_published(self):
        source = self.create_post("guides", "article_guide_details", {"article_type": "how_to"})
        tool = self.create_post("tools", "tool_details", {
            "tool_key": "age", "tool_type": "calculator", "is_interactive": True,
            "configuration": {"display_mode": "both"},
        })
        other = Post.objects.create(category=tool.category, slug="second-tool-fixture", title_en="Second tool")
        relations = [{"target_post_id": item.pk, "relation_type": "tool", "sort_order": i}
                     for i, item in enumerate((tool, other))]
        url = self.detail_url("guides", source)
        response = self.client.patch(url, {"related_posts": relations}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual([r["post"]["id"] for r in self.client.get(url).data["related_posts"]], [tool.pk, other.pk])
        self.review(source, Post.Status.PUBLISHED)
        public_url = self.detail_url("guides", source, public=True)
        self.assertEqual(self.client.get(public_url).data["related_posts"], [])
        self.review(tool, Post.Status.PUBLISHED)
        related = self.client.get(public_url).data["related_posts"]
        self.assertEqual(len(related), 1)
        self.assertEqual(related[0]["post"]["tool_details"]["tool_key"], "age")
        self.assertEqual(related[0]["post"]["tool_details"]["configuration"]["display_mode"], "both")
        self.review(other, Post.Status.PUBLISHED)
        self.assertEqual([r["post"]["id"] for r in self.client.get(public_url).data["related_posts"]], [tool.pk, other.pk])
        self.review(tool, Post.Status.ARCHIVED)
        self.assertEqual([r["post"]["id"] for r in self.client.get(public_url).data["related_posts"]], [other.pk])
        self.review(other, Post.Status.ARCHIVED)
        self.assertEqual(self.client.get(public_url).data["related_posts"], [])

    def test_linked_tools_reject_wrong_category_duplicates_and_self(self):
        source = self.create_post("guides", "article_guide_details", {"article_type": "how_to"})
        tool = self.create_post("tools", "tool_details", {"tool_key": "age", "tool_type": "calculator"})
        for target_ids in ([source.pk], [tool.pk, tool.pk]):
            response = self.client.patch(self.detail_url("guides", source), {
                "related_posts": [{"target_post_id": pk, "relation_type": "tool"} for pk in target_ids],
            }, format="json")
            self.assertEqual(response.status_code, 400, response.data)
        response = self.client.patch(self.detail_url("tools", tool), {
            "related_posts": [{"target_post_id": tool.pk, "relation_type": "tool"}],
        }, format="json")
        self.assertEqual(response.status_code, 400, response.data)

    def test_unpublished_revision_reloads_linked_tools_without_public_changes(self):
        source = self.create_post("guides", "article_guide_details", {"article_type": "how_to"})
        tool = self.create_post("tools", "tool_details", {
            "tool_key": "age", "tool_type": "calculator", "is_interactive": True,
            "configuration": {"display_mode": "both"},
        })
        self.review(source, Post.Status.PUBLISHED)
        self.review(tool, Post.Status.PUBLISHED)
        versions_url = reverse("admin-post-versions", kwargs={"post_id": source.pk})
        response = self.client.post(versions_url, {
            "title_en": source.title_en, "slug": source.slug,
            "related_posts": [{"target_post_id": tool.pk, "relation_type": "tool"}],
        }, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        pending = next(row for row in self.client.get(versions_url).data if not row["is_published"])
        self.assertEqual(pending["payload"]["related_posts"][0]["post"]["id"], tool.pk)
        self.assertEqual(pending["payload"]["related_posts"][0]["target_post_id"], tool.pk)
        self.assertEqual(self.client.get(self.detail_url("guides", source, public=True)).data["related_posts"], [])
        published = self.client.post(reverse("admin-post-version-publish", kwargs={"post_id": source.pk, "version_id": pending["id"]}), {}, format="json")
        self.assertEqual(published.status_code, 200, published.data)
        self.assertEqual(self.client.get(self.detail_url("guides", source, public=True)).data["related_posts"][0]["post"]["id"], tool.pk)
