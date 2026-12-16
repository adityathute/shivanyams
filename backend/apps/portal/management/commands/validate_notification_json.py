# File Location: shivanyams/backend/apps/portal/management/commands/validate_notification_json.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 9a4b70af2527b622f2974e543dca72c89e528625
# Cleanup Status: Cleanup Pending
# Cleanup Info: Manual validation command; no persistent writes. UI/SDK/CSS: 0.
"""Validate an import document or generated review package."""

import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.http import Http404
from rest_framework.exceptions import ValidationError

from apps.portal.notification_validation import validate_document
from apps.portal.post_transfer import MAX_BYTES


class Command(BaseCommand):
    help = "Check notification JSON using the existing import validator without saving."

    def add_arguments(self, parser):
        parser.add_argument("input")
        parser.add_argument("--mode", choices=("create", "update"), default="create")
        parser.add_argument("--target-id", type=int)

    def handle(self, *args, **options):
        try:
            with Path(options["input"]).open("rb") as stream:
                raw = stream.read(MAX_BYTES + 1)
            if len(raw) > MAX_BYTES:
                raise ValueError("Input exceeds 2 MB")
            data = json.loads(raw.decode("utf-8-sig"))
            if isinstance(data, dict) and set(data) == {"document", "review"}:
                data = data["document"]
            result = validate_document(data, options["mode"], options["target_id"])
        except (OSError, ValueError, ValidationError, Http404, RecursionError) as exc:
            raise CommandError(str(exc)) from exc
        self.stdout.write(json.dumps(result, ensure_ascii=True, indent=2))
