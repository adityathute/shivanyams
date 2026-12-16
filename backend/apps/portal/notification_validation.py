# File Location: shivanyams/backend/apps/portal/notification_validation.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 9a4b70af2527b622f2974e543dca72c89e528625
# Cleanup Status: Cleanup Pending
# Cleanup Info: Review-only validation using the existing import preparation service. UI/SDK/CSS: 0.
"""Validate draft documents without saving or publishing them."""

import json
from types import SimpleNamespace

from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.portal.data.notification_sources import MONITORED_CATEGORIES
from apps.portal.models import Post
from apps.portal.post_transfer import (
    MAX_BYTES,
    contract,
    inspect_value,
    limit_structure,
    prepare,
)


def validate_document(document, mode="create", target_id=None):
    """Run the same schema and semantic checks as import, in a rolled-back transaction."""
    if mode not in ("create", "update"):
        raise ValidationError({"mode": "Choose create or update."})
    if (not isinstance(document, dict) or not isinstance(document.get("category"), str)
            or document["category"] not in MONITORED_CATEGORIES):
        raise ValidationError({"category": "Select a monitored category."})
    limit_structure(document)
    if len(json.dumps(document, ensure_ascii=False).encode("utf-8")) > MAX_BYTES:
        raise ValidationError({"file": "Maximum file size is 2 MB."})
    inspect_value(document, contract(document["category"]))
    post = document["post"]
    for language in ("en", "mr", "hi"):
        if not post.get(f"title_{language}", "").strip():
            raise ValidationError({f"title_{language}": "Title required in all three languages."})
    if mode == "create" and target_id is not None:
        raise ValidationError({"target_id": "Target is only supported for updates."})
    if mode == "update" and (type(target_id) is not int or target_id < 1):
        raise ValidationError({"target_id": "Select an explicit existing post ID."})
    request = SimpleNamespace(
        data=document,
        query_params={"target_id": str(target_id)} if target_id is not None else {},
    )
    with transaction.atomic():
        if target_id is not None:
            target = Post.objects.select_for_update().filter(
                pk=target_id, category__slug=document["category"],
            ).first()
            if target is None or target.slug != post["slug"]:
                raise ValidationError({"slug": "Update must preserve the selected post category and slug."})
        category, writer, _ = prepare(request, document, mode=mode)
        result = {
            "schema_valid": True,
            "serializer_valid": True,
            "category": category.slug,
            "mode": mode,
            "slug": post["slug"],
            "target_id": writer.instance.pk if writer.instance else None,
            "source_facts_verified": False,
            "translations_verified": False,
            "duplicate_review_required": True,
            "manual_review_required": True,
            "ready_to_publish": False,
        }
        transaction.set_rollback(True)
    return result
