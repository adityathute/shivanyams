"""Bounded process-local cache for public, non-time-sensitive plugin responses."""
import hashlib
import json
from django.core.cache import caches
from django.db.models import Q
from ..models import Category, ImportantLink, Post
from ..public_content import public_post_filter, public_video_filter

TTL = {"categories": 300, "links": 60, "search": 60, "latest": 60, "detail": 120}


def response_key(action, params, kind, slug):
    # Job and mixed-category queries must evaluate deadlines live.
    category = kind if action == "detail" else params.get("category")
    if action not in TTL or (action in ("search", "latest", "detail") and
                              category not in ("schemes", "exams", "admit-cards", "results", "guides", "tools", "videos")):
        return None
    raw = json.dumps([action, kind, slug, sorted(params.lists())], ensure_ascii=False)
    if len(raw) > 2048:
        return None
    digest = hashlib.sha256(raw.encode())
    if action == "categories":
        rows = Category.objects.filter(is_active=True).order_by("pk").values_list(
            "pk", "slug", "name_en", "name_mr", "name_hi", "sort_order")
    elif action == "links":
        rows = ImportantLink.objects.filter(active=True).order_by("pk").values_list(
            "pk", "name_en", "name_mr", "name_hi", "url", "sort_order")
    else:
        posts = Post.objects.filter(public_post_filter(), category__is_active=True,
                                    category__slug=category).filter(
            ~Q(category__slug="videos") | public_video_filter())
        if action == "detail":
            posts = posts.filter(slug=slug)
        rows = posts.order_by("pk").values_list("pk", "updated_at", "published_at", "video_details__updated_at")
    for row in rows.iterator(chunk_size=1000):
        digest.update(repr(row).encode())
        digest.update(b"\n")
    return "portal:plugin:v1:" + digest.hexdigest()


def cache_backend():
    return caches["default"]
