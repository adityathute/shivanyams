# File Location: shivanyams/backend/apps/portal/notification_review.py
# Repository baseline: 869edbae8b80d9376ad1c972f6521c147b1aa1d8
# Cleanup Status: Cleanup Pending
# Cleanup Info: Private review and validation bridge; delegates import to existing admin workflow.
"""Prepare a candidate-linked draft package without saving any posts."""

import json

from django.shortcuts import get_object_or_404
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.portal.models import ContentNotification
from apps.portal.notification_generation import generate_draft
from apps.portal.notification_validation import validate_document
from apps.portal.permissions import IsPortalAdmin
from apps.portal.post_transfer import MAX_BYTES


class AdminNotificationReview(APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF policy

    def finalize_response(self, request, response, *args, **kwargs):
        result = super().finalize_response(request, response, *args, **kwargs)
        result["Cache-Control"] = "private, no-store"
        return result

    def get(self, request, notice_id):
        notice = get_object_or_404(ContentNotification, pk=notice_id)
        return Response({
            "id": notice.pk, "title": notice.title, "source_url": notice.source_url,
            "source_key": notice.source_key, "possible_categories": notice.possible_categories,
            "status": notice.status,
        })

    def post(self, request, notice_id):
        notice = get_object_or_404(ContentNotification, pk=notice_id)
        data = request.data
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
