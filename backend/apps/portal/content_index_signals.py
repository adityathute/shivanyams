"""Keep exact fingerprints current after ordinary saved-post transactions."""
import logging

from django.db import transaction
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Post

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
