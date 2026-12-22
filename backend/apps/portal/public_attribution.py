"""Public byline from confirmed creator and live publication history only."""
from .admin_identity import author_names
from .models import PostVersion


def public_attribution(post):
    # Do not look at unpublished drafts. Previous live publications retain published_at.
    versions = list(PostVersion.objects.filter(post_id=post.pk, published_at__isnull=False)
                    .order_by("-is_published", "-version_number")
                    .values("is_published", "created_by_auth_id", "published_at", "base_version_number")[:2])
    live = versions[0] if versions and versions[0]["is_published"] else None
    # Initial publication is not a subsequent editorial update. A legacy baseline
    # may have a high sequence number, so use actual prior publication evidence.
    updated = bool(live and (len(versions) > 1 or live["base_version_number"] is not None))
    creator_id = post.owner_auth_id
    editor_id = live["created_by_auth_id"] if updated else ""
    fallbacks = {creator_id: post.author_label}
    if editor_id:
        fallbacks.setdefault(editor_id, "")
    names = author_names(fallbacks)

    def public_name(identity):
        if not identity:
            return ""
        value = str(names.get(identity) or "").strip()
        # Never expose account IDs, email fallback or unknown-name placeholders.
        if not value or "@" in value or value == identity or value.casefold() in ("unknown", "unknown user", "unknown creator", "member"):
            return ""
        return value

    return {
        "created_by": public_name(creator_id),
        "created_at": post.created_at,
        "updated_by": public_name(editor_id),
        "updated_at": live["published_at"] if updated else None,
        "same_author": bool(creator_id and editor_id and creator_id == editor_id),
    }
