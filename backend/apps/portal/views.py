# File Location: shivanyams/backend/apps/portal/views.py
# References:
#   shivanya-sdk v1.0.0 (branch sdk-v2)
#   shivanya-auth v1.0.0 (branch auth-v2)
#
# Repository Commit: 6d46cf2f9c13fe926ae3b7253f2bd349d49a05e9
# Both repositories are read-only references.
# Cleanup Status: Cleanup Pending
# Visitor grouping: admin-only merged identities and scoped history; UI/CSS: 0. Runtime pending.
# Cleanup Info: Automatic post newsletter delivery disabled; compact version reads retain the active working snapshot and publish can omit history. Full history and contact email retained. UI/CSS: 0. Runtime checks pending. Workflow publication refreshes active published ancestors in both endpoints, including former parents when a revision moves/removes a link and parents when a child is unpublished. Strict category direction; no pending parent version applied. Optional IndexNow notification after successful publication/status transitions and deletion, including old/new public paths and linked ancestors. UI/CSS: 0. Runtime verification pending. Quick Use post analytics source tracking; runtime checks pending. Public/admin database revision endpoints and private no-store public content responses; no migration or UI/CSS changes. Runtime tests pending. Django cleanup A: removed four unused imports, unused reaction post-id set and unused helpful-vote bindings; database calls, response and permissions retained. UI/SDK/CSS: 0. Runtime pending. Follow-up: removed the remaining unused comment post-id set reported by Ruff; query and response logic preserved. D2: 39 intentional DRF policy declarations retain identical values with scoped RUF012 annotations; review status membership set made immutable. UI/SDK/custom/CSS: 0. Runtime verification pending. E: preserve retryable email failure response and log only exception type, without message or credentials. UI/SDK/CSS: 0. Regression pending. F: Consolidate website path prefixes and Quick Use condition; preserve short-circuit evaluation, query and validation response. UI/SDK/custom/CSS: 0. Local verification pending. C: Share video HTTP URL pattern across listing and revision queries; retain PostgreSQL iregex. UI/SDK/custom/CSS: 0. New regression execution pending. D: Extract existing publication services unchanged; retain endpoint transactions and IndexNow calls. UI/SDK/custom/CSS: 0. Local runtime verification pending. E: shared publication query predicates or duplicate-query removal; UI/SDK/custom/CSS: 0; local runtime verification pending. F: eager-load read-only detail relations and nested metadata; query-count regression pending. UI/SDK/custom/CSS: 0. G: remove redundant read relation prefetch or batch FAQ helpful counts; UI/SDK/custom/CSS: 0; local verification pending. J: public thread depth batching and reaction/report annotations; UI/SDK/custom/CSS: 0; local verification pending. K: batch admin comment report rows and reporter snapshots; UI/SDK/custom/CSS: 0; local verification pending. L: reuse thread batching for selected moderation rows and deduplicate overlapping traversal; UI/SDK/custom/CSS: 0; local verification pending. N: isolate distinct viewer aggregation and add PostgreSQL plan comparison; UI/SDK/custom/CSS: 0; runtime verification pending. Security: align search visibility, validate search/contact inputs and prevent private search-history caching; runtime pending.

import hashlib
import logging
from datetime import timedelta
from urllib.parse import urlsplit, urlunsplit

from django.core import signing
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import (
    Count,
    Exists,
    F,
    Max,
    OuterRef,
    Prefetch,
    Q,
    Subquery,
    TextField,
    Value,
)
from django.db.models.functions import Cast, Coalesce, Greatest
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.utils.text import slugify
from django.views.decorators.gzip import gzip_page
from rest_framework import generics, permissions, status, viewsets
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .activity_tracking import browser_name, device_type, operating_system
from .admin_identity import (
    AdminIdentityDisplayMixin,
    annotate_post_authors,
    author_names,
    verified_author_name,
)
from .authentication import ShivanyaAuthNoCSRFAuthentication
from .client_ip import get_client_ip
from .comment_moderation import contains_abusive_language, validate_comment_content
from .content_versions import (
    baseline,
    pending_version,
    post_pair,
    publish_snapshot,
    same_snapshot,
    save_draft,
    version_label,
)
from .google_indexing import queue_google_indexing
from .google_indexing import snapshot as google_indexing_snapshot
from .indexnow import public_post_path, queue_indexnow
from .models import (
    Category,
    Comment,
    CommentReaction,
    CommentReport,
    ContactMessage,
    ExcludedTrafficEvent,
    ImportantLink,
    JobPost,
    JobPostFee,
    LanguageChoices,
    NewsletterSubscription,
    NewsletterSubscriptionEvent,
    OutboundLinkClick,
    Post,
    PostDate,
    PostFAQ,
    PostOrganizationType,
    PostQuestion,
    PostQuestionHelpfulVote,
    PostReaction,
    PostReport,
    PostShare,
    PostStatusHistory,
    PostVersion,
    PostView,
    PostVisitor,
    SavedPost,
    SearchHistory,
    ToolDetails,
    WebsiteView,
    WebsiteVisitor,
)
from .permissions import IsPortalAdmin, IsPortalIdentity
from .post_table_metadata import enrich_post_rows
from .public_content import public_post_filter, public_video_filter
from .serializers import (
    AdminPostListingSerializer,
    CategorySerializer,
    CommentSerializer,
    ImportantLinkSerializer,
    PostSerializer,
    PostWriteSerializer,
    RelatedPostSerializer,
)
from .statistics import PERIODS, statistics_payload
from .statistics_auth import auth_statistics
from .statistics_scope import tag_rows
from .traffic_classification import TrafficKind, classify_traffic
from .traffic_statistics import classified_traffic_details, traffic_totals
from .visitor_analytics import VisitorAnalytics, account_key, browser_key
from .workflow import (
    is_public_workflow_post,
    propagate_parent_publication,
    published_workflow_parent_ids,
)

PUBLIC_POST_STATUSES = (Post.Status.PUBLISHED,)
SUPPORTED_CONTENT_KINDS = {
    "jobs",
    "schemes",
    "examination",
    "exams",
    "admit-card",
    "admit-cards",
    "results",
    "articles",
    "articles-guides",
    "guides",
    "videos",
    "tools",
}


CONTENT_CATEGORY_SLUGS = {
    "admit-card": "admit-cards",
    # Keep the existing API endpoint names working while category slugs
    # move to their shorter canonical values.
    "examination": "exams",
    "articles": "guides",
    "articles-guides": "guides",
    "exams": "exams",
    "guides": "guides",
}


def get_content_category(kind):
    """Resolve a public URL kind to an active Category record."""
    if kind not in SUPPORTED_CONTENT_KINDS:
        raise NotFound("Unknown content category.")

    category_slug = CONTENT_CATEGORY_SLUGS.get(kind, kind)
    return get_object_or_404(Category, slug=category_slug, is_active=True)



def public_posts_for_kind(kind, *, compact=False, ssr_listing=False):
    category = get_content_category(kind)

    posts = Post.objects.filter(public_post_filter(), category=category)
    if category.slug == "videos":
        posts = posts.filter(public_video_filter())
    queryset = (
        posts.select_related(
            "category",
            "job_details",
            "scheme_details",
            "examination_details",
            "admit_card_details",
            "result_details",
            "article_guide_details",
            "video_details",
            "tool_details",
        )
        .prefetch_related(
            "important_links",
            Prefetch(
                "important_dates",
                queryset=PostDate.objects.order_by("sort_order", "id"),
            ),
        )
    )
    # Only the SSR projection drops the nested job structure. The browser
    # catalogue and full post responses continue to receive every field.
    if not (compact and ssr_listing):
        queryset = queryset.prefetch_related(
            "job_details__vacancy_breakdowns",
            Prefetch(
                "job_details__posts",
                queryset=JobPost.objects.order_by("sort_order", "id").prefetch_related(
                    Prefetch(
                        "fees",
                        queryset=JobPostFee.objects.order_by("sort_order", "id"),
                    )
                ),
            ),
            "job_details__posts__educations",
        )
    if compact:
        # Legacy 0.01 labels depend on publication history. Resolve existence
        # in the listing query, not twice per post during serialization.
        queryset = queryset.annotate(
            public_has_version_history=Exists(
                PostVersion.objects.filter(post_id=OuterRef("pk"), published_at__isnull=False)
            )
        )
        # Compact PostSerializer omits these bodies and related collections.
        # Keep dates, links, job metadata and the public workflow graph intact.
        return queryset.defer("body_en", "body_mr", "body_hi")

    return queryset.prefetch_related(
        "required_documents",
        "photo_requirements",
        "signature_requirements",
        "examination_details__groups__subjects",
        "examination_details__fees",
        Prefetch("faqs", queryset=PostFAQ.objects.filter(is_active=True).order_by("sort_order", "id")),
        Prefetch(
            "questions",
            queryset=PostQuestion.objects.filter(status=PostQuestion.Status.ACTIVE)
            .annotate(serialized_helpful_count=Count("helpful_votes")).order_by("answered_at", "id"),
        ),
        "resources",
    )


class SearchSuggestions(APIView):
    """Return search suggestions derived directly from published database content."""

    permission_classes = [permissions.AllowAny]  # noqa: RUF012 - DRF class policy
    authentication_classes = []  # noqa: RUF012 - Public, account-independent suggestions

    def get(self, request):
        query = str(request.query_params.get("q", "")).strip()[:100]
        if len(query) < 2:
            return Response({"suggestions": []})

        public_posts = (
            Post.objects.filter(
                public_post_filter(),
                category__is_active=True,
                category__slug__in=SUPPORTED_CONTENT_KINDS,
            )
            .filter(~Q(category__slug="videos") | public_video_filter())
            .annotate(meta_keywords_text=Cast("meta_keywords", output_field=TextField()))
        )
        # Independent EXISTS predicates avoid multiplying unrelated child rows
        # (FAQs × dates × documents × links × vacancy rows) before DISTINCT.
        matches = (
                Q(title_en__icontains=query)
                | Q(title_mr__icontains=query)
                | Q(title_hi__icontains=query)
                | Q(summary_en__icontains=query)
                | Q(summary_mr__icontains=query)
                | Q(summary_hi__icontains=query)
                | Q(body_en__icontains=query)
                | Q(body_mr__icontains=query)
                | Q(body_hi__icontains=query)
                | Q(slug__icontains=query)
                | Q(meta_keywords_text__icontains=query)
                | Q(meta_title_en__icontains=query)
                | Q(meta_title_mr__icontains=query)
                | Q(meta_title_hi__icontains=query)
                | Q(meta_description_en__icontains=query)
                | Q(meta_description_mr__icontains=query)
                | Q(meta_description_hi__icontains=query)
                | Q(location__icontains=query)
                | Q(state__icontains=query)
                | Q(category__name_en__icontains=query)
                | Q(category__name_mr__icontains=query)
                | Q(category__name_hi__icontains=query)
                | Q(job_details__department__icontains=query)
                | Q(job_details__designation__icontains=query)
                | Q(job_details__post_details__icontains=query)
                | Q(job_details__advertisement_no__icontains=query)
                | Q(job_details__educational_qualification__icontains=query)
                | Q(job_details__age_limit_note_en__icontains=query)
                | Q(job_details__age_limit_note_mr__icontains=query)
                | Q(job_details__age_limit_note_hi__icontains=query)
                | Q(job_details__application_fee__icontains=query)
                | Q(job_details__selection_process__icontains=query)
                | Q(job_details__exam_pattern__icontains=query)
                | Q(job_details__syllabus__icontains=query)
                | Q(job_details__physical_test_details__icontains=query)
                | Q(job_details__interview_details__icontains=query)
                | Q(scheme_details__beneficiaries__icontains=query)
                | Q(scheme_details__eligibility__icontains=query)
                | Q(scheme_details__benefits__icontains=query)
                | Q(scheme_details__required_documents__icontains=query)
                | Q(examination_details__exam_name__icontains=query)
                | Q(examination_details__conducting_authority__icontains=query)
                | Q(examination_details__exam_pattern__icontains=query)
                | Q(examination_details__syllabus__icontains=query)
                | Q(examination_details__instructions__icontains=query)
                | Q(admit_card_details__issuing_authority__icontains=query)
                | Q(admit_card_details__exam_name__icontains=query)
                | Q(admit_card_details__required_credentials__icontains=query)
                | Q(admit_card_details__download_instructions__icontains=query)
                | Q(admit_card_details__important_instructions__icontains=query)
                | Q(result_details__examination_name__icontains=query)
                | Q(result_details__instructions__icontains=query)
                | Q(article_guide_details__source_name__icontains=query)
                | Q(tool_details__instructions_en__icontains=query)
                | Q(tool_details__instructions_mr__icontains=query)
                | Q(tool_details__instructions_hi__icontains=query)
        )
        matches |= Q(Exists(Post.objects.filter(pk=OuterRef("pk")).filter(
                Q(job_details__posts__post_name_en__icontains=query)
                | Q(job_details__posts__post_name_mr__icontains=query)
                | Q(job_details__posts__post_name_hi__icontains=query)
                | Q(job_details__posts__department_en__icontains=query)
                | Q(job_details__posts__department_mr__icontains=query)
                | Q(job_details__posts__department_hi__icontains=query)
                | Q(job_details__posts__educational_qualification_en__icontains=query)
                | Q(job_details__posts__educational_qualification_mr__icontains=query)
                | Q(job_details__posts__educational_qualification_hi__icontains=query)
        )))
        matches |= Q(Exists(Post.objects.filter(pk=OuterRef("pk")).filter(
                Q(faqs__question_en__icontains=query)
                | Q(faqs__question_mr__icontains=query)
                | Q(faqs__question_hi__icontains=query)
                | Q(faqs__answer_en__icontains=query)
                | Q(faqs__answer_mr__icontains=query)
                | Q(faqs__answer_hi__icontains=query)
        )))
        matches |= Q(Exists(Post.objects.filter(pk=OuterRef("pk")).filter(
                Q(important_dates__label_en__icontains=query)
                | Q(important_dates__label_mr__icontains=query)
                | Q(important_dates__label_hi__icontains=query)
        )))
        matches |= Q(Exists(Post.objects.filter(pk=OuterRef("pk")).filter(
                Q(required_documents__name_en__icontains=query)
                | Q(required_documents__name_mr__icontains=query)
                | Q(required_documents__name_hi__icontains=query)
                | Q(required_documents__description_en__icontains=query)
                | Q(required_documents__description_mr__icontains=query)
                | Q(required_documents__description_hi__icontains=query)
                | Q(required_documents__instructions_en__icontains=query)
                | Q(required_documents__instructions_mr__icontains=query)
                | Q(required_documents__instructions_hi__icontains=query)
        )))
        matches |= Q(Exists(Post.objects.filter(pk=OuterRef("pk")).filter(
                Q(photo_requirements__photo_size__icontains=query)
                | Q(photo_requirements__photo_background__icontains=query)
                | Q(photo_requirements__other_specifications__icontains=query)
                | Q(photo_requirements__instructions_en__icontains=query)
                | Q(photo_requirements__instructions_mr__icontains=query)
                | Q(photo_requirements__instructions_hi__icontains=query)
        )))
        matches |= Q(Exists(Post.objects.filter(pk=OuterRef("pk")).filter(
                Q(signature_requirements__signature_format__icontains=query)
                | Q(signature_requirements__signature_size__icontains=query)
                | Q(signature_requirements__other_specifications__icontains=query)
                | Q(signature_requirements__instructions_en__icontains=query)
                | Q(signature_requirements__instructions_mr__icontains=query)
                | Q(signature_requirements__instructions_hi__icontains=query)
        )))
        matches |= Q(Exists(Post.objects.filter(pk=OuterRef("pk")).filter(
                Q(important_links__name_en__icontains=query)
                | Q(important_links__name_mr__icontains=query)
                | Q(important_links__name_hi__icontains=query)
                | Q(important_links__action_text_en__icontains=query)
                | Q(important_links__action_text_mr__icontains=query)
                | Q(important_links__action_text_hi__icontains=query)
        )))
        matching_posts = (
            public_posts.filter(matches)
            .select_related("category", "job_details")
            .only("title_en", "title_mr", "title_hi", "meta_keywords", "category__name_en",
                  "job_details__department", "job_details__designation", "published_at")
            .order_by("-published_at", "-id")[:60]
        )

        normalized = query.casefold()
        suggestions = []
        seen = set()

        def add(value):
            label = str(value or "").strip()
            key = " ".join(label.casefold().split())
            if not label or key == normalized or key in seen:
                return
            seen.add(key)
            suggestions.append(label)

        # Titles and tags are the most useful complete search phrases.
        for post in matching_posts:
            add(post.title_en)
            add(post.title_mr)
            add(post.title_hi)
            keywords = post.meta_keywords if isinstance(post.meta_keywords, list) else []
            for keyword in keywords:
                if isinstance(keyword, str) and normalized in keyword.casefold():
                    add(keyword)
            add(post.category.name_en if post.category_id else "")
            job_details = getattr(post, "job_details", None)
            if job_details:
                add(job_details.department)
                add(job_details.designation)

            if len(suggestions) >= 10:
                break

        return Response({"suggestions": suggestions[:8]})


