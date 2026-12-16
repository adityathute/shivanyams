# File Location: shivanyams/backend/apps/portal/notification_duplicates.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 9b574e52fa0db6c9f5d198a10bf47ecb22f4fcee
# Cleanup Status: Cleanup Pending
# Cleanup Info: Read-only duplicate signals; database integration pending. UI/SDK/CSS: 0.
"""Conservative duplicate signals, never an automatic merge decision."""

import unicodedata
from collections import defaultdict
from dataclasses import dataclass
from urllib.parse import urlsplit, urlunsplit

from apps.portal.data.notification_sources import MONITORED_CATEGORIES


def normalize_title(value):
    # Preserve combining marks (including Devanagari vowel signs), numbers and years.
    value = unicodedata.normalize("NFC", value).casefold()
    return " ".join(value.split())


def normalize_url(value):
    """Preserve case-sensitive paths, query strings and non-default ports."""
    try:
        parts = urlsplit(value)
        if (
            parts.scheme not in {"https", "http"}
            or not parts.hostname
            or parts.username is not None
            or parts.password is not None
        ):
            return ""
        host = parts.hostname
        if ":" in host:
            host = f"[{host}]"
        port = parts.port
        if port is not None and port != (443 if parts.scheme == "https" else 80):
            host = f"{host}:{port}"
        return urlunsplit((parts.scheme, host, parts.path or "/", parts.query, ""))
    except (ValueError, TypeError):
        return ""


@dataclass(frozen=True)
class PostIdentity:
    id: int
    slug: str
    category: str
    status: str
    titles: tuple[str, ...]
    urls: tuple[str, ...]


class DuplicateIndex:
    """Index existing identities once; return evidence, not publication decisions."""

    def __init__(self, posts):
        self.posts = {}
        self.keys = defaultdict(set)
        for post in posts:
            if post.category not in MONITORED_CATEGORIES:
                continue
            self.posts[post.id] = post
            self.keys[("slug", post.slug)].add(post.id)
            for title in post.titles:
                if normalized := normalize_title(title):
                    self.keys[("title", normalized)].add(post.id)
            for url in post.urls:
                if normalized := normalize_url(url):
                    self.keys[("url", normalized)].add(post.id)

    def match(self, *, category, title="", url="", slug=""):
        if category not in MONITORED_CATEGORIES:
            raise ValueError("Select a monitored category")
        signals = defaultdict(set)
        for kind, value in (
            ("slug", slug), ("title", normalize_title(title)), ("url", normalize_url(url)),
        ):
            if not value:
                continue
            for post_id in self.keys.get((kind, value), ()):
                signals[post_id].add(kind)
        matches = []
        for post_id, reasons in signals.items():
            post = self.posts[post_id]
            same_category = post.category == category
            matches.append({
                "post_id": post.id,
                "slug": post.slug,
                "category": post.category,
                "status": post.status,
                "same_category": same_category,
                "signals": sorted(reasons),
                "classification": "possible_duplicate" if same_category else "cross_category_reference",
            })
        return sorted(matches, key=lambda item: (
            not item["same_category"], "slug" not in item["signals"],
            -len(item["signals"]), item["post_id"],
        ))
