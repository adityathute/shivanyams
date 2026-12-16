"""Generate a review-only multilingual package for one stored PDF notice."""

import json
from urllib.error import URLError

from django.core.management.base import BaseCommand, CommandError
from rest_framework.exceptions import ValidationError

from apps.portal.models import ContentNotification, Post
from apps.portal.notification_ai import assemble_ai_draft
from apps.portal.notification_integrity import (
    check_post_matches,
    verify_notice,
)
from apps.portal.notification_validation import validate_document


class Command(BaseCommand):
    help = "Generate one AI-assisted draft package; requires explicit provider configuration."

    def add_arguments(self, parser):
        parser.add_argument("--id", type=int, required=True)
        parser.add_argument("--category", required=True)
        parser.add_argument("--target-id", type=int)

    def handle(self, *args, **options):
        try:
            notice = ContentNotification.objects.get(pk=options["id"], document_type="pdf")
            target_id = options["target_id"]
            target = None
            if target_id is not None:
                target = Post.objects.get(pk=target_id, category__slug=options["category"])
            revision = verify_notice(notice, options["category"])
            check_post_matches(notice, options["category"], target_id)
            result = assemble_ai_draft(notice, options["category"])
            if target is not None:
                result["document"]["post"]["slug"] = target.slug
            result["review"]["notice_revision"] = revision
            result["review"]["matches"] = check_post_matches(
                notice, options["category"], target_id,
                title=result["document"]["post"]["title_en"], slug=result["document"]["post"]["slug"],
            )
            result["validation"] = validate_document(
                result["document"], "update" if target is not None else "create", target_id,
            )
            current = ContentNotification.objects.get(pk=notice.pk)
            if verify_notice(current, options["category"]) != revision:
                raise ValueError("PDF evidence changed during generation")
        except (ContentNotification.DoesNotExist, Post.DoesNotExist) as exc:
            raise CommandError("PDF notice or selected target post not found") from exc
        except (URLError, OSError, KeyError, IndexError, TypeError, ValueError,
                ValidationError, RecursionError) as exc:
            raise CommandError("AI generation failed; check configuration or evidence: "
                               + type(exc).__name__) from exc
        self.stdout.write(json.dumps(result, ensure_ascii=True, indent=2))
