"""Generate a review-only multilingual package for one stored PDF notice."""

import json
from urllib.error import URLError

from django.core.management.base import BaseCommand, CommandError
from rest_framework.exceptions import ValidationError

from apps.portal.models import ContentNotification
from apps.portal.notification_ai import assemble_ai_draft


class Command(BaseCommand):
    help = "Generate one AI-assisted draft package; requires explicit provider configuration."

    def add_arguments(self, parser):
        parser.add_argument("--id", type=int, required=True)
        parser.add_argument("--category", required=True)

    def handle(self, *args, **options):
        try:
            notice = ContentNotification.objects.get(pk=options["id"], document_type="pdf")
            result = assemble_ai_draft(notice, options["category"])
            if not ContentNotification.objects.filter(
                pk=notice.pk, pdf_sha256=notice.pdf_sha256, pdf_error="",
            ).exists():
                raise ValueError("PDF evidence changed during generation")
        except ContentNotification.DoesNotExist as exc:
            raise CommandError("PDF notice not found") from exc
        except (URLError, OSError, KeyError, IndexError, TypeError, ValueError,
                ValidationError, RecursionError) as exc:
            raise CommandError("AI generation failed; check configuration or evidence: "
                               + type(exc).__name__) from exc
        self.stdout.write(json.dumps(result, ensure_ascii=True, indent=2))
