"""Content version labels; legacy sequence IDs and workflow revisions stay separate."""
import json

from django.core.serializers.json import DjangoJSONEncoder
from django.db.models import Max

from .models import PostVersion


def label(major, minor):
    return f"{major}.{minor:02d}"


def post_pair(post):
    if post.status == "published" and post.content_major == 0:
        return 1, 0
    return post.content_major, post.content_minor


def post_label(post):
    return label(*post_pair(post))


def version_label(version):
    return label(version.content_major, version.content_minor)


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


def pending_version(post):
    live = post.versions.filter(is_published=True).order_by("-version_number").first()
    return post.versions.filter(is_published=False, version_number__gt=live.version_number if live else 0).order_by("-version_number").first()


def baseline(post, snapshot, actor):
    """Save an existing live snapshot if the legacy post has none."""
    live = post.versions.filter(is_published=True).first()
    if live or post.status != "published" or not post.published_at:
        return live
    major, _ = post_pair(post)
    return PostVersion.objects.create(post=post, version_number=sequence(post), payload=snapshot,
                                      content_major=major, content_minor=0, is_published=True,
                                      created_by_auth_id=post.owner_auth_id or actor,
                                      published_at=post.published_at, published_by_auth_id=post.published_by_auth_id)


def save_draft(post, snapshot, actor):
    """Caller holds the post lock. Changed saves append immutable snapshots."""
    latest = post.versions.order_by("-version_number").first()
    if latest and same_snapshot(latest.payload, snapshot):
        return latest
    major, minor = post_pair(post)
    if latest and latest.content_major == major and not latest.is_published:
        minor = latest.content_minor + 1
    else:
        minor = 1
    version = PostVersion.objects.create(post=post, version_number=sequence(post), payload=snapshot,
                                         content_major=major, content_minor=minor, created_by_auth_id=actor)
    if post.status != "published":
        post.content_major, post.content_minor = major, minor
        post.save(update_fields=["content_major", "content_minor"])
    return version


def publish_snapshot(post, snapshot, actor, now, *, author=None, previous_major=None):
    """Append publication; do not rewrite the approved/draft snapshot."""
    last_major = post.versions.filter(published_at__isnull=False).aggregate(last=Max("content_major"))["last"] or 0
    major = max(last_major, post.content_major if previous_major is None else previous_major) + 1
    post.versions.filter(is_published=True).update(is_published=False)
    version = PostVersion.objects.create(post=post, version_number=sequence(post), payload=snapshot,
                                         content_major=major, content_minor=0, is_published=True,
                                         created_by_auth_id=author or actor, published_at=now, published_by_auth_id=actor)
    post.content_major, post.content_minor = major, 0
    post.save(update_fields=["content_major", "content_minor"])
    return version
