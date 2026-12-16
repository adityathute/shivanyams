# File Location: shivanyams/backend/apps/portal/notification_review.py
# Repository baseline: 869edbae8b80d9376ad1c972f6521c147b1aa1d8
# Cleanup Status: Cleanup Pending
# Cleanup Info: Private review and validation bridge; delegates import to existing admin workflow.
"""Prepare a candidate-linked draft package without saving any posts."""

import json
from urllib.error import URLError

from decouple import config

from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.portal.models import ContentNotification, Post, PostRelation
from apps.portal.notification_ai import assemble_ai_draft, evidence_pages
from apps.portal.notification_catalogue import load_duplicate_index
from apps.portal.notification_generation import generate_draft
from apps.portal.notification_integrity import (
    check_post_matches,
    verify_notice,
)
from apps.portal.notification_matching import review_matches
from apps.portal.notification_schedule import collection_lock
from apps.portal.notification_validation import validate_document
from apps.portal.permissions import IsPortalAdmin
from apps.portal.post_transfer import MAX_BYTES
from apps.portal.workflow import WORKFLOW_RELATION_TYPES


def ai_configured():
    return (
        config("CONTENT_NOTIFICATION_AI_ENABLED", default=False, cast=bool)
        and bool(config("OPENAI_API_KEY", default=""))
        and bool(config("CONTENT_NOTIFICATION_AI_MODEL", default=""))
    )


class AdminNotificationReview(APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF policy

    def finalize_response(self, request, response, *args, **kwargs):
        result = super().finalize_response(request, response, *args, **kwargs)
        result["Cache-Control"] = "private, no-store"
        return result

    def get(self, request, notice_id):
        notice = get_object_or_404(ContentNotification, pk=notice_id)
        index = load_duplicate_index()
        suggestions = {}
        for category in notice.possible_categories:
            matches = index.match(category=category, title=notice.title, url=notice.source_url)
            ids = [row["post_id"] for row in matches]
            relations = PostRelation.objects.filter(
                Q(source_post_id__in=ids) | Q(target_post_id__in=ids),
                relation_type__in=WORKFLOW_RELATION_TYPES,
            ).order_by().values_list("source_post_id", "target_post_id", "relation_type")
            suggestions[category] = review_matches(index, category, matches, relations)
        return Response({
            "id": notice.pk, "title": notice.title, "source_url": notice.source_url,
            "source_key": notice.source_key, "possible_categories": notice.possible_categories,
            "status": notice.status, "amendment_signals": notice.amendment_signals,
            "previous_title": notice.previous_title, "title_changed_at": notice.title_changed_at,
            "matching_suggestions": suggestions,
            "document_type": notice.document_type,
            "pdf_error": notice.pdf_error, "pdf_checked_at": notice.pdf_checked_at,
            "pdf_changed_at": notice.pdf_changed_at,
            "pdf_pages": [
                {"page": page["page"], "text": page["text"][:4000]}
                for page in notice.pdf_evidence.get("pages", [])[:6]
                if isinstance(page, dict) and isinstance(page.get("text"), str) and "page" in page
            ],
            "ai_configured": ai_configured(),
        })

    def post(self, request, notice_id):
        notice = get_object_or_404(ContentNotification, pk=notice_id)
        data = request.data
        if isinstance(data, dict) and data.get("action") == "ai":
            return self.generate_ai(notice, data)
        if not isinstance(data, dict) or set(data) != {"editorial", "mode", "target_id"}:
            raise ValidationError({"detail": "Provide editorial input, mode and target_id."})
        if len(json.dumps(data, ensure_ascii=False).encode("utf-8")) > MAX_BYTES:
            raise ValidationError({"detail": "Input exceeds 2 MB."})
        editorial = data["editorial"]
        if not isinstance(editorial, dict) or editorial.get("category") not in notice.possible_categories:
            raise ValidationError({"category": "Choose a candidate category."})
        if "source_url" in editorial or "source_key" in editorial:
            raise ValidationError({"source": "Source is bound to the selected notification."})
        try:
            package = generate_draft({
                **editorial, "source_url": notice.source_url, "source_key": notice.source_key,
            })
            validation = validate_document(package["document"], data["mode"], data["target_id"])
        except (ValueError, RecursionError) as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        return Response({"package": package, "validation": validation})

    def generate_ai(self, notice, data):
        if set(data) != {"action", "category", "mode", "target_id"}:
            raise ValidationError({"detail": "Invalid AI generation request."})
        if not ai_configured():
            raise ValidationError({"detail": "AI generation is not configured."})
        category, mode, target_id = data["category"], data["mode"], data["target_id"]
        if (not isinstance(category, str) or category not in notice.possible_categories
                or mode not in ("create", "update")
                or (mode == "create" and target_id is not None)
                or (mode == "update" and (type(target_id) is not int or target_id < 1))):
            raise ValidationError({"detail": "Choose a valid category and import target."})
        try:
            with collection_lock() as acquired:
                if not acquired:
                    raise ValueError("Another collection or generation is running.")
                notice.refresh_from_db()
                revision = verify_notice(notice, category)
                evidence_pages(notice)
                check_post_matches(notice, category, target_id)
                target = (Post.objects.get(pk=target_id, category__slug=category)
                          if target_id is not None else None)
                package = assemble_ai_draft(notice, category)
                if target is not None:
                    package["document"]["post"]["slug"] = target.slug
                package["review"]["notice_revision"] = revision
                package["review"]["matches"] = check_post_matches(
                    notice, category, target_id, title=package["document"]["post"]["title_en"],
                    slug=package["document"]["post"]["slug"],
                )
                validation = validate_document(package["document"], mode, target_id)
                notice.refresh_from_db()
                if verify_notice(notice, category) != revision:
                    raise ValueError("PDF evidence changed during generation.")
        except ValueError as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        except (Post.DoesNotExist, URLError, OSError, KeyError, IndexError, TypeError, RecursionError) as exc:
            raise ValidationError({"detail": "AI generation failed; check source and configuration."}) from exc
        return Response({"package": package, "validation": validation})
