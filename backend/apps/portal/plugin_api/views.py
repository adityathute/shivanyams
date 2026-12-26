from django.db.models import Q, Prefetch
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework.throttling import AnonRateThrottle
from rest_framework.exceptions import ValidationError, NotFound
from django.shortcuts import get_object_or_404

from ..models import Category, Post, PostDate, PostLink, ImportantLink, PostRequiredDocument, PostPhotoRequirement, PostSignatureRequirement
from ..public_content import public_post_filter, public_video_filter
from ..public_search import search_public_posts
from .serializers import localized, serialize_post, safe_url
from .deadlines import with_application_status
from .response_cache import TTL, response_key, cache_backend

KINDS = ("jobs", "schemes", "exams", "admit-cards", "results", "guides", "tools", "videos")


class PluginThrottle(AnonRateThrottle):
    scope = "portal_plugin_v1"
    rate = "60/min"


class PluginView(APIView):
    action = None
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [PluginThrottle]

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        response["Cache-Control"] = "no-store"
        return response

    def get(self, request, kind=None, slug=None):
        key = response_key(self.action, request.query_params, kind, slug)
        if key is None:
            response = self.get_uncached(request, kind, slug)
            response['X-Plugin-Cache'] = 'BYPASS'
            return response
        backend = cache_backend()
        cached = backend.get(key)
        if cached is not None:
            response = Response(cached)
            response['X-Plugin-Cache'] = 'HIT'
            return response
        response = self.get_uncached(request, kind, slug)
        if response.status_code == 200 and response_key(self.action, request.query_params, kind, slug) == key:
            backend.set(key, response.data, TTL[self.action])
        response['X-Plugin-Cache'] = 'MISS'
        return response

    def get_uncached(self, request, kind=None, slug=None):
        params = request.query_params
        lang = params.get("lang", "en")
        if lang not in ("en", "mr", "hi"):
            raise ValidationError({"lang": "Use en, mr or hi."})
        if self.action == "health":
            return Response({"status": "ok", "version": "1.0.0"})
        if self.action == "categories":
            return Response({"results": [
                {"slug": c.slug, "name": localized(c, "name", lang)}
                for c in Category.objects.filter(is_active=True, slug__in=KINDS).order_by("sort_order", "slug")
            ]})
        try:
            page = int(params.get("page", 1))
            size = int(params.get("page_size", 10))
        except (ValueError, TypeError):
            raise ValidationError("Invalid pagination.")
        if not 1 <= page <= 10000 or not 1 <= size <= 20:
            raise ValidationError("Page must be 1–10000; page_size must be 1–20.")
        offset = (page - 1) * size
        if self.action == "links":
            qs = ImportantLink.objects.filter(active=True).order_by("sort_order", "id")
            return Response({"count": qs.count(), "page": page, "results": [
                {"name": localized(x, "name", lang), "url": safe_url(x.url)}
                for x in qs[offset:offset + size]
            ]})
        qs = Post.objects.filter(public_post_filter(), category__is_active=True,
                                 category__slug__in=KINDS).filter(
            ~Q(category__slug="videos") | public_video_filter()
        ).select_related("category", "job_details").prefetch_related(
            Prefetch("important_links", queryset=PostLink.objects.filter(is_active=True)),
            "important_dates",
        )
        qs = with_application_status(qs)
        if self.action == "detail":
            if kind not in KINDS:
                raise NotFound()
            return Response(serialize_post(get_object_or_404(qs.prefetch_related(
                "job_details__posts__educations", "job_details__posts__fees",
                Prefetch("required_documents", queryset=PostRequiredDocument.objects.filter(is_active=True)),
                Prefetch("photo_requirements", queryset=PostPhotoRequirement.objects.filter(is_active=True)),
                Prefetch("signature_requirements", queryset=PostSignatureRequirement.objects.filter(is_active=True)),
            ), category__slug=kind, slug=slug), lang, detail=True))
        category = params.get("category", "")
        if category:
            if category not in KINDS:
                raise ValidationError({"category": "Unknown category."})
            qs = qs.filter(category__slug=category)
        if self.action == "search":
            query = params.get("q", "").strip()
            if not 2 <= len(query) <= 100 or "\x00" in query:
                raise ValidationError({"q": "Enter 2–100 characters."})
            qs = search_public_posts(qs, query)
        location = params.get("location", "").strip()
        qualification = params.get("qualification", "").strip()
        if any(len(x) > 100 or "\x00" in x for x in (location, qualification)):
            raise ValidationError("Invalid filter.")
        if location:
            qs = qs.filter(Q(location__icontains=location) | Q(state__icontains=location))
        if qualification:
            qs = qs.filter(category__slug="jobs").filter(
                Q(job_details__educational_qualification__icontains=qualification) |
                Q(job_details__posts__educational_qualification_en__icontains=qualification) |
                Q(job_details__posts__educational_qualification_mr__icontains=qualification) |
                Q(job_details__posts__educational_qualification_hi__icontains=qualification)
            ).distinct()
        status = params.get("application_status", "")
        if status not in ("", "open", "closed", "unknown", "upcoming"):
            raise ValidationError({"application_status": "Use open, closed, unknown or upcoming."})
        if self.action == "open":
            status = "open"
        if status:
            qs = qs.filter(category__slug="jobs", application_status=status)
        qs = qs.order_by("-published_at", "-id")
        return Response({"count": qs.count(), "page": page, "page_size": size, "results": [
            serialize_post(p, lang) for p in qs[offset:offset + size]
        ]})
