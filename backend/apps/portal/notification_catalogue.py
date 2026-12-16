# File Location: shivanyams/backend/apps/portal/notification_catalogue.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 123738a2de0c82241ffbde752246de289ebe1945
# Cleanup Status: Cleanup Pending
# Cleanup Info: Shared read-only catalogue adapter; ORM integration pending. UI/SDK/CSS: 0.
"""Load post identities for notification review using existing portal models."""

from collections import defaultdict

from apps.portal.data.notification_sources import MONITORED_CATEGORIES
from apps.portal.models import Post, PostLink
from apps.portal.notification_duplicates import DuplicateIndex, PostIdentity

# Document-specific fields; generic homepage and login fields are excluded.
DOCUMENT_FIELDS = (
    "job_details__official_notification_url",
    "scheme_details__guidelines_url",
    "admit_card_details__download_url",
    "article_guide_details__source_url",
    "result_details__result_url",
    "result_details__merit_list_url",
    "result_details__cut_off_url",
    "result_details__scorecard_url",
)


def load_duplicate_index():
    """Include all monitored post statuses; never modify records."""
    posts = Post.objects.filter(category__slug__in=MONITORED_CATEGORIES)
    links = defaultdict(list)
    for post_id, url in PostLink.objects.filter(
        post__category__slug__in=MONITORED_CATEGORIES,
    ).values_list("post_id", "url").iterator(chunk_size=500):
        links[post_id].append(url)
    identities = (
        PostIdentity(
            id=row[0], slug=row[1], category=row[2], status=row[3],
            titles=tuple(row[4:7]), urls=tuple(url for url in (*row[7:], *links[row[0]]) if url),
        )
        for row in posts.values_list(
            "pk", "slug", "category__slug", "status", "title_en", "title_mr", "title_hi",
            *DOCUMENT_FIELDS,
        ).iterator(chunk_size=500)
    )
    index = DuplicateIndex(identities)
    return index
