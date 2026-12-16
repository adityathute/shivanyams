# File Location: shivanyams/backend/apps/portal/management/commands/match_notification_posts.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 123738a2de0c82241ffbde752246de289ebe1945
# Cleanup Status: Cleanup Pending
# Cleanup Info: Read-only matching command; integration pending. UI/SDK/CSS: 0.
"""Suggest update targets and related workflow posts for one candidate."""

import json

from django.core.management.base import BaseCommand, CommandError
from django.db.models import Q

from apps.portal.data.notification_sources import MONITORED_CATEGORIES
from apps.portal.models import PostRelation
from apps.portal.notification_catalogue import load_duplicate_index
from apps.portal.notification_matching import review_matches
from apps.portal.workflow import WORKFLOW_RELATION_TYPES


class Command(BaseCommand):
    help = "Suggest existing post and workflow matches; no writes or publishing."

    def add_arguments(self, parser):
        parser.add_argument("--category", required=True, choices=sorted(MONITORED_CATEGORIES))
        for key in ("title", "url", "slug"):
            parser.add_argument("--" + key, default="")

    def handle(self, *args, **options):
        if not any(options[key].strip() for key in ("title", "url", "slug")):
            raise CommandError("Provide at least one title, URL or slug")
        index = load_duplicate_index()
        matches = index.match(**{key: options[key] for key in ("category", "title", "url", "slug")})
        ids = [row["post_id"] for row in matches]
        relations = PostRelation.objects.filter(
            Q(source_post_id__in=ids) | Q(target_post_id__in=ids),
            relation_type__in=WORKFLOW_RELATION_TYPES,
        ).order_by().values_list("source_post_id", "target_post_id", "relation_type")
        report = review_matches(index, options["category"], matches, relations.iterator(chunk_size=500))
        report["posts_checked"] = len(index.posts)
        self.stdout.write(json.dumps(report, ensure_ascii=True, indent=2))
