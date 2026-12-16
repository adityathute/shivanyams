# File Location: shivanyams/backend/apps/portal/management/commands/check_notification_duplicates.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 9b574e52fa0db6c9f5d198a10bf47ecb22f4fcee
# Cleanup Status: Cleanup Pending
# Cleanup Info: Read-only catalogue matching command; no migrations. UI/SDK/CSS: 0.
"""Inspect one candidate against existing posts without writing to the database."""

import json

from django.core.management.base import BaseCommand, CommandError

from apps.portal.data.notification_sources import MONITORED_CATEGORIES
from apps.portal.notification_catalogue import load_duplicate_index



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
        index = load_duplicate_index()
        matches = index.match(**{key: options[key] for key in ("category", "title", "url", "slug")})
        self.stdout.write(json.dumps({
            "posts_checked": len(index.posts),
            "possible_duplicates": sum(item["same_category"] for item in matches),
            "cross_category_references": sum(not item["same_category"] for item in matches),
            "matches": matches,
            "manual_review_required": True,
        }, ensure_ascii=True, indent=2))
