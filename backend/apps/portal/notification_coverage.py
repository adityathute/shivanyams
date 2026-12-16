# File Location: shivanyams/backend/apps/portal/notification_coverage.py
# Repository baseline: 3c5796de744c287e42c4aef00e9dee40e7fbccee
# Cleanup Status: Cleanup Pending
# Cleanup Info: Read-only post-to-source coverage audit; no arbitrary URL fetching.
"""Map existing posts to configured source hosts without claiming live coverage."""

from collections import Counter, defaultdict
from urllib.parse import urlsplit

from apps.portal.data.notification_sources import MONITORED_CATEGORIES, SOURCES
from apps.portal.models import Post
from apps.portal.notification_catalogue import load_duplicate_index

TEST_SLUG_PREFIXES = ("test-shivanyams-", "qa-demo-")
PLACEHOLDER_HOSTS = frozenset({"example.com", "example.net", "example.org", "localhost"})


def is_test_post(slug):
    return slug.casefold().startswith(TEST_SLUG_PREFIXES)


WEBSITE_FIELDS = (
    "job_details__official_website",
    "scheme_details__official_website",
    "examination_details__official_website",
    "admit_card_details__official_website",
    "result_details__official_website",
)


def safe_host(url):
    if not isinstance(url, str) or not url or any(ord(char) < 32 for char in url) or "\\" in url:
        return None
    try:
        parts = urlsplit(url)
        if (parts.scheme != "https" or not parts.hostname or parts.username is not None
                or parts.password is not None or parts.port not in (None, 443)):
            return None
        host = parts.hostname.rstrip(".")
        if host in PLACEHOLDER_HOSTS or host.endswith((".invalid", ".test", ".localhost", ".example")):
            return None
        return host
    except ValueError:
        return None


def classify_links(category, urls):
    hosts = sorted({host for url in urls if (host := safe_host(url))})
    keys = sorted(source.key for source in SOURCES
                  if category in source.categories and safe_host(source.url) in hosts)
    unknown = sorted(set(hosts) - {safe_host(source.url) for source in SOURCES
                                   if category in source.categories})
    if keys:
        status = "configured_host_match"
    elif hosts:
        status = "source_review_required"
    else:
        status = "no_eligible_https_link"
    return {"status": status, "source_keys": keys, "unmapped_hosts": unknown,
            "https_host_count": len(hosts)}


def coverage_report():
    """Include drafts, identify gaps, and report candidate matches, not live monitoring."""
    index = load_duplicate_index()
    websites = {}
    for row in Post.objects.filter(category__slug__in=MONITORED_CATEGORIES).values_list(
        "pk", *WEBSITE_FIELDS,
    ).iterator(chunk_size=500):
        websites[row[0]] = row[1:]
    rows = []
    source_counts = Counter()
    category_counts = defaultdict(Counter)
    gap_hosts = Counter()
    excluded = 0
    for post in sorted(index.posts.values(), key=lambda item: item.id):
        if is_test_post(post.slug):
            excluded += 1
            continue
        result = classify_links(post.category, (*post.urls, *websites.get(post.id, ())))
        row = {"post_id": post.id, "slug": post.slug, "category": post.category,
               "post_status": post.status, **result}
        rows.append(row)
        source_counts.update(result["source_keys"])
        category_counts[post.category][result["status"]] += 1
        gap_hosts.update(result["unmapped_hosts"])
    return {
        "category_eligible_posts": len(index.posts),
        "excluded_test_posts": excluded,
        "eligible_posts": len(rows),
        "coverage_counts": dict(Counter(row["status"] for row in rows)),
        "category_coverage": {key: dict(value) for key, value in sorted(category_counts.items())},
        "source_post_counts": {source.key: source_counts[source.key] for source in SOURCES},
        "unmapped_host_counts": dict(gap_hosts.most_common()),
        "live_coverage_verified": False,
        "network_requests": 0,
        "posts": rows,
    }
