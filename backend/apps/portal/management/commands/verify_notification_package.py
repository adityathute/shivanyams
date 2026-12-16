"""Check a saved review package against current notification and import state."""

import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from rest_framework.exceptions import ValidationError

from apps.portal.models import ContentNotification
from apps.portal.notification_integrity import (
    check_post_matches,
    verify_package_revision,
)
from apps.portal.notification_validation import validate_document
from apps.portal.post_transfer import MAX_BYTES


class Command(BaseCommand):
    help = "Revalidate a generated package before manual import; no writes."

    def add_arguments(self, parser):
        parser.add_argument("input")
        parser.add_argument("--target-id", type=int)

    def handle(self, *args, **options):
        try:
            with Path(options["input"]).open("rb") as stream:
                raw = stream.read(MAX_BYTES + 1)
            if len(raw) > MAX_BYTES:
                raise ValueError("Package exceeds size limit")
            package = json.loads(raw.decode("utf-8-sig"))
            notice = ContentNotification.objects.get(pk=package["review"]["notice_id"], document_type="pdf")
            revision = verify_package_revision(notice, package)
            document = package["document"]
            target_id = options["target_id"]
            matches = check_post_matches(
                notice, document["category"], target_id,
                title=document["post"]["title_en"], slug=document["post"]["slug"],
            )
            validation = validate_document(document, "update" if target_id is not None else "create", target_id)
            self.stdout.write(json.dumps({
                "notice_revision": revision, "matches": matches, "validation": validation,
                "manual_review_required": True,
            }, ensure_ascii=True, indent=2))
        except (ContentNotification.DoesNotExist, OSError, ValueError, KeyError,
                TypeError, ValidationError, RecursionError) as exc:
            raise CommandError("Package verification failed: " + str(exc)) from exc