class SearchHistoryView(APIView):
    """Read, save and delete the current user's recent search phrases."""

    permission_classes = [IsPortalIdentity]  # noqa: RUF012 - DRF class policy

    def get(self, request):
        rows = SearchHistory.objects.filter(
            user_auth_id=str(request.user.id)
        ).order_by("-updated_at", "-id")[:5]
        response = Response([
            {"id": row.id, "query": row.query, "updated_at": row.updated_at}
            for row in rows
        ])
        response["Cache-Control"] = "private, no-store, max-age=0"
        return response

    def post(self, request):
        if not isinstance(request.data, dict):
            raise ValidationError({"query": "A search phrase is required."})
        query = request.data.get("query", "")
        if not isinstance(query, str) or "\x00" in query:
            raise ValidationError({"query": "A valid search phrase is required."})
        query = query.strip()
        if not query:
            raise ValidationError({"query": "A search phrase is required."})
        if len(query) > 200:
            raise ValidationError({"query": "Search phrases must be 200 characters or fewer."})

        normalized = " ".join(query.casefold().split())
        if len(normalized) > 200:
            raise ValidationError({"query": "Normalized search phrases must be 200 characters or fewer."})
        user_auth_id = str(request.user.id)
        row, _ = SearchHistory.objects.update_or_create(
            user_auth_id=user_auth_id,
            normalized_query=normalized,
            defaults={"query": query, "updated_at": timezone.now()},
        )
        older_ids = list(
            SearchHistory.objects.filter(user_auth_id=user_auth_id)
            .exclude(pk=row.pk)
            .order_by("-updated_at", "-id")
            .values_list("id", flat=True)[4:]
        )
        if older_ids:
            SearchHistory.objects.filter(id__in=older_ids, user_auth_id=user_auth_id).delete()
        return Response({"id": row.id, "query": row.query}, status=status.HTTP_200_OK)

    def delete(self, request):
        history_id = request.query_params.get("id")
        if (
            not history_id
            or not history_id.isascii()
            or not history_id.isdecimal()
            or len(history_id) > 19
            or not 0 < int(history_id) <= 9223372036854775807
        ):
            raise ValidationError({"id": "A valid search history ID is required."})
        deleted, _ = SearchHistory.objects.filter(
            id=history_id,
            user_auth_id=str(request.user.id),
        ).delete()
        if not deleted:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)

class Categories(generics.ListAPIView):
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]  # noqa: RUF012 - DRF class policy
    pagination_class = None

    def get_queryset(self):
        return Category.objects.filter(is_active=True).order_by(
            "sort_order", "name_en"
        )


