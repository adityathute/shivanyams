"""Exact-match catalogue screening; approximate similarity remains separate."""
from hashlib import sha256

from django.db import transaction
from django.db.models import F

from .duplicate_content import AUDIT_VERSION, LANGUAGES, narrative_signature, substantial_passage
from .models import ContentIndexKey, ContentIndexRevision, Post
from .post_table_metadata import normalize
from .public_content import public_post_filter

MAX_MATCH_EVIDENCE = 30


def published():
    return Post.objects.filter(public_post_filter(), category__is_active=True)


def document_keys(category, data):
    from .management.commands.audit_published_content import DETAILS, located_passages
    detail_key = DETAILS.get(category, ("", ""))[0]
    details = data.get(detail_key) or {}
    keys = {}
    def put(kind, language, value):
        digest = sha256(f"{kind}:{language}:{value}".encode()).hexdigest()
        keys[digest] = {"kind": kind, "language": language}
    for language in LANGUAGES:
        parts = {text for text, _, _ in located_passages({
            "body_" + language: data.get("body_" + language, ""),
            detail_key or "details": details, "faqs": data.get("faqs", []),
            "required_documents": data.get("required_documents", []),
        }, language)}
        for part in parts:
            if substantial_passage(part):
                put("passage", language, part)
        exact, _ = narrative_signature(parts)
        if exact:
            put("narrative", language, exact)
        for field in ("title", "summary", "meta_title", "meta_description"):
            value = normalize(str(data.get(field + "_" + language) or ""))
            if value:
                put(field, language, value)
    return keys


@transaction.atomic
def index_post(post_id):
    from .management.commands.audit_published_content import audit_post_document
    post = published().select_related("category").select_for_update(of=("self",)).filter(pk=post_id).first()
    if post is None:
        ContentIndexKey.objects.filter(post_id=post_id).delete()
        ContentIndexRevision.objects.filter(post_id=post_id).delete()
        return False
    if ContentIndexRevision.objects.filter(post=post, revision=post.updated_at, audit_version=AUDIT_VERSION).exists():
        return False
    keys = document_keys(post.category.slug, audit_post_document(post))
    ContentIndexKey.objects.filter(post=post).delete()
    ContentIndexKey.objects.bulk_create([ContentIndexKey(post=post, key=key) for key in keys], batch_size=500)
    ContentIndexRevision.objects.update_or_create(post=post, defaults={"revision": post.updated_at, "audit_version": AUDIT_VERSION})
    return True


def compare_document(category, data, post_id=0):
    keys = document_keys(category, data)
    all_posts = published().exclude(pk=post_id)
    current = all_posts.filter(contentindexrevision__revision=F("updated_at"),
                               contentindexrevision__audit_version=AUDIT_VERSION)
    total = all_posts.count()
    indexed = current.count()
    matches = ContentIndexKey.objects.filter(post_id__in=current.values("pk"), key__in=keys)
    count = matches.values("post_id").distinct().count()
    evidence = [{"post_id": post, **keys[key]} for post, key in
                matches.order_by("post_id", "key").values_list("post_id", "key")[:MAX_MATCH_EVIDENCE]]
    return {"scope": "indexed exact matching only", "published_posts": total, "indexed_posts": indexed,
            "coverage_complete": indexed == total, "matched_posts": count, "matches": evidence,
            "evidence_limited": matches.count() > MAX_MATCH_EVIDENCE,
            "limitations": "Only exact normalized passages, narratives and metadata; approximate similarity and affected-neighbour refresh are not implemented."}
