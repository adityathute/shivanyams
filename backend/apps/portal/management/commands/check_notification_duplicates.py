# File Location: shivanyams/backend/apps/portal/management/commands/check_notification_duplicates.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 9b574e52fa0db6c9f5d198a10bf47ecb22f4fcee
# Cleanup Status: Cleanup Pending
# Cleanup Info: Read-only catalogue matching command; no migrations. UI/SDK/CSS: 0.
"""Inspect one candidate against existing posts without writing to the database."""

import json
from collections import defaultdict

from django.core.management.base import BaseCommand, CommandError

from apps.portal.data.notification_sources import MONITORED_CATEGORIES
from apps.portal.models import Post, PostLink
from apps.portal.notification_duplicates import DuplicateIndex, PostIdentity

# These are document-specific fields, not generic homepages or login URLs.
DOCUMENT_FIELDS = (
    "job_details__official_notification_url",
    "article_guide_details__source_url",
    "result_details__result_url",
    "result_details__merit_list_url",
    "result_details__cut_off_url",
)


class Command(BaseCommand):
    help = "Check possible duplicate and related candidates; no database writes."

    def add_arguments(self, parser):
        parser.add_argument("--category", required=True, choices=sorted(MONITORED_CATEGORIES))
        parser.add_argument("--title", default="")
        parser.add_argument("--url", default="")
        parser.add_argument("--slug", default="")

    def handle(self, *args, **options):
        if not any(options[key].strip() for key in ("title", "url", "slug")):
            raise CommandError("Provide at least one title, URL or slug")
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
        matches = index.match(**{key: options[key] for key in ("category", "title", "url", "slug")})
        self.stdout.write(json.dumps({
            "posts_checked": len(index.posts),
            "possible_duplicates": sum(item["same_category"] for item in matches),
            "cross_category_references": sum(not item["same_category"] for item in matches),
            "matches": matches,
            "manual_review_required": True,
        }, ensure_ascii=True, indent=2))