class ImportantLinks(generics.ListAPIView):
    serializer_class = ImportantLinkSerializer
    permission_classes = [permissions.AllowAny]  # noqa: RUF012 - DRF class policy
    pagination_class = None
    authentication_classes = []  # noqa: RUF012 - DRF class policy

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        response["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        return response

    def get_queryset(self):
        return ImportantLink.objects.filter(active=True).annotate(click_count=Count("click_events")).order_by(
            "sort_order", "name_en"
        )


ATTRIBUTION_KEYS = ("utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id", "utm_source_platform", "utm_creative_format", "utm_marketing_tactic")


def clean_analytics_url(value):
    if not isinstance(value, str) or len(value) > 8192:
        return ""
    try:
        url = urlsplit(value)
        if url.scheme not in ("http", "https") or not url.hostname or url.username or url.password:
            return ""
        return urlunsplit((url.scheme, url.netloc, url.path, "", ""))[:1000]
    except ValueError:
        return ""


def clean_attribution(value):
    if not isinstance(value, dict):
        return {}
    result = {key: value[key].strip()[:200] for key in ATTRIBUTION_KEYS
              if isinstance(value.get(key), str) and value[key].strip()}
    landing_referrer = clean_analytics_url(value.get("landing_referrer"))
    if landing_referrer:
        result["landing_referrer"] = landing_referrer
    return result


class TrackOutboundLink(APIView):
    permission_classes = [permissions.AllowAny]  # noqa: RUF012 - DRF class policy

    def post(self, request):
        target = clean_analytics_url(request.data.get("target_url"))
        source = request.data.get("source_path", "")
        if not target or not isinstance(source, str) or not source.startswith("/") or source.startswith(("//", "/admin", "/api/")) or len(source) > 1000:
            raise ValidationError({"detail": "Invalid outbound link or source path."})
        useful_link = None
        link_id = request.data.get("useful_link_id")
        if isinstance(link_id, int) and not isinstance(link_id, bool) and link_id > 0:
            candidate = ImportantLink.objects.filter(pk=link_id, active=True).first()
            if candidate and clean_analytics_url(candidate.url) == target:
                useful_link = candidate
        OutboundLinkClick.objects.create(
            useful_link=useful_link, target_url=target, source_path=source.split("?")[0].split("#")[0],
            ip_address=get_client_ip(request),
            attribution=clean_attribution(request.data.get("attribution")),
        )
        return Response({"tracked": True}, status=status.HTTP_201_CREATED)


def _revision_rows(digest, queryset):
    for row in queryset.iterator(chunk_size=1000):
        digest.update(repr(row).encode("utf-8"))
        digest.update(b"\n")


def _revision_response(payload):
    response = Response(payload)
    response["Cache-Control"] = "private, no-store, max-age=0"
    return response


class PublicContentRevision(APIView):
    """Small database-backed change signal; no draft or private question data."""
    authentication_classes = []  # noqa: RUF012 - DRF class policy
    permission_classes = [permissions.AllowAny]  # noqa: RUF012 - DRF class policy

    def get(self, request):
        posts = Post.objects.filter(
            public_post_filter(),
            ~Q(category__slug="videos") | public_video_filter(),
            category__is_active=True,
        )
        # Optional lightweight signal scoped to a single public post.
        kind = request.query_params.get("kind")
        slug = request.query_params.get("slug")
        if kind is not None or slug is not None:
            if kind not in SUPPORTED_CONTENT_KINDS or not slug or len(slug) > 300:
                raise ValidationError("A valid content kind and slug are required.")
            category_slug = CONTENT_CATEGORY_SLUGS.get(kind, kind)
            selected = posts.filter(category__slug=category_slug, slug=slug)
            digest = hashlib.sha256()
            _revision_rows(digest, selected.order_by("pk").values_list(
                "pk", "updated_at", "published_at", "video_details__updated_at",
            ))
            _revision_rows(digest, PostQuestion.objects.filter(
                post_id__in=selected.values("pk"), status=PostQuestion.Status.ACTIVE,
                answer_visibility=PostQuestion.AnswerVisibility.PUBLIC,
            ).exclude(answer="").exclude(question="").order_by("pk").values_list("pk", "updated_at"))
            return _revision_response({"post_revision": digest.hexdigest()})
        content = hashlib.sha256()
        views = hashlib.sha256()
        _revision_rows(content, Category.objects.filter(is_active=True).order_by("pk").values_list("pk", "slug", "updated_at"))
        view_counts = {}
        rows = posts.order_by("pk").values_list(
            "pk", "category_id", "updated_at", "published_at", "video_details__updated_at", "views_count",
        )
        for row in rows.iterator(chunk_size=1000):
            content.update((repr(row[:-1]) + "\n").encode("utf-8"))
            views.update((repr((row[0], row[-1])) + "\n").encode("utf-8"))
            view_counts[str(row[0])] = row[-1]
        _revision_rows(content, PostQuestion.objects.filter(
            post_id__in=posts.values("pk"), status=PostQuestion.Status.ACTIVE,
            answer_visibility=PostQuestion.AnswerVisibility.PUBLIC,
        ).exclude(answer="").exclude(question="").order_by("pk").values_list("pk", "post_id", "updated_at"))
        view_revision = views.hexdigest()
        result = {"revision": content.hexdigest(), "views_revision": view_revision}
        if request.query_params.get("views_revision") != view_revision:
            result["view_counts"] = view_counts
        return _revision_response(result)


class AdminContentRevision(APIView):
    """Detect canonical rows, draft revisions and counters without serializing posts."""
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def get(self, request):
        digest = hashlib.sha256()
        _revision_rows(digest, Category.objects.order_by("pk").values_list("pk", "slug", "updated_at", "is_active"))
        _revision_rows(digest, Post.objects.order_by("pk").values_list(
            "pk", "category_id", "updated_at", "published_at", "status", "is_active",
            "views_count", "unique_visitors_count", "likes_count", "dislikes_count",
            "comments_count", "saves_count", "shares_count",
        ))
        _revision_rows(digest, PostVersion.objects.order_by("pk").values_list(
            "pk", "post_id", "version_number", "updated_at", "is_published",
        ))
        return _revision_response({"revision": digest.hexdigest()})


class CompactPublicPagination(PageNumberPagination):
    """Bounded opt-in batching for anonymous compact catalogue consumers."""
    page_size_query_param = "page_size"
    max_page_size = 50

    def get_page_size(self, request):
        if request.query_params.get("compact") == "1" and not request.user.is_authenticated:
            return super().get_page_size(request)
        return self.page_size


class PublicContent(viewsets.ReadOnlyModelViewSet):
    pagination_class = CompactPublicPagination
    serializer_class = PostSerializer
    permission_classes = [permissions.AllowAny]  # noqa: RUF012 - DRF class policy
    lookup_field = "slug"
    lookup_url_kwarg = "slug"

    def _is_compact_public_listing(self):
        return (
            self.action == "list"
            and self.request.query_params.get("compact") == "1"
            and not self.request.user.is_authenticated
        )

    def _is_ssr_public_listing(self):
        return self._is_compact_public_listing() and self.request.query_params.get("ssr") == "1"

    def list(self, request, *args, **kwargs):
        # Negotiate compression only for explicitly opted-in anonymous compact
        # listings; preserve ordinary, authenticated and SSR response paths.
        if (
            self._is_compact_public_listing()
            and not self._is_ssr_public_listing()
            and request.query_params.get("wire") == "gzip"
        ):
            return self._compressed_list(request, *args, **kwargs)
        return super().list(request, *args, **kwargs)

    @method_decorator(gzip_page)
    def _compressed_list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    def get_queryset(self):
        return public_posts_for_kind(
            self.kwargs["kind"],
            compact=self._is_compact_public_listing(),
            ssr_listing=self._is_ssr_public_listing(),
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        # Use the same predicates for query loading and response projection.
        context["compact_public_listing"] = self._is_compact_public_listing()
        context["ssr_public_listing"] = self._is_ssr_public_listing()
        return context

    def retrieve(self, request, *args, **kwargs):
        from .public_attribution import public_attribution
        instance = self.get_object()
        data = self.get_serializer(instance).data
        data["editorial_attribution"] = public_attribution(instance)
        return Response(data)

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        # FAQ serialization may depend on the authenticated viewer.
        response["Cache-Control"] = "private, no-store, max-age=0"
        return response


class AdminSlugAvailability(APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def get(self, request):
        slug = str(request.query_params.get("slug", "")).strip()
        exclude_slug = str(request.query_params.get("exclude_slug", "")).strip()

        if not slug:
            return Response({"available": False}, status=status.HTTP_400_BAD_REQUEST)

        queryset = Post.objects.filter(slug=slug)
        if exclude_slug:
            queryset = queryset.exclude(slug=exclude_slug)

        if not queryset.exists():
            return Response({"available": True, "suggested_slug": slug})

        # Suggest the first globally unused numeric suffix (example: title-2).
        base_slug = slugify(slug)[:270].rstrip("-") or "post"
        suffix = 2
        suggested_slug = f"{base_slug}-{suffix}"
        while Post.objects.filter(slug=suggested_slug).exclude(slug=exclude_slug).exists():
            suffix += 1
            suggested_slug = f"{base_slug}-{suffix}"

        return Response({
            "available": False,
            "suggested_slug": suggested_slug,
        })


class AdminTags(APIView):
    """Manage shared SEO tags across every portal content type."""

    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy
    UPDATE_BATCH_SIZE = 500

    @staticmethod
    def get_tag_rows():
        return tag_rows()

    @staticmethod
    def bulk_update_tag_batch(posts):
        if posts:
            Post.objects.bulk_update(
                posts,
                fields=["meta_keywords", "updated_at"],
                batch_size=AdminTags.UPDATE_BATCH_SIZE,
            )
            posts.clear()

    def get(self, request):
        return Response(self.get_tag_rows())

    def patch(self, request):
        old_name = str(request.data.get("old_name", "")).strip()
        new_name = str(request.data.get("new_name", "")).strip()
        if not old_name or not new_name:
            raise ValidationError({"detail": "Both the current and new tag names are required."})
        if len(new_name) > 100:
            raise ValidationError({"new_name": "Tag names must be 100 characters or fewer."})
        if old_name.casefold() == new_name.casefold() and old_name == new_name:
            return Response({"detail": "No changes were made."})

        old_key = old_name.casefold()
        updated_posts = []
        with transaction.atomic():
            posts = Post.objects.select_for_update().only("id", "meta_keywords", "updated_at")
            for post in posts.iterator(chunk_size=self.UPDATE_BATCH_SIZE):
                keywords = post.meta_keywords if isinstance(post.meta_keywords, list) else []
                if not any(isinstance(tag, str) and tag.strip().casefold() == old_key for tag in keywords):
                    continue

                updated, seen = [], set()
                for tag in keywords:
                    value = new_name if isinstance(tag, str) and tag.strip().casefold() == old_key else tag
                    key = value.strip().casefold() if isinstance(value, str) else None
                    if key and key not in seen:
                        updated.append(value.strip())
                        seen.add(key)
                    elif not key:
                        updated.append(value)

                post.meta_keywords = updated
                post.updated_at = timezone.now()
                updated_posts.append(post)
                if len(updated_posts) >= self.UPDATE_BATCH_SIZE:
                    self.bulk_update_tag_batch(updated_posts)

            self.bulk_update_tag_batch(updated_posts)

        return Response({"tags": self.get_tag_rows()})

    def delete(self, request):
        name = str(request.data.get("name", "")).strip()
        if not name:
            raise ValidationError({"name": "A tag name is required."})

        name_key = name.casefold()
        updated_posts = []
        with transaction.atomic():
            posts = Post.objects.select_for_update().only("id", "meta_keywords", "updated_at")
            for post in posts.iterator(chunk_size=self.UPDATE_BATCH_SIZE):
                keywords = post.meta_keywords if isinstance(post.meta_keywords, list) else []
                updated = [
                    tag for tag in keywords
                    if not (isinstance(tag, str) and tag.strip().casefold() == name_key)
                ]
                if updated == keywords:
                    continue

                post.meta_keywords = updated
                post.updated_at = timezone.now()
                updated_posts.append(post)
                if len(updated_posts) >= self.UPDATE_BATCH_SIZE:
                    self.bulk_update_tag_batch(updated_posts)

            self.bulk_update_tag_batch(updated_posts)

        return Response({"tags": self.get_tag_rows()})


def annotate_admin_post_rows(queryset):
    latest_published_number = PostVersion.objects.filter(
        post_id=OuterRef(OuterRef("pk")), is_published=True
    ).order_by("-version_number").values("version_number")[:1]
    latest_post_version_number = PostVersion.objects.filter(
        post_id=OuterRef("pk")
    ).order_by("-version_number").values("version_number")[:1]
    latest_content_version = PostVersion.objects.filter(post_id=OuterRef("pk")).order_by("-version_number")
    latest_post_version_updated_at = PostVersion.objects.filter(
        post_id=OuterRef("pk")
    ).order_by("-version_number").values("updated_at")[:1]
    latest_published_for_post = PostVersion.objects.filter(
        post_id=OuterRef("pk"), is_published=True
    ).order_by("-version_number").values("version_number")[:1]
    active_unpublished_revision = PostVersion.objects.filter(
        post_id=OuterRef("pk"),
        is_published=False,
        version_number__gt=Subquery(latest_published_number),
    )

    # Keep the distinct viewer aggregate independent of the wide post/detail
    # joins so PostgreSQL does not group every selected metadata column.
    distinct_viewers = (
        PostView.objects.filter(post_id=OuterRef("pk")).exclude(auth_user_id="")
        .order_by().values("post_id")
        .annotate(total=Count("auth_user_id", distinct=True)).values("total")
    )
    return queryset.annotate(
        has_unpublished_changes=Exists(active_unpublished_revision),
        latest_version_number=Subquery(latest_post_version_number),
        latest_content_major=Subquery(latest_content_version.values("content_major")[:1]),
        latest_content_minor=Subquery(latest_content_version.values("content_minor")[:1]),
        latest_version_updated_at=Subquery(latest_post_version_updated_at),
        published_version_number=Subquery(latest_published_for_post),
        users_count=Coalesce(Subquery(distinct_viewers), Value(0)),
    )


class AdminPostListing(APIView):
    """Compact cross-category dashboard rows; no nested content serialization."""

    permission_classes = (IsPortalAdmin,)

    def get(self, request):
        if request.query_params.get("library") == "1":
            rows = Post.objects.filter(category__is_active=True, category__slug__in=SUPPORTED_CONTENT_KINDS).values(
                "id", "slug", "title_en", "category__slug", "status", "is_active", "published_at", "featured_image_url", "tool_details__tool_key",
            ).order_by("pk")
            response = Response(list(rows))
            response["Cache-Control"] = "private, no-store"
            return response
        posts = annotate_post_authors(annotate_admin_post_rows(
            Post.objects.filter(category__is_active=True, category__slug__in=(
                "jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools",
            ))
        )).select_related("category").only(
            "id", "slug", "title_en", "title_mr", "category", "status",
            "published_at", "created_at", "updated_at", "views_count",
            "unique_visitors_count", "is_active", "author_label", "owner_auth_id", "content_major", "content_minor",
        ).order_by("-published_at", "-created_at", "-pk")
        posts = list(posts)
        rows = AdminPostListingSerializer(posts, many=True).data
        for row, post in zip(rows, posts, strict=True):
            row["author_label"] = post.resolved_owner
            row["revision_author_label"] = post.resolved_owner if post.resolved_revision_id in (None, post.owner_auth_id) else post.resolved_revision_author
            row["publisher_label"] = post.resolved_owner if post.resolved_publisher_id == post.owner_auth_id else post.resolved_publisher
            row["is_own"] = post.owner_auth_id == str(request.user.id)
        enrich_post_rows(rows)
        response = Response(rows)
        response["Cache-Control"] = "private, no-store"
        return response


class AdminContent(viewsets.ModelViewSet):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy
    lookup_field = "slug"
    lookup_url_kwarg = "slug"

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["include_unpublished_relations"] = True
        return context

    def get_serializer_class(self):
        if self.action in ("list", "retrieve"):
            return PostSerializer
        return PostWriteSerializer


    def get_queryset(self):
        category = get_content_category(self.kwargs["kind"])

        posts = (
            annotate_admin_post_rows(Post.objects.filter(category=category))
            .select_related(
                "category",
                "job_details",
            )
            .prefetch_related(
                "important_links",
                "required_documents",
                Prefetch(
                    "important_dates",
                    queryset=PostDate.objects.order_by("sort_order", "id"),
                ),
                "resources",
                "job_details__vacancy_breakdowns",
                Prefetch(
                    "job_details__posts",
                    queryset=JobPost.objects.order_by("sort_order", "id").prefetch_related(
                        Prefetch(
                            "fees",
                            queryset=JobPostFee.objects.order_by("sort_order", "id"),
                        )
                    ),
                ),
            )
            .order_by("-published_at", "-created_at", "-pk")
        )
        if self.action in ("list", "retrieve"):
            posts = posts.select_related(
                "scheme_details",
                "examination_details",
                "admit_card_details",
                "result_details",
                "article_guide_details",
                "video_details",
                "tool_details",
            ).prefetch_related(
                "photo_requirements",
                "signature_requirements",
                "job_details__posts__educations",
                "examination_details__groups__subjects",
                "examination_details__fees",
                "faqs",
                Prefetch("questions", queryset=PostQuestion.objects.annotate(
                    serialized_helpful_count=Count("helpful_votes"),
                )),
            )
        else:
            posts = posts.prefetch_related("outgoing_relations__target_post")
        return posts


    def perform_create(self, serializer):
        category = get_content_category(self.kwargs["kind"])
        serializer.save(
            category=category,
            owner_auth_id=str(self.request.user.id),
            author_label=verified_author_name(self.request.user, "Admin"),
            status=Post.Status.DRAFT,
            published_at=None,
            published_by_auth_id="",
        )


    def perform_update(self, serializer):
        with transaction.atomic():
            previous_path = public_post_path(serializer.instance)
            previous_google = google_indexing_snapshot(serializer.instance)
            previous_parents = published_workflow_parent_ids(serializer.instance) if is_public_workflow_post(serializer.instance) else set()
            locked = get_object_or_404(Post.objects.select_for_update(), pk=serializer.instance.pk)
            serializer.instance = locked
            actor = str(self.request.user.id)
            before = PostWriteSerializer(locked).data
            old_major = post_pair(locked)[0]
            if locked.status == Post.Status.PUBLISHED:
                baseline(locked, before, actor)
            post = serializer.save()
            snapshot = PostWriteSerializer(post).data
            if post.status == Post.Status.PUBLISHED:
                if not same_snapshot(before, snapshot):
                    publish_snapshot(post, snapshot, actor, timezone.now(), previous_major=old_major)
            else:
                save_draft(post, snapshot, actor)
            current_parents = published_workflow_parent_ids(post) if is_public_workflow_post(post) else set()
            queue_indexnow(post, previous_path, previous_parents | current_parents)
            queue_google_indexing(post, previous_google)

    def perform_destroy(self, instance):
        previous_path = public_post_path(instance)
        previous_google = google_indexing_snapshot(instance)
        parents = published_workflow_parent_ids(instance) if is_public_workflow_post(instance) else set()
        with transaction.atomic():
            instance.delete()
            queue_indexnow(instance, previous_path, parents, removed=True)
            queue_google_indexing(instance, previous_google, removed=True)


class AdminSelectedPostDelete(APIView):
    """Delete the exact selected ID using the existing admin deletion workflow."""
    permission_classes = (IsPortalAdmin,)

    def delete(self, request, post_id):
        with transaction.atomic():
            post = get_object_or_404(Post.objects.select_for_update(), pk=post_id)
            AdminContent().perform_destroy(post)
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminBulkPostActivity(APIView):
    """Change visibility without editing content, versions or publication status."""
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def post(self, request):
        ids = request.data.get("ids")
        active = request.data.get("is_active")
        if type(active) is not bool or not isinstance(ids, list) or not ids or len(ids) > 10000:
            raise ValidationError({"detail": "Select 1–10000 posts and provide a boolean activity value."})
        if any(type(value) is not int or value <= 0 for value in ids):
            raise ValidationError({"detail": "Invalid post ID."})
        ids = set(ids)
        with transaction.atomic():
            posts = list(Post.objects.select_for_update().select_related("category").filter(pk__in=ids).order_by("pk"))
            if len(posts) != len(ids):
                raise ValidationError({"detail": "Some selected posts no longer exist. Refresh and try again."})
            changed = 0
            for post in posts:
                if post.is_active == active:
                    continue
                previous_path = public_post_path(post)
                previous_google = google_indexing_snapshot(post)
                parents = published_workflow_parent_ids(post) if is_public_workflow_post(post) else set()
                post.is_active = active
                post.save(update_fields=["is_active", "updated_at"])
                if is_public_workflow_post(post):
                    parents |= published_workflow_parent_ids(post)
                queue_indexnow(post, previous_path, parents)
                queue_google_indexing(post, previous_google)
                changed += 1
        return Response({"updated": changed, "selected": len(ids), "is_active": active})


class AdminPostVersions(APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def get(self, request, post_id):
        post = get_object_or_404(Post, pk=post_id)
        compact = request.query_params.get("compact") == "1"
        queryset = post.versions.all()
        versions = list(queryset.defer("payload") if compact else queryset)
        published_number = max((item.version_number for item in versions if item.is_published), default=0)
        pending = max((item for item in versions if not item.is_published and item.version_number > published_number), key=lambda item: item.version_number, default=None)
        payload_versions = [pending] if compact and pending else ([] if compact else versions)
        # Saved drafts use target_post objects; pending revisions use target_post_id.
        # Resolve public relation targets for the editor and preview without modifying stored snapshots.
        def target_id(relation):
            value = relation.get("target_post_id") or (relation.get("target_post") or relation.get("post") or {}).get("id")
            try:
                return int(value) if value is not None and str(value).isdigit() and int(value) > 0 else None
            except (TypeError, ValueError):
                return None

        target_ids = {
            target_id(relation)
            for version in payload_versions
            for relation in (version.payload.get("related_posts") or [])
        }
        existing_ids = set(Post.objects.filter(pk__in=target_ids).values_list("pk", flat=True)) if target_ids else set()
        targets = {
            target.pk: RelatedPostSerializer(target, context={"request": request}).data
            for target in Post.objects.filter(public_post_filter(), pk__in=target_ids, category__is_active=True).select_related("category", "tool_details", "video_details")
        }

        def preview_payload(payload):
            if "related_posts" not in payload:
                return payload
            return {**payload, "related_posts": [
                {**relation, "post": targets.get(target_id(relation)),
                 "target_missing": target_id(relation) is not None and target_id(relation) not in existing_ids}
                for relation in (payload.get("related_posts") or [])
            ]}

        names = author_names({identity: "" for x in versions for identity in (x.created_by_auth_id, x.published_by_auth_id)}) if not compact else {}
        return Response([{"id": x.id, "version_number": x.version_number, "content_version": version_label(x), "is_published": x.is_published,
            "created_at": x.created_at, "created_by_auth_id": x.created_by_auth_id,
            "base_version_number": x.base_version_number,
            **({"author_label": names.get(x.created_by_auth_id, "Unknown"), "publisher_label": names.get(x.published_by_auth_id, "Unknown") if x.published_by_auth_id else None} if not compact else {}),
            "published_at": x.published_at, "published_by_auth_id": x.published_by_auth_id,
            **({"payload": preview_payload(x.payload)} if not compact or x is pending else {})}
            for x in versions])

    def post(self, request, post_id):
        with transaction.atomic():
            post = get_object_or_404(Post.objects.select_for_update(), pk=post_id)
            payload = request.data
            if not isinstance(payload, dict):
                raise ValidationError({"detail": "A valid post payload is required."})
            actor = str(request.user.id)
            expected = request.headers.get("If-Revision")
            if expected is not None:
                latest = post.versions.order_by("-version_number").first()
                if expected != str(latest.version_number if latest else 0):
                    raise ValidationError({"detail": "The saved revision changed. Reload before saving."})
            if post.status == Post.Status.PUBLISHED and post.published_at:
                canonical = dict(PostWriteSerializer(post).data)
                baseline(post, canonical, actor)
                pending = pending_version(post)
                snapshot = dict(pending.payload if pending else canonical)
                snapshot.update(payload)
                snapshot = {key: value for key, value in snapshot.items() if not (key.endswith("_details") and value is None)}
                validator = PostWriteSerializer(instance=post, data=snapshot)
                validator.is_valid(raise_exception=True)
            else:
                validator = PostWriteSerializer(instance=post, data=payload)
                validator.is_valid(raise_exception=True)
                post = validator.save()
                snapshot = PostWriteSerializer(post, context={"request": request}).data
            version = save_draft(post, snapshot, actor)
        return Response({
            "id": version.id, "version_number": version.version_number, "content_version": version_label(version),
            "is_published": version.is_published, "created_at": version.created_at,
            "versions": self.get(request, post_id).data,
        }, status=status.HTTP_200_OK)


class AdminPostVersionRestore(APIView):
    """Restore an exact historical snapshot as a new private revision, never directly live."""
    permission_classes = (IsPortalAdmin,)

    @transaction.atomic
    def post(self, request, post_id, version_id):
        post = get_object_or_404(Post.objects.select_for_update(), pk=post_id)
        source = get_object_or_404(PostVersion, pk=version_id, post=post)
        if post.status != Post.Status.PUBLISHED or not post.published_at:
            raise ValidationError({"detail": "Restore is available for published posts only."})
        latest = post.versions.order_by("-version_number").first()
        if not isinstance(request.data, dict) or set(request.data) != {"expected_version_number"} or type(request.data["expected_version_number"]) is not int or request.data["expected_version_number"] != latest.version_number:
            raise ValidationError({"detail": "Version history changed. Reload before restoring."})
        snapshot = {key: value for key, value in source.payload.items() if not (key.endswith("_details") and value is None)}
        if snapshot.get("slug", post.slug) != post.slug:
            raise ValidationError({"detail": "Historical slug differs. Restore through a reviewed edit instead."})
        canonical = dict(PostWriteSerializer(post).data)
        canonical.update(snapshot)
        canonical = {key: value for key, value in canonical.items() if not (key.endswith("_details") and value is None)}
        validator = PostWriteSerializer(instance=post, data=canonical)
        validator.is_valid(raise_exception=True)
        version = save_draft(post, canonical, str(request.user.id), new_version=True)
        return Response({"id": version.pk, "content_version": version_label(version), "version_number": version.version_number})


class AdminPostVersionPublish(APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def post(self, request, post_id, version_id):
        with transaction.atomic():
            post = get_object_or_404(Post.objects.select_for_update(), pk=post_id)
            version = get_object_or_404(PostVersion, pk=version_id, post=post)
            if version.is_published:
                raise ValidationError({"detail": "This version is already published."})
            latest_published = post.versions.filter(is_published=True).order_by("-version_number").first()
            if (latest_published and version.version_number < latest_published.version_number
                    and version.content_major == latest_published.content_major
                    and version.content_minor == latest_published.content_minor
                    and version.created_by_auth_id == latest_published.created_by_auth_id
                    and same_snapshot(version.payload, latest_published.payload)):
                result = {"status": post.status, "published_version": latest_published.version_number, "content_version": version_label(latest_published)}
                if request.query_params.get("compact") != "1":
                    result["versions"] = AdminPostVersions().get(request, post_id).data
                return Response(result)
            published_number = latest_published.version_number if latest_published else 0
            latest_pending = post.versions.filter(
                is_published=False, version_number__gt=published_number
            ).order_by("-version_number").first()
            if version.version_number <= published_number or not latest_pending or latest_pending.pk != version.pk:
                raise ValidationError({"detail": "This version is no longer the active unpublished revision."})
            previous_path = public_post_path(post)
            previous_google = google_indexing_snapshot(post)
            previous_parents = published_workflow_parent_ids(post) if is_public_workflow_post(post) else set()
            # A first publication is already represented by the canonical Post
            # record: AdminPostVersions.post() validates and saves the draft
            # before creating its version snapshot. Re-running the nested
            # PostWriteSerializer here needlessly rewrites every related job
            # row and can fail on legacy database constraints. Only apply the
            # snapshot again when publishing a revision of an existing post.
            if latest_published:
                # Older snapshots may contain null reverse one-to-one detail fields.
                # Omit absent details as in draft validation; keep the stored snapshot intact.
                payload = {key: value for key, value in version.payload.items()
                           if not (key.endswith('_details') and value is None)}
                writer = PostWriteSerializer(instance=post, data=payload)
                writer.is_valid(raise_exception=True)
                post = writer.save()
            previous_status = post.status
            previous_major = post_pair(post)[0]
            now, auth_id = timezone.now(), str(request.user.id)
            post.status, post.published_at, post.published_by_auth_id = Post.Status.PUBLISHED, now, auth_id
            post.save(update_fields=["status", "published_at", "published_by_auth_id", "updated_at"])
            version = publish_snapshot(post, PostWriteSerializer(post).data, auth_id, now,
                                       author=version.created_by_auth_id, previous_major=previous_major,
                                       pair=(version.content_major, version.content_minor))
            PostStatusHistory.objects.create(
                post=post, previous_status=previous_status, new_status=Post.Status.PUBLISHED,
                changed_by_auth_id=auth_id, note=f"Published content version {version.version_number}.",
            )
            current_parents = published_workflow_parent_ids(post) if is_public_workflow_post(post) else set()
            propagate_parent_publication(previous_parents | current_parents, now)
            queue_indexnow(post, previous_path, previous_parents | current_parents)
            queue_google_indexing(post, previous_google)

        result = {"status": post.status, "published_version": version.version_number, "content_version": version_label(version)}
        if request.query_params.get("compact") != "1":
            result["versions"] = AdminPostVersions().get(request, post_id).data
        return Response(result)


class AdminPostReview(APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    ALLOWED_TRANSITIONS = frozenset({
        Post.Status.PENDING_REVIEW,
        Post.Status.CHANGES_REQUESTED,
        Post.Status.APPROVED,
        Post.Status.PUBLISHED,
        Post.Status.REJECTED,
        Post.Status.ARCHIVED,
        Post.Status.DRAFT,
    })

    def post(self, request, post_id):
        new_status = request.data.get("status")
        note = str(request.data.get("note", "")).strip()

        if new_status not in self.ALLOWED_TRANSITIONS:
            raise ValidationError({"status": "Unsupported review status."})

        with transaction.atomic():
            post = get_object_or_404(
                Post.objects.select_for_update(),
                pk=post_id,
            )
            if (request.data.get("only_unpublished") is True
                    and new_status == Post.Status.PUBLISHED
                    and post.status == Post.Status.PUBLISHED):
                return Response({"status": post.status, "published_at": post.published_at})
            previous_status = post.status
            previous_major = post_pair(post)[0]
            previous_path = public_post_path(post)
            previous_google = google_indexing_snapshot(post)
            previous_parents = published_workflow_parent_ids(post) if is_public_workflow_post(post) else set()
            now = timezone.now()
            auth_id = str(request.user.id)

            update_fields = ["status", "updated_at"]
            post.status = new_status

            if new_status == Post.Status.PENDING_REVIEW:
                post.submitted_at = now
                update_fields.append("submitted_at")

            if new_status in {
                Post.Status.CHANGES_REQUESTED,
                Post.Status.APPROVED,
                Post.Status.REJECTED,
            }:
                post.reviewed_at = now
                post.reviewed_by_auth_id = auth_id
                post.review_note = note
                update_fields.extend(
                    ["reviewed_at", "reviewed_by_auth_id", "review_note"]
                )

            if new_status == Post.Status.APPROVED:
                post.approved_at = now
                post.approved_by_auth_id = auth_id
                update_fields.extend(["approved_at", "approved_by_auth_id"])

            if new_status == Post.Status.PUBLISHED:
                if not post.title_en.strip():
                    raise ValidationError(
                        {"title_en": "An English title is required before publishing."}
                    )
                post.published_at = now
                post.published_by_auth_id = auth_id
                update_fields.extend(["published_at", "published_by_auth_id"])

            if new_status != Post.Status.PUBLISHED and post.published_at:
                post.published_at = None
                post.published_by_auth_id = ""
                update_fields.extend(["published_at", "published_by_auth_id"])

            post.save(update_fields=list(set(update_fields)))
            if new_status == Post.Status.PUBLISHED and previous_status != Post.Status.PUBLISHED:
                publish_snapshot(post, PostWriteSerializer(post).data, auth_id, now, previous_major=previous_major)

            if previous_status != new_status:
                PostStatusHistory.objects.create(
                    post=post,
                    previous_status=previous_status,
                    new_status=new_status,
                    changed_by_auth_id=auth_id,
                    note=note,
                )

            current_parents = published_workflow_parent_ids(post) if is_public_workflow_post(post) else set()
            propagate_parent_publication(previous_parents | current_parents, now)
            queue_indexnow(post, previous_path, previous_parents | current_parents)
            queue_google_indexing(post, previous_google)

        return Response(PostSerializer(post, context={"request": request}).data)


class NewsletterSubscribe(APIView):
    permission_classes = [permissions.AllowAny]  # noqa: RUF012 - DRF class policy
    UNSUBSCRIBE_SALT = "portal.newsletter.unsubscribe"

    def get_account_email(self, request):
        auth_data = getattr(request.user, "auth_data", {})
        return str(auth_data.get("email", "")).strip().lower() if isinstance(auth_data, dict) else ""

    def get(self, request):
        if not getattr(request.user, "is_authenticated", False):
            return Response({"subscribed": False})

        email = self.get_account_email(request)
        if not email:
            return Response({"subscribed": False})

        subscription = NewsletterSubscription.objects.filter(
            email=email,
            is_active=True,
        ).first()
        return Response({"subscribed": subscription is not None, "email": email})

    def post(self, request):
        is_authenticated = bool(getattr(request.user, "is_authenticated", False))
        if is_authenticated:
            email = self.get_account_email(request)
            if not email:
                raise ValidationError({"email": "Your account does not have an email address."})
            user_auth_id = str(request.user.id)
        else:
            email = str(request.data.get("email", "")).strip().lower()
            user_auth_id = ""

        language = request.data.get("language", LanguageChoices.ENGLISH)
        if language not in {choice[0] for choice in LanguageChoices.choices}:
            language = LanguageChoices.ENGLISH
        if not email or len(email) > 254 or "@" not in email:
            raise ValidationError({"email": "Enter a valid email address."})

        with transaction.atomic():
            subscription, created = NewsletterSubscription.objects.get_or_create(
                email=email,
                defaults={
                    "user_auth_id": user_auth_id,
                    "language": language,
                    "is_active": True,
                },
            )
            if created:
                was_active = False
            else:
                subscription = NewsletterSubscription.objects.select_for_update().get(pk=subscription.pk)
                was_active = subscription.is_active
                if not was_active:
                    if user_auth_id:
                        subscription.user_auth_id = user_auth_id
                    subscription.language = language
                    subscription.is_active = True
                    subscription.save(update_fields=["user_auth_id", "language", "is_active", "updated_at"])
            if created or not was_active:
                NewsletterSubscriptionEvent.objects.create(
                    subscription=subscription,
                    event_type=NewsletterSubscriptionEvent.EventType.SUBSCRIBED,
                    user_auth_id=user_auth_id,
                )
        already_subscribed = not created and was_active
        response_data = {
            "subscribed": subscription.is_active,
            "already_subscribed": already_subscribed,
            "email": subscription.email,
        }
        if not is_authenticated:
            response_data["unsubscribe_token"] = signing.dumps(
                subscription.email,
                salt=self.UNSUBSCRIBE_SALT,
            )
        return Response(
            response_data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    def delete(self, request):
        is_authenticated = bool(getattr(request.user, "is_authenticated", False))
        if is_authenticated:
            email = self.get_account_email(request)
            if not email:
                raise ValidationError({"email": "Your account does not have an email address."})
        else:
            email = str(request.data.get("email", "")).strip().lower()
            token = str(request.data.get("unsubscribe_token", "")).strip()
            if not email or not token:
                raise ValidationError({"detail": "A valid unsubscribe confirmation is required."})
            try:
                signed_email = signing.loads(token, salt=self.UNSUBSCRIBE_SALT)
            except signing.BadSignature:
                raise ValidationError({"detail": "This unsubscribe link is invalid. Please subscribe again to get a new one."})
            if signed_email != email:
                raise ValidationError({"detail": "This unsubscribe confirmation does not match the email address."})

        with transaction.atomic():
            subscription = NewsletterSubscription.objects.select_for_update().filter(email=email).first()
            was_active = bool(subscription and subscription.is_active)
            if was_active:
                subscription.is_active = False
                subscription.save(update_fields=["is_active", "updated_at"])
                NewsletterSubscriptionEvent.objects.create(
                    subscription=subscription,
                    event_type=NewsletterSubscriptionEvent.EventType.UNSUBSCRIBED,
                    user_auth_id=subscription.user_auth_id,
                )
        return Response({"subscribed": False, "unsubscribed": True, "already_unsubscribed": subscription is not None and not was_active, "not_subscribed": subscription is None})


class PostReports(APIView):
    permission_classes = [IsPortalIdentity]  # noqa: RUF012 - DRF class policy
    USER_REPORT_LIMIT = 3

    def get(self, request, post_id):
        post = get_object_or_404(Post, pk=post_id, status=Post.Status.PUBLISHED, is_active=True, published_at__isnull=False)
        user_report_count = PostReport.objects.filter(
            post=post,
            reporter_auth_id=str(request.user.id),
        ).count()
        return Response({
            "report_count": post.reports.count(),
            "user_report_count": user_report_count,
            "report_limit_reached": user_report_count >= self.USER_REPORT_LIMIT,
        })

    def post(self, request, post_id):
        reason = str(request.data.get("reason", "")).strip()[:60]
        details = str(request.data.get("details", "")).strip()[:2000]
        if not reason:
            raise ValidationError({"reason": "Please select a report reason."})

        reporter_auth_id = str(request.user.id)
        with transaction.atomic():
            post = get_object_or_404(
                Post.objects.select_for_update(),
                pk=post_id,
                status=Post.Status.PUBLISHED,
                is_active=True,
                published_at__isnull=False,
            )
            user_reports = PostReport.objects.filter(
                post=post,
                reporter_auth_id=reporter_auth_id,
            )
            user_report_count = user_reports.count()
            if user_report_count >= self.USER_REPORT_LIMIT:
                return Response({
                    "reported": False,
                    "detail": "You have reached the 3-report limit for this post.",
                    "user_report_count": user_report_count,
                    "report_limit_reached": True,
                }, status=status.HTTP_400_BAD_REQUEST)

            PostReport.objects.create(
                post=post,
                reporter_auth_id=reporter_auth_id,
                reason=reason,
                details=details,
            )
            user_report_count += 1
            total_report_count = post.reports.count()

        return Response({
            "reported": True,
            "already_reported": False,
            "user_report_count": user_report_count,
            "report_count": total_report_count,
            "report_limit_reached": user_report_count >= self.USER_REPORT_LIMIT,
        }, status=status.HTTP_201_CREATED)


class SavedPosts(generics.ListAPIView):
    serializer_class = PostSerializer
    permission_classes = [IsPortalIdentity]  # noqa: RUF012 - DRF class policy

    def get_queryset(self):
        return (
            Post.objects.filter(
                saved_posts__user_auth_id=str(self.request.user.id),
                status=Post.Status.PUBLISHED,
                is_active=True,
                published_at__isnull=False,
            )
            .select_related("category")
            .order_by("-saved_posts__created_at")
        )

    def post(self, request, *args, **kwargs):
        post_id = request.data.get("post_id")
        if not post_id:
            raise ValidationError({"post_id": "This field is required."})

        post = get_object_or_404(
            Post,
            pk=post_id,
            status=Post.Status.PUBLISHED,
            is_active=True,
            published_at__isnull=False,
        )

        SavedPost.objects.get_or_create(
            post=post,
            user_auth_id=str(request.user.id),
        )
        return Response({"saved": True, "post_id": post.pk}, status=status.HTTP_201_CREATED)


class UnsavePost(APIView):
    permission_classes = [IsPortalIdentity]  # noqa: RUF012 - DRF class policy

    def delete(self, request, post_id):
        SavedPost.objects.filter(
            post_id=post_id,
            user_auth_id=str(request.user.id),
        ).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


def get_comment_author_profile(request):
    """
    Read the same profile payload returned by Shivanya Auth's /me/ endpoint.
    Portal authentication stores payload["data"] on request.user.auth_data.
    """
    auth_data = getattr(request.user, "auth_data", {})
    if not isinstance(auth_data, dict):
        auth_data = {}

    # Auth currently returns these fields at the top level. Keep nested
    # fallbacks for older clients/responses without changing that contract.
    profile_sources = [auth_data]
    for source in list(profile_sources):
        for key in ("user", "profile", "data"):
            nested = source.get(key)
            if isinstance(nested, dict):
                profile_sources.append(nested)

    def profile_value(*keys):
        for source in profile_sources:
            for key in keys:
                value = source.get(key)
                if value not in (None, ""):
                    return value
        return ""

    first_name = str(profile_value("first_name") or "").strip()
    last_name = str(profile_value("last_name") or "").strip()
    full_name = " ".join(part for part in (first_name, last_name) if part).strip()

    if not full_name:
        full_name = str(profile_value("full_name", "name", "username") or "").strip()

    full_name = " ".join(
        word[:1].upper() + word[1:].lower() for word in full_name.split()
    )

    avatar_value = profile_value(
        "avatar",
        "avatar_url",
        "profile_image",
        "profile_picture",
        "picture",
    )
    avatar = str(avatar_value or "").strip()
    if avatar and not avatar.startswith(("http://", "https://", "data:")):
        avatar = request.build_absolute_uri(avatar)

    return full_name, avatar


class PostQuestions(APIView):
    permission_classes = [IsPortalIdentity]  # noqa: RUF012 - DRF class policy

    def get(self, request, post_id):
        post = get_object_or_404(
            Post,
            pk=post_id,
            status=Post.Status.PUBLISHED,
            published_at__isnull=False,
            is_active=True,
        )
        questions = PostQuestion.objects.filter(
            post=post,
            user_auth_id=str(request.user.id),
            answer="",
            status=PostQuestion.Status.ACTIVE,
        ).order_by("created_at", "id")
        return Response([
            {
                "id": question.pk,
                "post": post.pk,
                "question": question.question,
                "language": question.language,
                "created_at": question.created_at,
                "status": "under_review",
            }
            for question in questions
        ])

    def delete(self, request, post_id, question_id):
        post = get_object_or_404(
            Post,
            pk=post_id,
            status=Post.Status.PUBLISHED,
            published_at__isnull=False,
            is_active=True,
        )
        question = get_object_or_404(
            PostQuestion,
            pk=question_id,
            post=post,
            user_auth_id=str(request.user.id),
            answer="",
        )
        question.status = PostQuestion.Status.DELETED
        question.save(update_fields=["status", "updated_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)

    def post(self, request, post_id):
        post = get_object_or_404(
            Post,
            pk=post_id,
            status=Post.Status.PUBLISHED,
            published_at__isnull=False,
            is_active=True,
        )
        question_text = str(request.data.get("question", "")).strip()
        if not question_text:
            raise ValidationError({"question": "Please enter your question."})
        # The frontend accepts 500 typed characters and may append one final '?'.
        if len(question_text) > 501:
            raise ValidationError({"question": "A question can contain a maximum of 501 characters."})

        moderation_issue = validate_comment_content(question_text)
        if moderation_issue:
            raise ValidationError({"question": moderation_issue})

        language = str(request.data.get("language", "en")).strip().lower()
        if language not in {"en", "mr", "hi"}:
            language = "en"

        is_authenticated = bool(getattr(request.user, "is_authenticated", False))
        author_name = get_comment_author_profile(request)[0] if is_authenticated else "Guest"
        question = PostQuestion.objects.create(
            post=post,
            user_auth_id=str(request.user.id) if is_authenticated else "",
            author_name=author_name or "Member",
            question=question_text,
            language=language,
        )
        return Response(
            {
                "id": question.pk,
                "post": post.pk,
                "question": question.question,
                "language": question.language,
                "created_at": question.created_at,
            },
            status=status.HTTP_201_CREATED,
        )


class PostQuestionHelpful(APIView):
    authentication_classes = [ShivanyaAuthNoCSRFAuthentication]  # noqa: RUF012 - DRF class policy
    """Public helpful voting: one vote per account or anonymous IP per question."""

    permission_classes = [permissions.AllowAny]  # noqa: RUF012 - DRF class policy

    def _vote_identity(self, request):
        user_id = str(request.user.id) if getattr(request.user, "is_authenticated", False) else ""
        if user_id:
            # Account identity prevents repeat votes across browsers/devices.
            identity = f"user:{user_id}"
        else:
            # Use the direct peer address; never trust visitor-supplied forwarding headers.
            ip_address = get_client_ip(request)
            if not ip_address:
                raise ValidationError("Unable to determine visitor IP address.")
            identity = f"ip:{ip_address}"
        visitor_hash = hashlib.sha256(identity.encode("utf-8")).hexdigest()
        return user_id, visitor_hash

    def _question(self, question_id, request):
        question = get_object_or_404(
            PostQuestion.objects.select_related("post"),
            pk=question_id,
            post__status=Post.Status.PUBLISHED,
            post__is_active=True,
            status=PostQuestion.Status.ACTIVE,
        )
        if not (question.answer or "").strip():
            raise NotFound("This question does not have an answer yet.")
        if question.answer_visibility == PostQuestion.AnswerVisibility.HIDDEN:
            raise NotFound("This answer is not available.")
        if question.answer_visibility == PostQuestion.AnswerVisibility.PRIVATE:
            viewer_id = str(request.user.id) if getattr(request.user, "is_authenticated", False) else ""
            if not viewer_id or viewer_id != question.user_auth_id:
                raise NotFound("This answer is not available.")
        return question

    def get(self, request, question_id):
        question = self._question(question_id, request)
        user_id, visitor_hash = self._vote_identity(request)
        has_voted = PostQuestionHelpfulVote.objects.filter(
            question=question,
            visitor_hash=visitor_hash,
        ).exists()
        if user_id:
            has_voted = has_voted or PostQuestionHelpfulVote.objects.filter(
                question=question,
                user_auth_id=user_id,
            ).exists()
        return Response({
            "helpful_count": question.helpful_votes.count(),
            "has_voted": has_voted,
        })

    def post(self, request, question_id):
        question = self._question(question_id, request)
        user_id, visitor_hash = self._vote_identity(request)
        if user_id:
            _, created = PostQuestionHelpfulVote.objects.get_or_create(
                question=question,
                user_auth_id=user_id,
                defaults={"visitor_hash": visitor_hash},
            )
        else:
            _, created = PostQuestionHelpfulVote.objects.get_or_create(
                question=question,
                visitor_hash=visitor_hash,
                defaults={"user_auth_id": ""},
            )
        return Response({
            "helpful_count": question.helpful_votes.count(),
            "has_voted": True,
            "created": created,
        })


class PostComments(APIView):
    def get_permissions(self):
        if self.request.method == "POST":
            return [IsPortalIdentity()]
        return [permissions.AllowAny()]

    def get(self, request, post_id):
        post = get_object_or_404(
            Post,
            pk=post_id,
            status=Post.Status.PUBLISHED,
            is_active=True,
            comments_enabled=True,
        )
        # Comment profile details are snapshots. Refresh the signed-in
        # author's snapshots from the current Auth /me/ payload so comments
        # created before an avatar was added/changed also show the latest photo.
        if getattr(request.user, "is_authenticated", False):
            author_name, author_avatar = get_comment_author_profile(request)
            author_comments = Comment.objects.filter(
                user_auth_id=str(request.user.id),
                is_admin_reply=False,
            )
            author_comments.exclude(
                author_name=author_name,
                author_avatar=author_avatar,
            ).update(
                author_name=author_name,
                author_avatar=author_avatar,
            )

        comments = (
            Comment.objects.filter(
                post=post,
                status=Comment.Status.APPROVED,
                parent__isnull=True,
            )
            .select_related("parent")
            .order_by("created_at")
        )
        user_id = str(request.user.id) if getattr(request.user, "is_authenticated", False) else None
        threads = CommentSerializer.load_public_threads(comments, user_id)
        return Response(
            CommentSerializer(threads, many=True, context={"request": request}).data
        )

    def post(self, request, post_id):
        post = get_object_or_404(
            Post,
            pk=post_id,
            status=Post.Status.PUBLISHED,
            is_active=True,
            comments_enabled=True,
        )
        serializer = CommentSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)

        parent = serializer.validated_data.get("parent")
        if parent and (
            parent.post_id != post.pk
            or parent.status != Comment.Status.APPROVED
        ):
            raise ValidationError(
                {"parent": "Choose an approved comment from this post to reply to."}
            )

        # A root comment is depth 0; allow replies at depths 1, 2 and 3 only.
        # Walk the parent chain so clients cannot bypass the limit by posting
        # directly to the API instead of using the Reply button.
        if parent:
            depth = 1
            ancestor = parent
            while ancestor.parent_id is not None:
                depth += 1
                ancestor = ancestor.parent
            if depth >= 4:
                raise ValidationError(
                    {"parent": "Replies can be nested up to 4 levels only."}
                )

        author_name, author_avatar = get_comment_author_profile(request)
        with transaction.atomic():
            comment = serializer.save(
                post=post,
                user_auth_id=str(request.user.id),
                author_name=author_name,
                author_avatar=author_avatar,
                status=Comment.Status.APPROVED,
                is_admin_reply=False,
            )
            Post.objects.filter(pk=post.pk).update(
                comments_count=F("comments_count") + 1
            )

        return Response(
            CommentSerializer(comment, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class PostCommentDetail(APIView):
    permission_classes = [IsPortalIdentity]  # noqa: RUF012 - DRF class policy

    def delete(self, request, comment_id):
        with transaction.atomic():
            comment = get_object_or_404(
                Comment.objects.select_for_update(),
                pk=comment_id,
                user_auth_id=str(request.user.id),
                is_admin_reply=False,
                post__status=Post.Status.PUBLISHED,
                post__is_active=True,
                post__comments_enabled=True,
                status=Comment.Status.APPROVED,
            )
            post_id = comment.post_id

            # Deleting a parent also permanently deletes its nested replies.
            # Count the complete comment subtree first so the post counter
            # remains accurate after the database cascade.
            comment_ids = {comment.pk}
            frontier = {comment.pk}
            while frontier:
                child_ids = set(
                    Comment.objects.filter(
                        parent_id__in=frontier,
                        post_id=post_id,
                    ).values_list("id", flat=True)
                )
                child_ids -= comment_ids
                if not child_ids:
                    break
                comment_ids.update(child_ids)
                frontier = child_ids

            comment.delete()
            Post.objects.filter(pk=post_id).update(
                comments_count=Greatest(
                    F("comments_count") - len(comment_ids),
                    Value(0),
                )
            )

        return Response(status=status.HTTP_204_NO_CONTENT)

    def patch(self, request, comment_id):
        comment = get_object_or_404(
            Comment,
            pk=comment_id,
            user_auth_id=str(request.user.id),
            is_admin_reply=False,
            post__status=Post.Status.PUBLISHED,
            post__is_active=True,
            post__comments_enabled=True,
            status=Comment.Status.APPROVED,
        )
        content = str(request.data.get("content", "")).strip()
        max_length = 250 if comment.parent_id else 500
        if not content:
            raise ValidationError({"content": "Comment cannot be empty."})
        if len(content) > max_length:
            raise ValidationError({
                "content": f"This {'reply' if comment.parent_id else 'comment'} can contain a maximum of {max_length} characters."
            })
        moderation_issue = validate_comment_content(content)
        if moderation_issue:
            raise ValidationError({"content": moderation_issue})
        if content == comment.content:
            return Response(CommentSerializer(comment, context={"request": request}).data)
        comment.content = content
        comment.edited = True
        comment.save(update_fields=["content", "edited", "updated_at"])
        return Response(CommentSerializer(comment, context={"request": request}).data)


class PostCommentReactions(APIView):
    permission_classes = [IsPortalIdentity]  # noqa: RUF012 - DRF class policy

    def post(self, request, comment_id):
        reaction_type = request.data.get("reaction")
        valid = {choice[0] for choice in CommentReaction.ReactionType.choices}
        if reaction_type not in valid:
            raise ValidationError({"reaction": "Choose like or dislike."})
        comment = get_object_or_404(Comment, pk=comment_id, status=Comment.Status.APPROVED, post__status=Post.Status.PUBLISHED, post__is_active=True, post__reactions_enabled=True)
        reaction, created = CommentReaction.objects.get_or_create(comment=comment, user_auth_id=str(request.user.id), defaults={"reaction": reaction_type})
        if not created and reaction.reaction != reaction_type:
            reaction.reaction = reaction_type
            reaction.save(update_fields=["reaction", "updated_at"])
        return Response({"reaction": reaction.reaction, "likes_count": comment.reactions.filter(reaction="like").count(), "dislikes_count": comment.reactions.filter(reaction="dislike").count()})

    def delete(self, request, comment_id):
        comment = get_object_or_404(Comment, pk=comment_id, status=Comment.Status.APPROVED, post__status=Post.Status.PUBLISHED, post__is_active=True)
        CommentReaction.objects.filter(comment=comment, user_auth_id=str(request.user.id)).delete()
        return Response({"reaction": None, "likes_count": comment.reactions.filter(reaction="like").count(), "dislikes_count": comment.reactions.filter(reaction="dislike").count()})


class PostCommentReports(APIView):
    permission_classes = [IsPortalIdentity]  # noqa: RUF012 - DRF class policy
    USER_REPORT_LIMIT = 3

    def post(self, request, comment_id):
        reason = str(request.data.get("reason", "")).strip()[:40]
        details = str(request.data.get("details", "")).strip()[:2000]
        if not reason:
            raise ValidationError({"reason": "Please select a report reason."})

        reporter_auth_id = str(request.user.id)
        with transaction.atomic():
            comment = get_object_or_404(
                Comment.objects.select_for_update(),
                pk=comment_id,
                status=Comment.Status.APPROVED,
                post__status=Post.Status.PUBLISHED,
                post__is_active=True,
            )
            user_reports = CommentReport.objects.filter(
                comment=comment,
                reporter_auth_id=reporter_auth_id,
            )
            user_report_count = user_reports.count()
            if user_report_count >= self.USER_REPORT_LIMIT:
                return Response({
                    "reported": False,
                    "detail": "You have reached the 3-report limit for this comment.",
                    "user_report_count": user_report_count,
                    "report_count": comment.reports.count(),
                    "report_limit_reached": True,
                    "hidden": False,
                }, status=status.HTTP_400_BAD_REQUEST)

            CommentReport.objects.create(
                comment=comment,
                reporter_auth_id=reporter_auth_id,
                reason=reason,
                details=details,
            )
            user_report_count += 1
            report_count = comment.reports.count()

        return Response({
            "reported": True,
            "already_reported": False,
            "user_report_count": user_report_count,
            "report_count": report_count,
            "report_limit_reached": user_report_count >= self.USER_REPORT_LIMIT,
            "hidden": False,
        }, status=status.HTTP_201_CREATED)


class PostShares(APIView):
    permission_classes = [permissions.AllowAny]  # noqa: RUF012 - DRF class policy

    def post(self, request, post_id):
        post = get_object_or_404(Post, pk=post_id, status=Post.Status.PUBLISHED, is_active=True)
        channel = str(request.data.get("channel", "other")).strip().lower()[:32] or "other"
        visitor_id = str(request.data.get("visitor_id", "")).strip()[:128]
        user_id = str(request.user.id) if getattr(request.user, "is_authenticated", False) else ""
        PostShare.objects.create(post=post, user_auth_id=user_id, visitor_id=visitor_id, channel=channel)
        Post.objects.filter(pk=post.pk).update(shares_count=F("shares_count") + 1)
        post.refresh_from_db(fields=["shares_count"])
        return Response({"shares_count": post.shares_count}, status=status.HTTP_201_CREATED)


class AdminComments(AdminIdentityDisplayMixin, APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    @staticmethod
    def _load_comment_reports(comments):
        rows = {}
        for report in CommentReport.objects.filter(comment_id__in=[comment.pk for comment in comments]).order_by(
            "-created_at"
        ).values("comment_id", "id", "reporter_auth_id", "reason", "details", "status", "created_at"):
            rows.setdefault(report.pop("comment_id"), []).append(report)
        return rows

    @staticmethod
    def _reporter_profiles(reporter_ids):
        """Resolve snapshots in the existing author, visitor, view priority."""
        profiles = {}
        if not reporter_ids:
            return profiles
        for author in Comment.objects.filter(user_auth_id__in=reporter_ids).exclude(author_name="").order_by(
            "-created_at"
        ).values("user_auth_id", "author_name", "author_avatar"):
            profiles.setdefault(author["user_auth_id"], {
                "reporter_name": author["author_name"], "reporter_avatar": author["author_avatar"],
            })
        for model, date_field in ((WebsiteVisitor, "-last_seen_at"), (WebsiteView, "-viewed_at")):
            for snapshot in model.objects.filter(auth_user_id__in=reporter_ids).exclude(full_name="").order_by(
                date_field
            ).values("auth_user_id", "full_name"):
                profiles.setdefault(snapshot["auth_user_id"], {}).setdefault("reporter_name", snapshot["full_name"])
        return profiles

    def get(self, request):
        queryset = Comment.objects.select_related("post", "parent").all()
        post_id = request.query_params.get("post")
        comment_status = request.query_params.get("status")
        reported = request.query_params.get("reported")
        search = request.query_params.get("search", "").strip()
        if post_id:
            queryset = queryset.filter(post_id=post_id)
        if comment_status and comment_status != "all":
            queryset = queryset.filter(status=comment_status)
        if reported == "true":
            queryset = queryset.filter(reports__status=CommentReport.Status.OPEN).distinct()
        if search:
            queryset = queryset.filter(Q(content__icontains=search) | Q(user_auth_id__icontains=search) | Q(post__title_en__icontains=search))
        # Isolate selection filters from aggregate joins: reported-only
        # selection must not restrict the counts to open reports.
        selected_ids = list(queryset.order_by("-created_at").values_list("pk", flat=True)[:250])
        selected = Comment.objects.filter(pk__in=selected_ids).select_related("post", "parent")
        user_id = str(request.user.id) if getattr(request.user, "is_authenticated", False) else None
        loaded = CommentSerializer.load_public_threads(selected, user_id)
        by_id = {comment.pk: comment for comment in loaded}
        comments = [by_id[pk] for pk in selected_ids if pk in by_id]
        reports_by_comment = self._load_comment_reports(comments)
        reporter_ids = {
            str(report["reporter_auth_id"])
            for reports in reports_by_comment.values()
            for report in reports
            if report["reporter_auth_id"]
        }
        reporter_profiles = self._reporter_profiles(reporter_ids)
        rows = []
        for comment in comments:
            data = CommentSerializer(comment, context={"request": request}).data
            data["post_title"] = comment.post.title_en
            report_rows = reports_by_comment.get(comment.pk, [])
            data["report_count"] = sum(report["status"] != CommentReport.Status.DISMISSED for report in report_rows)

            for report in report_rows:
                profile = reporter_profiles.get(str(report.get("reporter_auth_id") or ""), {})
                report["reporter_name"] = profile.get("reporter_name", "")
                report["reporter_avatar"] = profile.get("reporter_avatar", "")

            for report in report_rows:
                report["report_type"] = "reply" if comment.parent_id else "comment"
                report["target_id"] = comment.pk
                report["target_title"] = comment.post.title_en
                report["target_content"] = comment.content

            data["reports"] = report_rows
            rows.append(data)

        if request.query_params.get("include_post_reports") == "true":
            # PostReport records are stored separately from CommentReport records.
            # Include them in this endpoint so the admin Reports page sees every
            # reported content type in one combined list.
            post_reports = PostReport.objects.select_related("post").order_by("-created_at")
            if post_id:
                post_reports = post_reports.filter(post_id=post_id)
            if comment_status and comment_status != "all":
                post_reports = post_reports.filter(status=comment_status)
            if reported == "true":
                post_reports = post_reports.filter(status=PostReport.Status.OPEN)
            if search:
                post_reports = post_reports.filter(
                    Q(reason__icontains=search)
                    | Q(details__icontains=search)
                    | Q(reporter_auth_id__icontains=search)
                    | Q(post__title_en__icontains=search)
                )

            post_report_rows = list(post_reports[:500])
            post_reporter_ids = {str(item.reporter_auth_id) for item in post_report_rows if item.reporter_auth_id}
            post_reporter_profiles = self._reporter_profiles(post_reporter_ids)

            for report in post_report_rows:
                profile = post_reporter_profiles.get(str(report.reporter_auth_id), {})
                rows.append({
                    "id": 0,
                    "post": report.post_id,
                    "post_title": report.post.title_en,
                    "parent": None,
                    "author_name": "",
                    "content": report.post.title_en,
                    "reports": [{
                        "id": report.id,
                        "reporter_auth_id": report.reporter_auth_id,
                        "reporter_name": profile.get("reporter_name", ""),
                        "reporter_avatar": profile.get("reporter_avatar", ""),
                        "reason": report.reason,
                        "details": report.details,
                        "status": report.status,
                        "created_at": report.created_at,
                        "report_type": "post",
                        "target_id": report.post_id,
                        "target_title": report.post.title_en,
                        "target_content": report.post.title_en,
                    }],
                })
        return Response(rows)

    def post(self, request):
        post = get_object_or_404(Post, pk=request.data.get("post"), status=Post.Status.PUBLISHED, is_active=True)
        parent = get_object_or_404(Comment, pk=request.data.get("parent"), post=post, status__in=[Comment.Status.APPROVED, Comment.Status.HIDDEN])
        content = str(request.data.get("content", "")).strip()
        if not content or len(content) > 10000:
            raise ValidationError({"content": "Enter a reply up to 10,000 characters."})
        author_name, author_avatar = get_comment_author_profile(request)
        comment = Comment.objects.create(post=post, parent=parent, user_auth_id=str(request.user.id), author_name=author_name, author_avatar=author_avatar, content=content, language=post.default_language, status=Comment.Status.APPROVED, reviewed_by_auth_id=str(request.user.id), reviewed_at=timezone.now(), is_admin_reply=True)
        Post.objects.filter(pk=post.pk).update(comments_count=F("comments_count") + 1)
        return Response(CommentSerializer(comment, context={"request": request}).data, status=status.HTTP_201_CREATED)

    def patch(self, request):
        post_report_id = request.data.get("post_report_id")
        if post_report_id:
            report = get_object_or_404(PostReport, pk=post_report_id)
            report_status = str(request.data.get("report_status", "")).strip()
            valid_report_statuses = {choice[0] for choice in PostReport.Status.choices}
            if report_status not in valid_report_statuses:
                raise ValidationError({"report_status": "Invalid report status."})
            report.status = report_status
            report.save(update_fields=["status", "updated_at"])
            return Response({"post_report_id": report.id, "status": report.status})

        report_id = request.data.get("report_id")
        if report_id:
            report = get_object_or_404(CommentReport, pk=report_id)
            report_status = str(request.data.get("report_status", "")).strip()
            valid_report_statuses = {choice[0] for choice in CommentReport.Status.choices}
            if report_status not in valid_report_statuses:
                raise ValidationError({"report_status": "Invalid report status."})
            report.status = report_status
            report.save(update_fields=["status", "updated_at"])
            if report_status == CommentReport.Status.REVIEWED:
                reviewed_comment = report.comment
                if reviewed_comment.status in (Comment.Status.HIDDEN, Comment.Status.PENDING):
                    reviewed_comment.status = Comment.Status.APPROVED
                reviewed_comment.reviewed_by_auth_id = str(request.user.id)
                reviewed_comment.reviewed_at = timezone.now()
                reviewed_comment.save(update_fields=[
                    "status", "reviewed_by_auth_id", "reviewed_at", "updated_at"
                ])
                CommentReport.objects.filter(
                    comment=reviewed_comment,
                    status=CommentReport.Status.OPEN,
                ).update(status=CommentReport.Status.REVIEWED)
            report.comment.refresh_from_db(fields=["status", "reviewed_at"])
            return Response({
                "report_id": report.id,
                "status": report.status,
                "comment_status": report.comment.status,
            })
        comment = get_object_or_404(Comment, pk=request.data.get("id"))
        new_status = str(request.data.get("status", "")).strip()
        valid = {choice[0] for choice in Comment.Status.choices}
        if new_status not in valid:
            raise ValidationError({"status": "Invalid comment status."})
        comment.status = new_status
        comment.reviewed_by_auth_id = str(request.user.id)
        comment.reviewed_at = timezone.now()
        comment.save(update_fields=["status", "reviewed_by_auth_id", "reviewed_at", "updated_at"])
        if new_status == Comment.Status.APPROVED:
            comment.reports.filter(status=CommentReport.Status.OPEN).update(
                status=CommentReport.Status.REVIEWED
            )
        return Response(CommentSerializer(comment, context={"request": request}).data)


class AdminQuestions(AdminIdentityDisplayMixin, APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def get(self, request):
        queryset = PostQuestion.objects.select_related("post").annotate(helpful_count=Count("helpful_votes")).all()
        question_status = request.query_params.get("status", "all")
        search = request.query_params.get("search", "").strip()

        if question_status == "deleted":
            queryset = queryset.filter(status=PostQuestion.Status.DELETED)
        elif question_status == "answered":
            queryset = queryset.filter(status=PostQuestion.Status.ACTIVE).exclude(answer="")
        elif question_status == "unanswered":
            queryset = queryset.filter(status=PostQuestion.Status.ACTIVE, answer="")
        # "all" intentionally includes deleted records for the admin audit view.

        if search:
            queryset = queryset.filter(
                Q(question__icontains=search)
                | Q(answer__icontains=search)
                | Q(author_name__icontains=search)
                | Q(post__title_en__icontains=search)
            )

        rows = [
            {
                "id": question.pk,
                "post": question.post_id,
                "post_title": question.post.title_en,
                "post_slug": question.post.slug,
                "author_name": question.author_name or "Guest",
                "user_auth_id": question.user_auth_id,
                "question": question.question,
                "language": question.language,
                "answer": question.answer,
                "answer_visibility": question.answer_visibility,
                "answered": bool(question.answer.strip()),
                "status": question.status,
                "helpful_count": question.helpful_count,
                "created_at": question.created_at,
                "answered_at": question.answered_at,
            }
            for question in queryset.order_by("-created_at")[:500]
        ]
        return Response({
            "total": len(rows),
            "answered_count": sum(1 for row in rows if row["answered"]),
            "unanswered_count": sum(1 for row in rows if not row["answered"]),
            "results": rows,
        })

    def patch(self, request):
        question_id = request.data.get("id")
        answer = str(request.data.get("answer", "")).strip()
        corrected_question = str(request.data.get("question", "")).strip()
        answer_visibility = request.data.get("answer_visibility", "public")

        if not question_id:
            raise ValidationError({"id": "Question ID is required."})
        if not corrected_question:
            raise ValidationError({"question": "Please enter the question."})
        # Allow the optional trailing question mark added after a 500-character visitor question.
        if len(corrected_question) > 501:
            raise ValidationError({"question": "A question can contain a maximum of 500 characters, plus an optional question mark."})
        if not answer:
            raise ValidationError({"answer": "Please enter an answer."})
        if len(answer) > 2000:
            raise ValidationError({"answer": "An answer can contain a maximum of 2000 characters."})
        if answer_visibility not in PostQuestion.AnswerVisibility.values:
            raise ValidationError({"answer_visibility": "Choose public, private, or hidden visibility."})

        question = get_object_or_404(PostQuestion.objects.select_related("post"), pk=question_id)
        if answer_visibility == PostQuestion.AnswerVisibility.PRIVATE and not question.user_auth_id:
            raise ValidationError({
                "answer_visibility": "Private answers are only available for questions submitted by a signed-in user."
            })

        question.question = corrected_question
        question.answer = answer
        question.answer_visibility = answer_visibility
        question.answered_by_auth_id = str(request.user.id)
        question.answered_at = timezone.now()
        question.save(update_fields=[
            "question",
            "answer",
            "answer_visibility",
            "answered_by_auth_id",
            "answered_at",
            "updated_at",
        ])
        return Response({
            "id": question.pk,
            "post": question.post_id,
            "post_title": question.post.title_en,
            "question": question.question,
            "answer": question.answer,
            "answered": True,
            "answered_at": question.answered_at,
        })


class AdminPostEngagement(AdminIdentityDisplayMixin, APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def get(self, request, post_id):
        post = get_object_or_404(Post, pk=post_id)
        comment_ids = Comment.objects.filter(post=post).values_list("id", flat=True)
        comment_likes = CommentReaction.objects.filter(comment_id__in=comment_ids, reaction="like").count()
        comment_dislikes = CommentReaction.objects.filter(comment_id__in=comment_ids, reaction="dislike").count()
        unique_users = set()
        for user_ids in (
            post.reactions.exclude(user_auth_id="").values_list("user_auth_id", flat=True),
            CommentReaction.objects.filter(comment_id__in=comment_ids).exclude(user_auth_id="").values_list("user_auth_id", flat=True),
            Comment.objects.filter(post=post).exclude(user_auth_id="").values_list("user_auth_id", flat=True),
            post.share_events.exclude(user_auth_id="").values_list("user_auth_id", flat=True),
            post.saved_posts.exclude(user_auth_id="").values_list("user_auth_id", flat=True),
            CommentReport.objects.filter(comment__post=post).exclude(reporter_auth_id="").values_list("reporter_auth_id", flat=True),
        ):
            unique_users.update(user_ids)

        payload = {
            "post": {"id": post.id, "title": post.title_en},
            "likes": {"total": post.likes_count + comment_likes, "post": post.likes_count, "comments_and_replies": comment_likes},
            "dislikes": {"total": post.dislikes_count + comment_dislikes, "post": post.dislikes_count, "comments_and_replies": comment_dislikes},
            "comments": {"total": Comment.objects.filter(post=post).count(), "approved": Comment.objects.filter(post=post, status=Comment.Status.APPROVED).count(), "hidden": Comment.objects.filter(post=post, status=Comment.Status.HIDDEN).count()},
            "shares": post.share_events.count(),
            "saved": post.saved_posts.count(),
            "users": len(unique_users),
            "reports": CommentReport.objects.filter(comment__post=post, status=CommentReport.Status.OPEN).count(),
        }
        if request.query_params.get("details") == "1":
            details = {
                "post_reactions": list(post.reactions.order_by("-created_at").values("user_auth_id", "reaction", "created_at")[:500]),
                "comment_reactions": list(CommentReaction.objects.filter(comment_id__in=comment_ids).order_by("-created_at").values("comment_id", "user_auth_id", "reaction", "created_at")[:1000]),
                "comments": list(Comment.objects.filter(post=post).order_by("-created_at").values("id", "parent_id", "user_auth_id", "author_name", "content", "status", "is_admin_reply", "created_at")[:500]),
                "shares": list(post.share_events.order_by("-created_at").values("user_auth_id", "visitor_id", "channel", "created_at")),
                "saved": list(post.saved_posts.order_by("-created_at").values("user_auth_id", "created_at")[:500]),
                "reports": list(CommentReport.objects.filter(comment__post=post).select_related("comment").order_by("-created_at").values("comment_id", "comment__content", "reporter_auth_id", "reason", "details", "status", "created_at")[:500]),
            }

            # Use the same names captured by Portal Users; expose a known email
            # as the fallback when a name has not been captured.
            auth_ids = {
                str(row.get(key) or "")
                for rows in details.values()
                for row in rows
                for key in ("user_auth_id", "reporter_auth_id")
                if row.get(key)
            }
            user_names = {}
            user_emails = {}
            if auth_ids:
                for visitor in WebsiteVisitor.objects.filter(
                    auth_user_id__in=auth_ids
                ).exclude(full_name="").order_by("-last_seen_at").values(
                    "auth_user_id", "full_name"
                ):
                    user_names.setdefault(visitor["auth_user_id"], visitor["full_name"])
                for visit in WebsiteView.objects.filter(
                    auth_user_id__in=auth_ids
                ).exclude(full_name="").order_by("-viewed_at").values(
                    "auth_user_id", "full_name"
                ):
                    user_names.setdefault(visit["auth_user_id"], visit["full_name"])

            for row in details["post_reactions"] + details["comment_reactions"] + details["shares"] + details["saved"]:
                auth_id = str(row.get("user_auth_id") or "")
                row["user_name"] = user_names.get(auth_id, "")
                row["user_email"] = user_emails.get(auth_id, "")
            for row in details["comments"]:
                auth_id = str(row.get("user_auth_id") or "")
                row["user_name"] = user_names.get(auth_id, "")
                row["user_email"] = user_emails.get(auth_id, "")
            for row in details["reports"]:
                auth_id = str(row.get("reporter_auth_id") or "")
                row["reporter_name"] = user_names.get(auth_id, "")
                row["reporter_email"] = user_emails.get(auth_id, "")

            payload["details"] = details
        return Response(payload)


class PostReactions(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [IsPortalIdentity()]

    def get(self, request, post_id):
        post = get_object_or_404(Post, pk=post_id, status=Post.Status.PUBLISHED, is_active=True)
        reaction = None
        if getattr(request.user, "is_authenticated", False):
            reaction = PostReaction.objects.filter(post=post, user_auth_id=str(request.user.id)).values_list("reaction", flat=True).first()
        return Response({"reaction": reaction, "likes_count": post.likes_count, "dislikes_count": post.dislikes_count})

    def post(self, request, post_id):
        reaction_type = request.data.get("reaction")
        valid_reactions = {choice[0] for choice in PostReaction.ReactionType.choices}
        if reaction_type not in valid_reactions:
            raise ValidationError(
                {"reaction": f"Choose one of: {', '.join(sorted(valid_reactions))}."}
            )

        user_auth_id = str(request.user.id)

        with transaction.atomic():
            post = get_object_or_404(
                Post.objects.select_for_update(),
                pk=post_id,
                status=Post.Status.PUBLISHED,
                is_active=True,
                reactions_enabled=True,
            )
            reaction, created = PostReaction.objects.get_or_create(
                post=post,
                user_auth_id=user_auth_id,
                defaults={"reaction": reaction_type},
            )

            if created:
                if reaction_type == PostReaction.ReactionType.LIKE:
                    Post.objects.filter(pk=post.pk).update(
                        likes_count=F("likes_count") + 1
                    )
                else:
                    Post.objects.filter(pk=post.pk).update(
                        dislikes_count=F("dislikes_count") + 1
                    )
            elif reaction.reaction != reaction_type:
                old_reaction = reaction.reaction
                reaction.reaction = reaction_type
                reaction.save(update_fields=["reaction", "updated_at"])

                if old_reaction == PostReaction.ReactionType.LIKE:
                    Post.objects.filter(pk=post.pk).update(
                        likes_count=F("likes_count") - 1,
                        dislikes_count=F("dislikes_count") + 1,
                    )
                else:
                    Post.objects.filter(pk=post.pk).update(
                        dislikes_count=F("dislikes_count") - 1,
                        likes_count=F("likes_count") + 1,
                    )

            post.refresh_from_db(fields=["likes_count", "dislikes_count"])

        return Response(
            {
                "reaction": reaction.reaction,
                "likes_count": post.likes_count,
                "dislikes_count": post.dislikes_count,
            }
        )

    def delete(self, request, post_id):
        user_auth_id = str(request.user.id)

        with transaction.atomic():
            post = get_object_or_404(Post.objects.select_for_update(), pk=post_id)
            reaction = PostReaction.objects.filter(
                post=post,
                user_auth_id=user_auth_id,
            ).first()

            if reaction:
                if reaction.reaction == PostReaction.ReactionType.LIKE:
                    Post.objects.filter(pk=post.pk).update(
                        likes_count=F("likes_count") - 1
                    )
                else:
                    Post.objects.filter(pk=post.pk).update(
                        dislikes_count=F("dislikes_count") - 1
                    )
                reaction.delete()

            post.refresh_from_db(fields=["likes_count", "dislikes_count"])

        return Response(
            {
                "reaction": None,
                "likes_count": post.likes_count,
                "dislikes_count": post.dislikes_count,
            }
        )


def skip_non_public_tracking(request, source, *, path="", post=None):
    traffic = classify_traffic(request)
    if traffic.public:
        return None
    identity = account_key(str(request.user.id)) if traffic.kind in (TrafficKind.ADMIN, TrafficKind.STAFF) else ""
    ExcludedTrafficEvent.objects.create(
        kind=traffic.kind.value, agent=traffic.agent, source=source,
        verification=traffic.verification, identity_key=identity,
        path=path.split("?", 1)[0].split("#", 1)[0], post=post,
    )
    return Response({"tracked": False})


class TrackPostView(APIView):
    permission_classes = [permissions.AllowAny]  # noqa: RUF012 - DRF class policy

    def post(self, request, post_id):
        post = get_object_or_404(
            Post,
            pk=post_id,
            status=Post.Status.PUBLISHED,
            is_active=True,
            published_at__isnull=False,
        )

        view_type = request.data.get("view_type", PostView.ViewType.PAGE)
        if view_type not in PostView.ViewType.values:
            raise ValidationError({"view_type": "Invalid view type."})
        if view_type == PostView.ViewType.QUICK_USE and (
            post.category.slug != "tools" or not ToolDetails.objects.filter(
                post=post, is_interactive=True, configuration__display_mode="both",
            ).exclude(tool_key__isnull=True).exclude(tool_key="").exists()
        ):
            raise ValidationError({"view_type": "Quick Use requires an interactive tool with modal enabled."})

        visitor_id = request.data.get("visitor_id")
        if not isinstance(visitor_id, str) or not visitor_id.strip():
            raise ValidationError({"visitor_id": "A visitor identifier is required."})

        visitor_id = visitor_id.strip()
        if len(visitor_id) > 128:
            raise ValidationError({"visitor_id": "Maximum length is 128 characters."})

        language = request.data.get("language", LanguageChoices.ENGLISH)
        allowed_languages = {choice[0] for choice in LanguageChoices.choices}
        if language not in allowed_languages:
            language = LanguageChoices.ENGLISH

        device = request.data.get("device", PostView.DeviceType.UNKNOWN)
        allowed_devices = {choice[0] for choice in PostView.DeviceType.choices}
        if device not in allowed_devices:
            device = PostView.DeviceType.UNKNOWN
        device = device_type(request.META.get("HTTP_USER_AGENT", ""), device)

        referrer_url = request.data.get("referrer_url", "")
        if not isinstance(referrer_url, str):
            referrer_url = ""

        skipped = skip_non_public_tracking(request, "post", post=post)
        if skipped is not None:
            return skipped

        # Identity is read only from the authenticated server-side session.
        auth_user_id = (
            str(request.user.id)
            if request.user.is_authenticated
            else ""
        )

        with transaction.atomic():
            visitor, created = PostVisitor.objects.get_or_create(
                post=post,
                visitor_id=visitor_id,
                defaults={"auth_user_id": auth_user_id},
            )

            if not created:
                visitor.visit_count = F("visit_count") + 1
                visitor.auth_user_id = auth_user_id or visitor.auth_user_id
                visitor.last_seen_at = timezone.now()
                visitor.save(
                    update_fields=[
                        "visit_count",
                        "auth_user_id",
                        "last_seen_at",
                        "updated_at",
                    ]
                )
                visitor.refresh_from_db(fields=["visit_count"])

            PostView.objects.create(
                post=post,
                visitor=visitor,
                auth_user_id=auth_user_id,
                language=language,
                device=device,
                referrer_url=clean_analytics_url(referrer_url),
                attribution=clean_attribution(request.data.get("attribution")),
                view_type=view_type,
                ip_address=get_client_ip(request),
            )

            updates = {"views_count": F("views_count") + 1}
            if created:
                updates["unique_visitors_count"] = (
                    F("unique_visitors_count") + 1
                )
            Post.objects.filter(pk=post.pk).update(**updates)

        return Response(
            {
                "tracked": True,
                "unique_visitor": created,
            },
            status=status.HTTP_201_CREATED,
        )

class TrackWebsiteView(APIView):
    permission_classes = [permissions.AllowAny]  # noqa: RUF012 - DRF class policy

    def post(self, request):
        visitor_id = request.data.get("visitor_id")
        path = request.data.get("path")
        if not isinstance(visitor_id, str) or not visitor_id.strip():
            raise ValidationError({"visitor_id": "A visitor identifier is required."})
        if not isinstance(path, str) or not path.startswith("/") or len(path) > 1000:
            raise ValidationError({"path": "A valid website path is required."})
        visitor_id = visitor_id.strip()
        if len(visitor_id) > 128:
            raise ValidationError({"visitor_id": "Maximum length is 128 characters."})
        route = path.split("?", 1)[0].split("#", 1)[0].rstrip("/")
        if route == "/admin" or route.startswith("/admin/"):
            if IsPortalAdmin().has_permission(request, self):
                # Keep only the top-level section, never draft slugs or object IDs.
                section = route.split("/")[2:3]
                allowed = {
                    "add-content", "add-post", "comments", "contact-messages",
                    "edit-post", "engagement", "preview", "questions", "reports",
                    "statistics", "tags",
                }
                safe_path = "/admin"
                if section:
                    safe_path += "/" + (section[0] if section[0] in allowed else "other")
                ExcludedTrafficEvent.objects.create(
                    kind="admin", source="custom_admin",
                    identity_key=account_key(str(request.user.id)), path=safe_path,
                )
            return Response({"tracked": False})
        if route == "/staff" or route.startswith("/staff/"):
            # The same verified access gate used by the staff workspace.
            from .staff_dashboard import current_staff

            if current_staff(request) is not None:
                section = route.split("/")[2:3]
                allowed = {
                    "add-post", "edit-post", "submissions", "preview", "statistics",
                    "website-statistics", "achievements", "contact", "tags",
                    "comments", "questions", "reports", "seo", "content-hub",
                }
                safe_path = "/staff"
                if section:
                    safe_path += "/" + (section[0] if section[0] in allowed else "other")
                ExcludedTrafficEvent.objects.create(
                    kind="staff", source="custom_staff",
                    identity_key=account_key(str(request.user.id)), path=safe_path,
                )
            return Response({"tracked": False})
        if route == "/api" or route.startswith("/api/"):
            return Response({"tracked": False})
        skipped = skip_non_public_tracking(request, "website", path=path)
        if skipped is not None:
            return skipped

        language = request.data.get("language", LanguageChoices.ENGLISH)
        if language not in {choice[0] for choice in LanguageChoices.choices}:
            language = LanguageChoices.ENGLISH
        device = request.data.get("device", "unknown")
        if device not in {"desktop", "mobile", "tablet", "unknown"}:
            device = "unknown"
        device = device_type(request.META.get("HTTP_USER_AGENT", ""), device)
        referrer_url = request.data.get("referrer_url", "")
        if not isinstance(referrer_url, str):
            referrer_url = ""
        auth_user_id = str(request.user.id) if request.user.is_authenticated else ""
        user_data = getattr(request.user, "auth_data", {}) if auth_user_id else {}
        full_name = ""
        if isinstance(user_data, dict):
            full_name = str(user_data.get("full_name") or user_data.get("name") or "").strip()
            if not full_name:
                full_name = " ".join(
                    part for part in (
                        str(user_data.get("first_name") or "").strip(),
                        str(user_data.get("last_name") or "").strip(),
                    ) if part
                )
        # Resolve only explicitly trusted proxy headers.
        ip_address = get_client_ip(request)
        user_agent = request.META.get("HTTP_USER_AGENT", "").lower()
        browser = browser_name(user_agent)

        # Keep the original event identity and its browser association separately.
        client_key = browser_key(visitor_id)
        identity_key = account_key(auth_user_id) if auth_user_id else client_key

        with transaction.atomic():
            visitor, _ = WebsiteVisitor.objects.get_or_create(
                visitor_id=identity_key,
                defaults={
                    "auth_user_id": auth_user_id,
                    "full_name": full_name[:240],
                    "ip_address": ip_address,
                    "browser": browser,
                },
            )
            update_fields = ["last_seen_at"]
            if auth_user_id and visitor.auth_user_id != auth_user_id:
                visitor.auth_user_id = auth_user_id
                update_fields.append("auth_user_id")
            if full_name and visitor.full_name != full_name[:240]:
                visitor.full_name = full_name[:240]
                update_fields.append("full_name")
            if ip_address and visitor.ip_address != ip_address:
                visitor.ip_address = ip_address
                update_fields.append("ip_address")
            if browser and visitor.browser != browser:
                visitor.browser = browser
                update_fields.append("browser")
            visitor.last_seen_at = timezone.now()
            visitor.save(update_fields=update_fields)
            WebsiteView.objects.create(
                visitor=visitor,
                browser_key=client_key,
                path=path,
                referrer_url=clean_analytics_url(referrer_url),
                attribution=clean_attribution(request.data.get("attribution")),
                auth_user_id=auth_user_id,
                full_name=full_name[:240],
                ip_address=ip_address,
                browser=browser,
                operating_system=operating_system(user_agent),
                language=language,
                device=device,
            )
        return Response({"tracked": True}, status=status.HTTP_201_CREATED)


class AdminWebsiteAnalytics(AdminIdentityDisplayMixin, APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def get(self, request):
        analytics_type = request.query_params.get("type", "views")
        visitor_id = request.query_params.get("visitor_id")
        auth_user_id = request.query_params.get("auth_user_id")
        path = request.query_params.get("path")
        post_id = request.query_params.get("post_id")

        if analytics_type in ("traffic", "traffic-details"):
            period = request.query_params.get("period", "all")
            if period not in PERIODS:
                raise ValidationError({"period": "Invalid statistics period."})
            now = timezone.now()
            days = PERIODS[period]
            lower = now - timedelta(days=days) if days else None
            if analytics_type == "traffic":
                return Response(traffic_totals(lower=lower, upper=now))
            source = request.query_params.get("source", "website")
            kind = request.query_params.get("kind", "admin")
            if source not in ("website", "post", "admin_panel", "custom_admin", "custom_staff"):
                raise ValidationError({"source": "Invalid traffic source."})
            if kind not in ("admin", "staff", "search_bot", "ai_bot", "other_bot", "unknown"):
                raise ValidationError({"kind": "Invalid classified traffic kind."})
            try:
                offset = int(request.query_params.get("offset", "0"))
                limit = int(request.query_params.get("limit", "100"))
            except ValueError as exc:
                raise ValidationError({"pagination": "Invalid pagination."}) from exc
            if not 0 <= offset <= 1000000 or not 1 <= limit <= 500:
                raise ValidationError({"pagination": "Invalid pagination bounds."})
            return Response(classified_traffic_details(
                source, kind, lower=lower, upper=now, offset=offset, limit=limit,
            ))
        identities = VisitorAnalytics()
        if analytics_type == "posts":
            if post_id:
                post = get_object_or_404(Post, pk=post_id)
                events = PostView.objects.filter(post=post).select_related("visitor").order_by("-viewed_at")[:500]
                return Response({
                    "post": {"id": post.id, "title": post.title_en, "slug": post.slug, "category": post.category.slug},
                    "views": post.view_events.count(),
                    "unique_visitors": identities.event_identity_count(post.view_events.all(), post=True),
                    "events": identities.event_rows(events, post=True),
                })

            unique_counts = identities.post_identity_counts()
            posts = (
                Post.objects.select_related("category").annotate(
                    total_views=Count("view_events"),
                    last_viewed=Max("view_events__viewed_at"),
                ).filter(total_views__gt=0).order_by("-total_views", "title_en")
            )
            return Response({
                "views_count": PostView.objects.count(),
                "posts": [{
                    "id": post.id, "title": post.title_en, "slug": post.slug, "category": post.category.slug,
                    "views": post.total_views, "unique_visitors": unique_counts.get(post.pk, 0),
                    "last_viewed": post.last_viewed,
                } for post in posts],
            })

        if analytics_type == "visitors":
            post_history = request.query_params.get("post_visitors") == "true"
            selected = visitor_id or (account_key(auth_user_id) if auth_user_id else None)
            legacy_post = request.query_params.get("post_visitor_id")
            if legacy_post:
                post_history = True
                selected = identities.identity(browser_key(legacy_post), "")[0]
            if selected:
                rows = identities.rows(post=post_history, selected=selected)
                if not rows:
                    return Response({"visitor": None, "pages": []})
                row = rows[0]
                pages = row.pop("pages")
                return Response({"visitor": row, "pages": pages})
            rows = identities.rows(post=post_history)
            authenticated = request.query_params.get("authenticated")
            if authenticated in ("true", "false"):
                rows = [row for row in rows if bool(row["auth_user_id"]) == (authenticated == "true")]
            for row in rows:
                row.pop("pages")
            return Response({
                "visitors_count": len(rows),
                "users_count": identities.users_count(),
                "visitors": rows[:500],
            })

        outbound_target = request.query_params.get("outbound_target")
        if outbound_target:
            events = OutboundLinkClick.objects.filter(target_url=outbound_target).order_by("-clicked_at")
            return Response({"events": list(events.values("id", "target_url", "source_path", "ip_address", "clicked_at")[:500]), "total": events.count()})

        if path:
            post_history = request.query_params.get("post_visitors") == "true"
            if post_history:
                events = identities.event_query(visitor_id, post=True) if visitor_id else PostView.objects.all()
                category, _, slug = path.strip("/").partition("/")
                events = events.filter(post__category__slug=category, post__slug=slug)
            else:
                events = (identities.event_query(visitor_id) if visitor_id else WebsiteView.objects.all()).filter(path=path)
            return Response({
                "path": path,
                "views": events.count(),
                "unique_visitors": identities.event_identity_count(events, post=post_history),
                "events": identities.event_rows(events.select_related("visitor").order_by("-viewed_at")[:500], post=post_history),
            })

        page_counts = identities.website_page_identity_counts()
        page_rows = (
            WebsiteView.objects.values("path")
            .annotate(
                views=Count("id"),
                last_viewed=Max("viewed_at"),
            )
            .order_by("-views", "path")
        )
        return Response({
            "views_count": WebsiteView.objects.count(),
            "visitors_count": identities.count(),
            "pages": [{**row, "unique_visitors": page_counts.get(row["path"], 0)} for row in page_rows],
            "outbound_clicks": list(OutboundLinkClick.objects.values("target_url").annotate(clicks=Count("id"), last_clicked=Max("clicked_at")).order_by("-clicks", "target_url")[:500]),
            "outbound_clicks_count": OutboundLinkClick.objects.count(),
        })

class AdminSharesAnalytics(AdminIdentityDisplayMixin, APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def get(self, request):
        shares = PostShare.objects.select_related("post").order_by("-created_at")
        rows = list(shares.values(
            "post_id",
            "post__title_en",
            "post__slug",
            "user_auth_id",
            "visitor_id",
            "channel",
            "created_at",
        ))
        auth_ids = {str(row["user_auth_id"]) for row in rows if row.get("user_auth_id")}
        user_names = {}
        if auth_ids:
            for visitor in WebsiteVisitor.objects.filter(
                auth_user_id__in=auth_ids
            ).exclude(full_name="").order_by("-last_seen_at").values(
                "auth_user_id", "full_name"
            ):
                user_names.setdefault(visitor["auth_user_id"], visitor["full_name"])
        unique_visitors = set()
        channels = {}
        for row in rows:
            auth_id = str(row.get("user_auth_id") or "")
            visitor_id = str(row.get("visitor_id") or "")
            row["user_name"] = user_names.get(auth_id, "")
            row["visitor_type"] = "user" if auth_id else "anonymous"
            row["visitor_label"] = row["user_name"] or (visitor_id[:12] if visitor_id else "Anonymous visitor")
            unique_visitors.add(f"user:{auth_id}" if auth_id else (f"visitor:{visitor_id}" if visitor_id else f"share:{row['post_id']}:{row['created_at']}"))
            channel = row.get("channel") or "other"
            channels[channel] = channels.get(channel, 0) + 1
        return Response({
            "total": len(rows),
            "unique_visitors": len(unique_visitors),
            "posts_shared": len({row["post_id"] for row in rows}),
            "channels": channels,
            "events": rows,
        })


class AdminDashboardStats(AdminIdentityDisplayMixin, APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def get(self, request):
        reaction_filter = request.query_params.get("type")
        if reaction_filter == "statistics":
            period = request.query_params.get("period", "30")
            if period not in PERIODS:
                raise ValidationError({"period": "Invalid statistics period."})
            version = request.query_params.get("version", "1")
            if version not in {"1", "2"}:
                raise ValidationError({"version": "Invalid statistics version."})
            payload = statistics_payload(period, include_v2=version == "2")
            if version == "2":
                payload["dashboard_v2"]["auth_accounts"] = auth_statistics(request.auth, payload["start"], payload["end"])
            response = Response(payload)
            response["Cache-Control"] = "private, no-store"
            return response
        if reaction_filter == "saved":
            saved_rows = list(SavedPost.objects.values("post_id", "post__title_en", "post__slug").annotate(saves=Count("id"), users=Count("user_auth_id", filter=~Q(user_auth_id=""), distinct=True)).order_by("-saves", "post__title_en"))
            return Response({
                "total_posts": len(saved_rows),
                "total_saved": SavedPost.objects.count(),
                "total_users": SavedPost.objects.exclude(user_auth_id="").values("user_auth_id").distinct().count(),
                "results": [{"post_id": row["post_id"], "post_title": row["post__title_en"], "post_slug": row["post__slug"], "saves": row["saves"], "users": row["users"]} for row in saved_rows],
            })

        if reaction_filter == "subscribers":
            subscriptions = list(
                NewsletterSubscription.objects.filter(is_active=True)
                .prefetch_related(Prefetch(
                    "events",
                    queryset=NewsletterSubscriptionEvent.objects.filter(
                        event_type=NewsletterSubscriptionEvent.EventType.SUBSCRIBED
                    ).order_by("-created_at"),
                    to_attr="subscribe_events",
                ))
                .order_by("-updated_at")
            )
            auth_ids = {item.user_auth_id for item in subscriptions if item.user_auth_id}
            auth_ids.update(
                NewsletterSubscription.objects.exclude(user_auth_id="")
                .values_list("user_auth_id", flat=True).distinct()
            )
            auth_ids.update(
                NewsletterSubscriptionEvent.objects.exclude(user_auth_id="")
                .values_list("user_auth_id", flat=True).distinct()
            )
            user_names = {}
            visitor_ids = {}
            if auth_ids:
                for visitor in WebsiteVisitor.objects.filter(
                    auth_user_id__in=auth_ids
                ).order_by("-last_seen_at").values(
                    "auth_user_id", "full_name", "visitor_id"
                ):
                    visitor_ids.setdefault(visitor["auth_user_id"], visitor["visitor_id"])
                    if visitor["full_name"]:
                        user_names.setdefault(visitor["auth_user_id"], visitor["full_name"])
                for visit in WebsiteView.objects.filter(
                    auth_user_id__in=auth_ids
                ).exclude(full_name="").order_by("-viewed_at").values(
                    "auth_user_id", "full_name"
                ):
                    user_names.setdefault(visit["auth_user_id"], visit["full_name"])
            rows = [{
                "id": item.id,
                "full_name": user_names.get(item.user_auth_id, ""),
                "user_auth_id": item.user_auth_id,
                "email": item.email,
                "subscribed_at": item.subscribe_events[0].created_at if item.subscribe_events else item.created_at,
                "visitor_id": visitor_ids.get(item.user_auth_id, ""),
            } for item in subscriptions]
            total_subscribe_events = NewsletterSubscriptionEvent.objects.filter(
                event_type=NewsletterSubscriptionEvent.EventType.SUBSCRIBED
            ).count()
            total_unsubscribe_events = NewsletterSubscriptionEvent.objects.filter(
                event_type=NewsletterSubscriptionEvent.EventType.UNSUBSCRIBED
            ).count()

            active_subscriber_count = len(rows)
            subscriber_view = request.query_params.get("view", "active")
            if subscriber_view == "registered":
                rows = [row for row in rows if next((item.user_auth_id for item in subscriptions if item.id == row["id"]), "")]
            elif subscriber_view in ("subscriptions", "resubscriptions", "unsubscriptions"):
                events = list(
                    NewsletterSubscriptionEvent.objects.select_related("subscription")
                    .order_by("created_at", "id")
                )
                seen_subscriptions = set()
                event_rows = []
                for event in events:
                    is_resubscription = (
                        event.event_type == NewsletterSubscriptionEvent.EventType.SUBSCRIBED
                        and event.subscription_id in seen_subscriptions
                    )
                    if event.event_type == NewsletterSubscriptionEvent.EventType.SUBSCRIBED:
                        seen_subscriptions.add(event.subscription_id)
                    include_event = (
                        subscriber_view == "subscriptions" and event.event_type == NewsletterSubscriptionEvent.EventType.SUBSCRIBED
                        or subscriber_view == "resubscriptions" and is_resubscription
                        or subscriber_view == "unsubscriptions" and event.event_type == NewsletterSubscriptionEvent.EventType.UNSUBSCRIBED
                    )
                    if include_event:
                        subscription = event.subscription
                        event_rows.append({
                            "id": event.id,
                            "full_name": user_names.get(event.user_auth_id or subscription.user_auth_id, ""),
                            "user_auth_id": event.user_auth_id or subscription.user_auth_id,
                            "email": subscription.email,
                            "subscribed_at": event.created_at,
                            "visitor_id": visitor_ids.get(event.user_auth_id or subscription.user_auth_id, ""),
                            "event_type": event.event_type,
                        })
                rows = list(reversed(event_rows))

            if subscriber_view in ("active", "registered"):
                response_rows = rows
            else:
                response_rows = rows

            return Response({
                "total_subscribers": active_subscriber_count,
                "registered_users": len({item.user_auth_id for item in subscriptions if item.user_auth_id}),
                "total_subscriptions": total_subscribe_events,
                "total_resubscriptions": max(0, total_subscribe_events - NewsletterSubscriptionEvent.objects.filter(event_type=NewsletterSubscriptionEvent.EventType.SUBSCRIBED).values("subscription_id").distinct().count()),
                "total_unsubscriptions": total_unsubscribe_events,
                "results": response_rows,
            })

        if reaction_filter == "reports":
            post_reports = list(PostReport.objects.select_related("post").order_by("-created_at"))
            comment_reports = list(CommentReport.objects.select_related("comment__post", "comment__parent").order_by("-created_at"))
            auth_ids = {report.reporter_auth_id for report in post_reports + comment_reports if report.reporter_auth_id}
            user_visitors, user_emails = {}, {}
            if auth_ids:
                for visitor in WebsiteVisitor.objects.filter(auth_user_id__in=auth_ids).order_by("-last_seen_at").values("auth_user_id", "visitor_id", "full_name"):
                    user_visitors.setdefault(visitor["auth_user_id"], {"visitor_id": visitor["visitor_id"], "full_name": visitor["full_name"]})
                for subscription in NewsletterSubscription.objects.filter(
                    user_auth_id__in=auth_ids
                ).exclude(email="").order_by("-updated_at").values("user_auth_id", "email"):
                    user_emails.setdefault(subscription["user_auth_id"], subscription["email"])
            rows = []
            for report in post_reports:
                identity = user_visitors.get(report.reporter_auth_id, {})
                rows.append({"id": f"post-report-{report.id}", "report_id": report.id, "target_type": "post", "post_id": report.post_id, "post_title": report.post.title_en, "post_slug": report.post.slug, "content": report.post.title_en, "reason": report.reason, "details": report.details, "status": report.status, "reporter_auth_id": report.reporter_auth_id, "reporter_name": identity.get("full_name", ""), "reporter_email": user_emails.get(report.reporter_auth_id, ""), "visitor_id": identity.get("visitor_id", ""), "created_at": report.created_at})
            for report in comment_reports:
                comment = report.comment
                identity = user_visitors.get(report.reporter_auth_id, {})
                rows.append({"id": f"comment-report-{report.id}", "report_id": report.id, "target_type": "reply" if comment.parent_id else "comment", "post_id": comment.post_id, "post_title": comment.post.title_en, "post_slug": comment.post.slug, "content": comment.content, "parent_content": comment.parent.content if comment.parent_id else "", "reason": report.reason, "details": report.details, "status": report.status, "reporter_auth_id": report.reporter_auth_id, "reporter_name": identity.get("full_name", ""), "reporter_email": user_emails.get(report.reporter_auth_id, ""), "visitor_id": identity.get("visitor_id", ""), "created_at": report.created_at})
            rows.sort(key=lambda row: row["created_at"], reverse=True)
            return Response({"total": len(rows), "results": rows})

        if reaction_filter == "comments":
            comments = list(
                Comment.objects.select_related("post", "parent")
                .all().order_by("-created_at")
            )
            auth_ids = {comment.user_auth_id for comment in comments if comment.user_auth_id}
            user_visitors = {}
            user_emails = {}
            if auth_ids:
                for visitor in WebsiteVisitor.objects.filter(
                    auth_user_id__in=auth_ids
                ).order_by("-last_seen_at").values("auth_user_id", "visitor_id"):
                    user_visitors.setdefault(visitor["auth_user_id"], visitor["visitor_id"])
                for subscription in NewsletterSubscription.objects.filter(
                    user_auth_id__in=auth_ids
                ).exclude(email="").order_by("-updated_at").values("user_auth_id", "email"):
                    user_emails.setdefault(subscription["user_auth_id"], subscription["email"])

            rows = [{
                "id": f"comment-{comment.id}",
                "comment_id": comment.id,
                "parent_id": comment.parent_id,
                "target_type": "reply" if comment.parent_id else "comment",
                "post_id": comment.post_id,
                "post_title": comment.post.title_en,
                "post_slug": comment.post.slug,
                "content": comment.content,
                "parent_content": comment.parent.content if comment.parent_id else "",
                "user_name": comment.author_name or "",
                "user_auth_id": comment.user_auth_id,
                "user_email": user_emails.get(comment.user_auth_id, ""),
                "visitor_id": user_visitors.get(comment.user_auth_id, ""),
                "created_at": comment.created_at,
            } for comment in comments]
            return Response({
                "total": len(rows),
                "comments_count": sum(1 for row in rows if row["target_type"] == "comment"),
                "replies_count": sum(1 for row in rows if row["target_type"] == "reply"),
                "results": rows,
            })

        if reaction_filter in ("likes", "dislikes"):
            reaction_value = (
                PostReaction.ReactionType.LIKE
                if reaction_filter == "likes"
                else PostReaction.ReactionType.DISLIKE
            )
            post_reactions = list(
                PostReaction.objects.filter(
                    reaction=reaction_value
                ).select_related("post").order_by("-created_at")
            )
            comment_reactions = list(
                CommentReaction.objects.filter(
                    reaction=reaction_value
                ).select_related("comment__post", "comment__parent")
                .order_by("-created_at")
            )
            auth_ids = {
                reaction.user_auth_id
                for reaction in post_reactions + comment_reactions
                if reaction.user_auth_id
            }
            user_names = {}
            user_emails = {}
            user_visitors = {}
            if auth_ids:
                for visitor in WebsiteVisitor.objects.filter(
                    auth_user_id__in=auth_ids
                ).order_by("-last_seen_at").values(
                    "auth_user_id", "full_name", "visitor_id"
                ):
                    if visitor["full_name"]:
                        user_names.setdefault(visitor["auth_user_id"], visitor["full_name"])
                    user_visitors.setdefault(visitor["auth_user_id"], visitor["visitor_id"])
                for visit in WebsiteView.objects.filter(
                    auth_user_id__in=auth_ids
                ).exclude(full_name="").order_by("-viewed_at").values(
                    "auth_user_id", "full_name"
                ):
                    user_names.setdefault(visit["auth_user_id"], visit["full_name"])
                for subscription in NewsletterSubscription.objects.filter(
                    user_auth_id__in=auth_ids
                ).exclude(email="").order_by("-updated_at").values("user_auth_id", "email"):
                    user_emails.setdefault(subscription["user_auth_id"], subscription["email"])

            rows = []
            for reaction in post_reactions:
                rows.append({
                    "id": f"post-{reaction.id}",
                    "target_type": "post",
                    "post_id": reaction.post_id,
                    "post_title": reaction.post.title_en,
                    "post_slug": reaction.post.slug,
                    "content": reaction.post.title_en,
                    "parent_content": "",
                    "user_name": user_names.get(reaction.user_auth_id, ""),
                    "user_auth_id": reaction.user_auth_id,
                    "user_email": user_emails.get(reaction.user_auth_id, ""),
                    "visitor_id": user_visitors.get(reaction.user_auth_id, ""),
                    "created_at": reaction.created_at,
                })
            for reaction in comment_reactions:
                comment = reaction.comment
                is_reply = comment.parent_id is not None
                rows.append({
                    "id": f"comment-{reaction.id}",
                    "comment_id": comment.id,
                    "parent_id": comment.parent_id,
                    "target_type": "reply" if is_reply else "comment",
                    "post_id": comment.post_id,
                    "post_title": comment.post.title_en,
                    "post_slug": comment.post.slug,
                    "content": comment.content,
                    "parent_content": comment.parent.content if is_reply else "",
                    "user_name": user_names.get(reaction.user_auth_id, ""),
                    "user_auth_id": reaction.user_auth_id,
                    "user_email": user_emails.get(reaction.user_auth_id, ""),
                    "visitor_id": user_visitors.get(reaction.user_auth_id, ""),
                    "created_at": reaction.created_at,
                })
            rows.sort(key=lambda row: row["created_at"], reverse=True)
            total = (
                PostReaction.objects.filter(reaction=reaction_value).count()
                + CommentReaction.objects.filter(reaction=reaction_value).count()
            )
            return Response({"total": total, "results": rows, "reaction_type": reaction_filter})

        identities = VisitorAnalytics()
        users_count = identities.users_count()
        published_version_number = PostVersion.objects.filter(
            post_id=OuterRef("pk"), is_published=True
        ).order_by("-version_number").values("version_number")[:1]
        edited_posts_count = Post.objects.filter(
            status=Post.Status.PUBLISHED,
            versions__is_published=False,
            versions__version_number__gt=Subquery(published_version_number),
        ).values("pk").distinct().count()

        return Response({
            "edited_posts_count": edited_posts_count,
            "users_count": users_count,
            "website_views_count": WebsiteView.objects.count(),
            "website_visitors_count": identities.count(),
            "combined_visitors_count": identities.combined_count(),
            "traffic": traffic_totals(identities=identities),
            "questions_count": PostQuestion.objects.count(),
            # Count each visitor once across all posts, not once per post.
            "post_visitors_count": identities.count(post=True),
            "likes_count": sum(Post.objects.values_list("likes_count", flat=True)) + CommentReaction.objects.filter(reaction=CommentReaction.ReactionType.LIKE).count(),
            "dislikes_count": sum(Post.objects.values_list("dislikes_count", flat=True)) + CommentReaction.objects.filter(reaction=CommentReaction.ReactionType.DISLIKE).count(),
            "comments_count": Comment.objects.filter(parent__isnull=True).count(),
            "replies_count": Comment.objects.filter(parent__isnull=False).count(),
            "tags_count": len(AdminTags.get_tag_rows()),
            "shares_count": PostShare.objects.count(),
            "saved_count": SavedPost.objects.count(),
            "reports_count": CommentReport.objects.count() + PostReport.objects.count(),
            "newsletter_subscribers_count": NewsletterSubscription.objects.filter(is_active=True).count(),
            "newsletter_subscriptions_count": NewsletterSubscriptionEvent.objects.filter(event_type=NewsletterSubscriptionEvent.EventType.SUBSCRIBED).count(),
            "newsletter_unsubscriptions_count": NewsletterSubscriptionEvent.objects.filter(event_type=NewsletterSubscriptionEvent.EventType.UNSUBSCRIBED).count(),
        })


class AdminOrganizationTypes(APIView):
    permission_classes = [IsAuthenticated, IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def get(self, request):
        choices = PostOrganizationType.choices

        return Response([
            {
                "value": value,
                "label": label,
            }
            for value, label in choices
        ])


class PublicContactMessage(APIView):
    """Accept public contact and feedback form submissions."""

    permission_classes = [permissions.AllowAny]  # noqa: RUF012 - DRF class policy

    def post(self, request):
        data = request.data
        if not isinstance(data, dict) or any(
            not isinstance(data.get(key, ""), str) or "\x00" in data.get(key, "")
            for key in ("submission_type", "name", "email", "category", "rating", "subject", "message")
        ):
            raise ValidationError({"detail": "Invalid contact form fields."})
        submission_type = data.get("submission_type", "contact").strip().lower()
        if submission_type not in (ContactMessage.SubmissionType.CONTACT, ContactMessage.SubmissionType.FEEDBACK):
            return Response({"detail": "Invalid submission type."}, status=status.HTTP_400_BAD_REQUEST)

        name = str(data.get("name", "")).strip()
        email = str(data.get("email", "")).strip().lower()
        category = str(data.get("category", "")).strip()
        rating = str(data.get("rating", "")).strip()
        subject = str(data.get("subject", "")).strip()
        message = str(data.get("message", "")).strip()

        if not category or not subject or not message:
            return Response({"detail": "Please complete all required fields."}, status=status.HTTP_400_BAD_REQUEST)
        if len(subject) > 240 or len(name) > 160 or len(category) > 120 or len(rating) > 40 or len(email) > 254:
            return Response({"detail": "One or more fields are too long."}, status=status.HTTP_400_BAD_REQUEST)
        if len(message) > 2000:
            return Response({"detail": "Message can contain a maximum of 2,000 characters."}, status=status.HTTP_400_BAD_REQUEST)
        if contains_abusive_language(subject):
            return Response({"detail": "Please remove abusive or insulting language from the subject."}, status=status.HTTP_400_BAD_REQUEST)
        if contains_abusive_language(message):
            return Response({"detail": "Please remove abusive or insulting language from the message."}, status=status.HTTP_400_BAD_REQUEST)
        if not email:
            return Response({"detail": "Please provide an email address so our team can reply to you."}, status=status.HTTP_400_BAD_REQUEST)
        if submission_type == ContactMessage.SubmissionType.CONTACT and not name:
            return Response({"detail": "Please provide your name."}, status=status.HTTP_400_BAD_REQUEST)
        if email:
            from django.core.exceptions import ValidationError as DjangoValidationError
            from django.core.validators import validate_email
            try:
                validate_email(email)
            except DjangoValidationError:
                return Response({"detail": "Please enter a valid email address."}, status=status.HTTP_400_BAD_REQUEST)

        is_authenticated = bool(getattr(request.user, "is_authenticated", False))
        auth_data = getattr(request.user, "auth_data", {}) if is_authenticated else {}
        if not isinstance(auth_data, dict):
            auth_data = {}

        auth_user_id = (
            str(getattr(request.user, "auth_user_id", "") or request.user.id)
            if is_authenticated else ""
        )
        auth_full_name = get_comment_author_profile(request)[0] if is_authenticated else ""
        auth_email = str(auth_data.get("email") or "").strip().lower() if is_authenticated else ""

        # Keep the name entered by the sender (it may intentionally differ
        # from their Auth profile name). Use the Auth profile only when the
        # sender leaves the name blank. Identity IDs and account email remain
        # sourced from the verified Auth session.
        if is_authenticated:
            name = name or auth_full_name[:160]
            email = auth_email or email
        if len(email) > 254 or "\x00" in email or "\x00" in name or "\x00" in auth_full_name:
            raise ValidationError({"detail": "Invalid contact identity."})
        if is_authenticated and auth_email:
            try:
                validate_email(email)
            except DjangoValidationError as exc:
                raise ValidationError({"email": "Invalid account email address."}) from exc

        item = ContactMessage.objects.create(
            submission_type=submission_type,
            name=name,
            email=email,
            user_auth_id=auth_user_id,
            user_full_name=(auth_full_name or name)[:200] if is_authenticated else "",
            category=category,
            rating=rating,
            subject=subject,
            message=message,
        )
        return Response({"id": item.id, "detail": "Your message has been received."}, status=status.HTTP_201_CREATED)


class AdminContactMessages(AdminIdentityDisplayMixin, APIView):
    """Admin inbox for contact and feedback messages, including direct email replies."""

    permission_classes = [IsAuthenticated, IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def get(self, request):
        rows = list(ContactMessage.objects.all())
        submission_type = request.query_params.get("type")
        if submission_type in ("contact", "feedback"):
            rows = [item for item in rows if item.submission_type == submission_type]

        # Auth owns the user database. Resolve names using the verified Auth
        # identity ID and the profile snapshots captured by website tracking.
        auth_ids = {
            str(item.user_auth_id)
            for item in rows
            if item.user_auth_id
        }
        user_names = {}
        if auth_ids:
            # Match the exact source used by the working Comments & Replies
            # table: Comment.author_name is saved from the Auth /me profile.
            for author in Comment.objects.filter(
                user_auth_id__in=auth_ids
            ).exclude(author_name="").order_by("-created_at").values(
                "user_auth_id", "author_name", "author_avatar"
            ):
                user_names.setdefault(
                    str(author["user_auth_id"]),
                    {
                        "name": author["author_name"],
                        "avatar": author["author_avatar"] or "",
                    },
                )

            # Keep Portal Users snapshots as fallbacks for accounts that have
            # never posted a comment.
            for visitor in WebsiteVisitor.objects.filter(
                auth_user_id__in=auth_ids
            ).exclude(full_name="").order_by("-last_seen_at").values(
                "auth_user_id", "full_name"
            ):
                profile = user_names.setdefault(str(visitor["auth_user_id"]), {})
                profile.setdefault("name", visitor["full_name"])

            for visit in WebsiteView.objects.filter(
                auth_user_id__in=auth_ids
            ).exclude(full_name="").order_by("-viewed_at").values(
                "auth_user_id", "full_name"
            ):
                profile = user_names.setdefault(str(visit["auth_user_id"]), {})
                profile.setdefault("name", visit["full_name"])

        return Response([
            {
                "id": item.id,
                "submission_type": item.submission_type,
                "name": item.name,
                "email": item.email,
                "user_full_name": (
                    user_names.get(str(item.user_auth_id), {}).get("name")
                    or item.user_full_name
                    or (item.name if item.user_auth_id else "")
                ),
                "user_avatar": user_names.get(str(item.user_auth_id), {}).get("avatar", ""),
                "user_auth_id": item.user_auth_id,
                "is_registered_user": bool(item.user_auth_id),
                "category": item.category,
                "rating": item.rating,
                "subject": item.subject,
                "message": item.message,
                "status": item.status,
                "admin_reply": item.admin_reply,
                "created_at": item.created_at,
                "replied_at": item.replied_at,
            }
            for item in rows
        ])

    def patch(self, request):
        message_id = request.data.get("id")
        action = str(request.data.get("action", "")).strip()
        item = get_object_or_404(ContactMessage, pk=message_id)

        if action == "read":
            if item.status == ContactMessage.Status.NEW:
                item.status = ContactMessage.Status.READ
                item.save(update_fields=("status", "updated_at"))
            return Response({"id": item.id, "status": item.status})

        if action != "reply":
            return Response({"detail": "Unsupported action."}, status=status.HTTP_400_BAD_REQUEST)
        reply = str(request.data.get("reply", "")).strip()
        if not reply:
            return Response({"detail": "Write a reply before sending."}, status=status.HTTP_400_BAD_REQUEST)
        if not item.email:
            return Response({"detail": "This submission has no email address to reply to."}, status=status.HTTP_400_BAD_REQUEST)

        subject = f"Re: {item.subject}"
        body = (
            f"Hello {item.name or 'there'},\n\n"
            f"{reply}\n\n"
            "Regards,\nSHIVANYAMS Support\nhello@shivanyams.com"
        )
        try:
            sent = send_mail(
                subject,
                body,
                None,
                [item.email],
                fail_silently=False,
            )
        except Exception as exc:  # noqa: BLE001 - configured email backend boundary
            logging.getLogger(__name__).warning("Contact reply delivery failed: %s", type(exc).__name__)
            return Response(
                {"detail": "Email could not be sent. Please check the backend SMTP email settings and try again."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        if not sent:
            return Response(
                {"detail": "The email provider did not accept the message. Please check SMTP settings."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        item.admin_reply = reply
        item.status = ContactMessage.Status.REPLIED
        item.replied_at = timezone.now()
        item.save(update_fields=("admin_reply", "status", "replied_at", "updated_at"))
        return Response({"id": item.id, "status": item.status, "replied_at": item.replied_at})
