# File Location: shivanyams/backend/apps/portal/public_content.py
# References: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2), read-only.
# Repository Commit: 4a594bbc016d3586a3f1256005c2abb9004a0acd
# Cleanup Status: Cleanup Pending
# Cleanup Info: Shared public video URL visibility pattern; three callers retain their existing regex engines. UI/SDK/custom components/CSS selectors: 0. Runtime verification pending. E: shared publication query predicates or duplicate-query removal; UI/SDK/custom/CSS: 0; local runtime verification pending.

"""Shared public content query predicates and policy constants."""

from django.db.models import Q

from .models import Post

VIDEO_HTTP_URL_PATTERN = r"^https?://[^/\s?#]+"


def public_post_filter():
    """Common publication state; category and feature policies remain caller-owned."""
    return Q(status=Post.Status.PUBLISHED, published_at__isnull=False, is_active=True)


def public_video_filter():
    """Require a playable HTTP(S) URL using the existing database regex."""
    return Q(video_details__video_url__iregex=VIDEO_HTTP_URL_PATTERN) | Q(
        video_details__embed_url__iregex=VIDEO_HTTP_URL_PATTERN,
    )
