# File Location: shivanyams/backend/apps/portal/management/commands/generate_notification_json.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 5c6c843d7ac6bf6625e9fa5af52289c62c06e5a4
# Cleanup Status: Cleanup Pending
# Cleanup Info: Manual JSON assembly from editorial input; no writes. UI/SDK/CSS: 0.
"""Build a review package without importing or publishing a post."""

import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from rest_framework.exceptions import ValidationError

from apps.portal.notification_generation import generate_draft
from apps.portal.post_transfer import MAX_BYTES


class Command(BaseCommand):
    help = "Assemble multilingual draft JSON from a local editorial input file."

    def add_arguments(self, parser):
        parser.add_argument("input")

    def handle(self, *args, **options):
        try:
            with Path(options["input"]).open("rb") as stream:
                raw = stream.read(MAX_BYTES + 1)
            if len(raw) > MAX_BYTES:
                raise ValueError("Input exceeds 2 MB")
            result = generate_draft(json.loads(raw.decode("utf-8-sig")))
        except (OSError, ValueError, ValidationError, RecursionError) as exc:
            raise CommandError(str(exc)) from exc
        self.stdout.write(json.dumps(result, ensure_ascii=True, indent=2))
