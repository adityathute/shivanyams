"""Content version labels; legacy sequence IDs and workflow revisions stay separate."""
import json

from django.core.serializers.json import DjangoJSONEncoder
from django.db.models import F, Max, OuterRef, Q, Subquery, Value
from django.db.models.functions import Coalesce
from rest_framework.exceptions import ValidationError

from .models import PostVersion, StaffSubmission, StaffSubmissionEvent


def label(major, minor):
    return f"{major}.{minor:02d}"


def post_pair(post):
    if (post.status == "published" and post.content_major == 0 and post.content_minor == 1
            and not post.versions.filter(published_at__isnull=False).exists()):
        return 1, 0
    return post.content_major, post.content_minor


def post_label(post):
    return label(*post_pair(post))


def version_label(version):
    return label(version.content_major, version.content_minor)


def next_pair(post, *, initial=False):
    """Allocate from all saved revisions, including discarded staff history.

    Every writer for an existing post must hold its SELECT FOR UPDATE lock.
    Workflow events may repeat a label because they refer to the same revision.
    """
    proposals = StaffSubmission.objects.filter(Q(target_post_id=post.pk) | Q(published_post_id=post.pk))
    events = StaffSubmissionEvent.objects.filter(submission__in=proposals)
    maxima = [
        queryset.aggregate(last=Max(F("content_major") * 100 + F("content_minor")))["last"] or 0
        for queryset in (post.versions.all(), proposals, events)
    ]
    if not (initial and max(maxima) == 0 and post.status != "published"):
        major, minor = post_pair(post)
        maxima.append(major * 100 + minor)
    return divmod(max(maxima) + 1, 100)


def advance_pair(major, minor):
    return divmod(major * 100 + minor + 1, 100)


def live_label(post):
    return post_label(post) if post and post.status == "published" and post.published_at and post.is_active else None


def stable_snapshot(value, path=()):
    """Compare content rather than database-generated nested IDs and timestamps."""
    if isinstance(value, dict):
        if any(key in ("configuration", "sections") for key in path):
            return value
        result = {}
        relation = "relation_type" in value and ("target_post_id" in value or "target_post" in value or "post" in value)
        for key, child in value.items():
            if key in ("id", "updated_at", "created_at", "status", "post") or (relation and key == "target_post"):
                continue
            if child is None and key.endswith("_details"):
                continue
            result[key] = stable_snapshot(child, (*path, key))
        if relation:
            result["target_post_id"] = value.get("target_post_id") or (value.get("target_post") or value.get("post") or {}).get("id")
        return result
    if isinstance(value, list):
        return [stable_snapshot(item, path) for item in value]
    return value


def same_snapshot(first, second):
    return json.dumps(stable_snapshot(first), cls=DjangoJSONEncoder, sort_keys=True) == json.dumps(stable_snapshot(second), cls=DjangoJSONEncoder, sort_keys=True)


def sequence(post):
    return (post.versions.aggregate(last=Max("version_number"))["last"] or 0) + 1


def pending_versions():
    """Active working revisions only, never a previously published snapshot."""
    live = PostVersion.objects.filter(post_id=OuterRef("post_id"), is_published=True).order_by("-version_number").values("version_number")[:1]
    return PostVersion.objects.filter(is_published=False, published_at__isnull=True,
                                      version_number__gt=Coalesce(Subquery(live), Value(0)))


def latest_pending_rows(post_ids):
    latest = pending_versions().filter(post_id=OuterRef("post_id")).order_by("-version_number").values("pk")[:1]
    return {row.post_id: row for row in pending_versions().filter(post_id__in=post_ids, pk=Subquery(latest))}


def pending_version(post):
    return pending_versions().filter(post_id=post.pk).order_by("-version_number").first()


def baseline(post, snapshot, actor):
    """Save an existing live snapshot if the legacy post has none."""
    live = post.versions.filter(is_published=True).first()
    if live or post.status != "published" or not post.published_at:
        return live
    major, minor = post_pair(post)
    return PostVersion.objects.create(post=post, version_number=sequence(post), payload=snapshot,
                                      content_major=major, content_minor=minor, is_published=True,
                                      created_by_auth_id=post.owner_auth_id or actor,
                                      published_at=post.published_at, published_by_auth_id=post.published_by_auth_id)


def save_draft(post, snapshot, actor, *, new_version=False):
    """Append audit snapshots while retaining the active working content label."""
    latest = post.versions.order_by("-version_number").first()
    if not new_version and latest and same_snapshot(latest.payload, snapshot):
        return latest
    live = post.versions.filter(is_published=True).first()
    working = latest if latest and not latest.is_published and not latest.published_at else None
    if working and not new_version:
        major, minor = working.content_major, working.content_minor
    else:
        major, minor = next_pair(post, initial=True)
    base_number = latest.base_version_number if latest and not latest.is_published else (live.version_number if live else None)
    version = PostVersion.objects.create(post=post, version_number=sequence(post), payload=snapshot,
                                         content_major=major, content_minor=minor, created_by_auth_id=actor,
                                         base_version_number=base_number)
    if post.status != "published":
        post.content_major, post.content_minor = major, minor
        post.save(update_fields=["content_major", "content_minor"])
    return version


def publish_snapshot(post, snapshot, actor, now, *, author=None, previous_major=None, pair=None):
    """Append a publication event; keep the selected content revision's label."""
    if pair is None:
        latest = pending_version(post)
        if latest and same_snapshot(latest.payload, snapshot):
            pair = (latest.content_major, latest.content_minor)
            author = author or latest.created_by_auth_id
        elif not post.versions.exists() and previous_major == 0:
            pair = (post.content_major, post.content_minor)
        else:
            pair = next_pair(post)
    major, minor = pair
    live = post.versions.filter(is_published=True).first()
    if live and pair <= (live.content_major, live.content_minor):
        raise ValidationError({"detail": "A newer or identical revision is already live. Compare and save a new revision."})
    post.versions.filter(is_published=True).update(is_published=False)
    version = PostVersion.objects.create(post=post, version_number=sequence(post), payload=snapshot,
                                         content_major=major, content_minor=minor, is_published=True,
                                         created_by_auth_id=author or actor, published_at=now, published_by_auth_id=actor,
                                         base_version_number=live.version_number if live else None)
    post.content_major, post.content_minor = major, minor
    post.save(update_fields=["content_major", "content_minor"])
    return version
