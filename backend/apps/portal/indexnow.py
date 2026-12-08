# File Location: shivanyams/backend/apps/portal/indexnow.py
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2)
# Repository Commit: fd5f93e57b3b483e1cea84e5c9d414ecf91149b8
# Both repositories are read-only references.
# Cleanup Status: Cleanup Pending
# Cleanup Info: Optional bounded best-effort IndexNow submission after committed public changes; no private URLs or content bodies. Runtime pending. E: keep nonfatal IndexNow boundary and existing exception-type-only logging. UI/SDK/CSS: 0. F: Use explicit re.IGNORECASE; matching behavior unchanged. UI/SDK/custom/CSS: 0. Local verification pending. C: Reuse video HTTP URL pattern; retain Python re.match and IGNORECASE. UI/SDK/custom/CSS: 0. New regression execution pending.

import json
import logging
import re
from urllib.parse import quote, urlsplit
from urllib.request import Request, urlopen

from decouple import config
from django.db import transaction

from .models import Post
from .public_content import VIDEO_HTTP_URL_PATTERN

logger = logging.getLogger(__name__)
PUBLIC_CATEGORIES = frozenset(("jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools"))


def public_post_path(post):
    if not (post.status == Post.Status.PUBLISHED and post.published_at and post.is_active and post.category.is_active):
        return None
    category = post.category.slug
    if category not in PUBLIC_CATEGORIES or not post.slug:
        return None
    if category == "videos":
        video = getattr(post, "video_details", None)
        if not video or not any(re.match(VIDEO_HTTP_URL_PATTERN, url or "", re.IGNORECASE) for url in (video.video_url, video.embed_url)):
            return None
    return "/" + category + "/" + quote(post.slug, safe="")


def submit_indexnow(paths):
    """Failure never changes publication status; no network requests by default."""
    key = config("INDEXNOW_KEY", default="").strip()
    site = config("INDEXNOW_SITE_URL", default="").strip().rstrip("/")
    if not key or not site:
        return
    try:
        origin = urlsplit(site)
        if (origin.scheme != "https" or not origin.hostname or origin.username or origin.password
                or origin.path or origin.query or origin.fragment or origin.port not in (None, 443)
                or not re.fullmatch(r"[A-Za-z0-9-]{8,128}", key)):
            logger.warning("IndexNow configuration is invalid; submission skipped")
            return
        urls = sorted({site + path for path in paths if path and re.fullmatch(r"/(?:jobs|schemes|exams|admit-cards|results|guides|videos|tools)/[^/?#]+", path)})
        if not urls:
            return
        for offset in range(0, len(urls), 10000):
            payload = {"host": origin.hostname, "key": key, "keyLocation": site + "/" + key + ".txt", "urlList": urls[offset:offset + 10000]}
            request = Request("https://api.indexnow.org/indexnow", data=json.dumps(payload).encode("utf-8"),
                              headers={"Content-Type": "application/json; charset=utf-8"}, method="POST")
            with urlopen(request, timeout=3) as response:
                if response.status not in (200, 202):
                    logger.warning("IndexNow returned status %s", response.status)
    # Optional post-commit indexing must not turn successful publication into a failure.
    except Exception as exc:  # noqa: BLE001 - best-effort external service boundary
        logger.warning("IndexNow submission failed: %s", type(exc).__name__)


def queue_indexnow(post, previous_path=None, parent_ids=(), removed=False):
    if not config("INDEXNOW_KEY", default="").strip() or not config("INDEXNOW_SITE_URL", default="").strip():
        return
    paths = {previous_path, None if removed else public_post_path(post)}
    parents = Post.objects.filter(pk__in=parent_ids).select_related("category")
    paths.update(public_post_path(parent) for parent in parents)
    if any(paths):
        transaction.on_commit(lambda: submit_indexnow(paths), robust=True)
