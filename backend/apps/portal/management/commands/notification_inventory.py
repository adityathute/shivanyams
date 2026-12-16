# File Location: shivanyams/backend/apps/portal/management/commands/notification_inventory.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 99ec2a59b0eb0859a2b3deb674e107ce0d3a8407
# Cleanup Status: Cleanup Pending
# Cleanup Info: Read-only inventory; Django integration testing pending. UI/SDK/CSS: 0.
"""Report all existing posts, including drafts, without modifying any records."""

import json

from django.core.management.base import BaseCommand
from django.db.models import Count

from apps.portal.data.notification_sources import (
    MANUAL_CATEGORIES,
    MONITORED_CATEGORIES,
    SOURCES,
    validate_sources,
)
from apps.portal.models import Post


class Command(BaseCommand):
    help = "Report post counts and proposed notification coverage; no writes or network calls."

    def handle(self, *args, **options):
        validate_sources()
        counts = {slug: 0 for slug in sorted(MONITORED_CATEGORIES | MANUAL_CATEGORIES)}
        for row in Post.objects.values("category__slug").annotate(total=Count("pk")).order_by():
            counts[row["category__slug"]] = row["total"]
        monitored = sum(counts[key] for key in MONITORED_CATEGORIES)
        manual = sum(counts[key] for key in MANUAL_CATEGORIES)
        total = sum(counts.values())
        self.stdout.write(json.dumps({
            "total_posts": total,
            "eligible_for_monitoring": monitored,
            "manual_posts": manual,
            "unclassified_posts": total - monitored - manual,
            "category_counts": counts,
            "pilot_sources": len(SOURCES),
            "active_monitoring": False,
        }, indent=2, ensure_ascii=False))
