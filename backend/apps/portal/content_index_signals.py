"""Keep exact fingerprints current after ordinary saved-post transactions."""
import logging

from django.db import transaction
from django.db.models.signals import post_save, pre_delete
from django.dispatch import receiver

from .models import ContentIndexKey, Post

logger = logging.getLogger(__name__)


@receiver(post_save, sender=Post, dispatch_uid="portal.content_index.post_saved")
def post_saved(sender, instance, raw=False, update_fields=None, using=None, **kwargs):
    if raw or (update_fields is not None and "updated_at" not in update_fields
               and not set(update_fields).intersection({"status", "published_at", "is_active", "category", "category_id"})):
        return
    post_id = instance.pk

    def refresh():
        from .content_index import index_post
        try:
            index_post(post_id)
        except Exception:
            # Publication already committed. A missing/stale index is reported as incomplete;
            # the bounded rebuild command can retry without touching published content.
            logger.exception("Content index update failed for post %s", post_id)

    transaction.on_commit(refresh, using=using)


@receiver(pre_delete, sender=Post, dispatch_uid="portal.content_index.post_deleted")
def post_deleted(sender, instance, using=None, **kwargs):
    # Capture neighbours before Django cascades away the fingerprint rows.
    from .content_index import invalidate_neighbours
    keys = set(ContentIndexKey.objects.filter(post_id=instance.pk).values_list("key", flat=True))
    invalidate_neighbours(instance.pk, keys)


def touch_content_revision(post_ids):
    """Mark related-only or bulk writes inside the content mutation transaction."""
    from django.utils import timezone
    return Post.objects.filter(pk__in=post_ids).update(updated_at=timezone.now())
