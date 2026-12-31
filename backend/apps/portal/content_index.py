"""Revision-bound exact and bounded lexical catalogue screening."""
from collections import OrderedDict
from hashlib import sha256

from django.db import transaction
from django.db.models import Count, F, Q
from django.utils import timezone

from .duplicate_content import (
    LANGUAGES,
    WORKFLOW,
    narrative_signature,
    substantial_passage,
    title_signature,
)
from .models import (
    ContentComparisonInvalidation,
    ContentIndexKey,
    ContentIndexRevision,
    Post,
)
from .post_table_metadata import normalize
from .public_content import public_post_filter

MAX_MATCH_EVIDENCE = 30
INDEX_VERSION = 10
MAX_NEAR_CANDIDATES = 128


def published():
    return Post.objects.filter(public_post_filter(), category__is_active=True)


def pending_index():
    return published().filter(
        Q(contentindexrevision__isnull=True) |
        ~Q(contentindexrevision__revision=F("updated_at")) |
        ~Q(contentindexrevision__audit_version=INDEX_VERSION)
    ).order_by("pk")


def obsolete_index():
    return ContentIndexRevision.objects.exclude(post_id__in=published().values("pk")).order_by("post_id")


def document_keys(category, data, signatures=None):
    from .management.commands.audit_published_content import DETAILS, located_passages
    detail_key = DETAILS.get(category, ("", ""))[0]
    details = data.get(detail_key) or {}
    keys = {}
    def put(kind, language, value):
        digest = sha256(f"{kind}:{language}:{value}".encode()).hexdigest()
        keys[digest] = {"kind": kind, "language": language, **({"words": len(value.split())} if kind == "passage" else {})}
    for language in LANGUAGES:
        parts = {text for text, _, _ in located_passages({
            "body_" + language: data.get("body_" + language, ""),
            detail_key or "details": details, "faqs": data.get("faqs", []),
            "required_documents": data.get("required_documents", []),
        }, language)}
        for part in parts:
            if substantial_passage(part):
                put("passage", language, part)
        exact, shingles = narrative_signature(parts)
        if signatures is not None:
            signatures[(language, "near narrative")] = shingles
            signatures[(language, "similar topic")] = title_signature(data.get("title_" + language))
        if exact:
            put("narrative", language, exact)
        for field in ("title", "summary", "meta_title", "meta_description"):
            value = normalize(str(data.get(field + "_" + language) or ""))
            if value:
                put(field, language, value)
    return keys


def similarity_keys(signatures):
    return {sha256(f"similarity:{language}:{kind}:{token}".encode()).hexdigest(): (language, kind)
            for (language, kind), tokens in signatures.items() for token in tokens}


def invalidate_neighbours(post_id, changed_keys):
    """Mark old/new shared-key neighbours without serializing their documents."""
    if not changed_keys:
        return
    ids = ContentIndexKey.objects.filter(key__in=changed_keys).exclude(post_id=post_id).order_by("post_id").values_list("post_id", flat=True).distinct()
    stamp = timezone.now()
    batch = []
    for pk in ids.iterator(chunk_size=500):
        batch.append(ContentComparisonInvalidation(post_id=pk, changed_at=stamp))
        if len(batch) == 500:
            ContentComparisonInvalidation.objects.bulk_create(batch, update_conflicts=True, update_fields=["changed_at"], unique_fields=["post"])
            batch.clear()
    if batch:
        ContentComparisonInvalidation.objects.bulk_create(batch, update_conflicts=True, update_fields=["changed_at"], unique_fields=["post"])


@transaction.atomic
def index_post(post_id):
    from .management.commands.audit_published_content import audit_post_document
    post = published().select_related("category").select_for_update(of=("self",)).filter(pk=post_id).first()
    if post is None:
        invalidate_neighbours(post_id, set(ContentIndexKey.objects.filter(post_id=post_id).values_list("key", flat=True)))
        ContentIndexKey.objects.filter(post_id=post_id).delete()
        ContentIndexRevision.objects.filter(post_id=post_id).delete()
        return False
    if ContentIndexRevision.objects.filter(post=post, revision=post.updated_at, audit_version=INDEX_VERSION).exists():
        return False
    signatures = {}
    keys = document_keys(post.category.slug, audit_post_document(post), signatures)
    keys.update(similarity_keys(signatures))
    old_keys = set(ContentIndexKey.objects.filter(post=post).values_list("key", flat=True))
    invalidate_neighbours(post_id, old_keys.symmetric_difference(keys))
    # A change to this document also invalidates its own saved comparison.
    ContentComparisonInvalidation.objects.update_or_create(post_id=post_id, defaults={"changed_at": timezone.now()})
    removed = old_keys - keys.keys()
    added = keys.keys() - old_keys
    if removed:
        ContentIndexKey.objects.filter(post=post, key__in=removed).delete()
    ContentIndexKey.objects.bulk_create([ContentIndexKey(post=post, key=key) for key in added], batch_size=500)
    ContentIndexRevision.objects.update_or_create(post=post, defaults={"revision": post.updated_at, "audit_version": INDEX_VERSION})
    return True


class CandidateSignatures:
    """Bounded, per-maintenance-run cache; never reuse a different revision."""
    def __init__(self, limit=256):
        self.limit = limit
        self.entries = OrderedDict()

    def get(self, key):
        value = self.entries.get(key)
        if value is not None:
            self.entries.move_to_end(key)
        return value

    def put(self, key, value):
        self.entries[key] = value
        self.entries.move_to_end(key)
        while len(self.entries) > self.limit:
            self.entries.popitem(last=False)


def compare_document(category, data, post_id=0, signature_cache=None):
    signatures = {}
    keys = document_keys(category, data, signatures)
    all_posts = published().exclude(pk=post_id)
    current = all_posts.filter(contentindexrevision__revision=F("updated_at"),
                               contentindexrevision__audit_version=INDEX_VERSION)
    total = all_posts.count()
    indexed = current.count()
    matches = ContentIndexKey.objects.filter(post_id__in=current.values("pk"), key__in=keys)
    count = matches.values("post_id").distinct().count()
    evidence = [{"post_id": post, **keys[key]} for post, key in
                matches.order_by("post_id", "key").values_list("post_id", "key")[:MAX_MATCH_EVIDENCE]]
    # Rank global indexed candidates; calculate Jaccard for bounded candidate documents.
    near_keys = similarity_keys(signatures)
    candidates = list(ContentIndexKey.objects.filter(
        post_id__in=current.values("pk"), key__in=near_keys
    ).values("post_id").annotate(overlap=Count("key")).order_by("-overlap", "post_id")
        [:MAX_NEAR_CANDIDATES + 1])
    truncated = len(candidates) > MAX_NEAR_CANDIDATES
    candidate_ids = [item["post_id"] for item in candidates[:MAX_NEAR_CANDIDATES]]
    exact_pairs = set(matches.filter(post_id__in=candidate_ids, key__in=[key for key, item in keys.items() if item["kind"] == "narrative"]).values_list("post_id", "key"))
    exact_languages = {(pk, keys[key]["language"]) for pk, key in exact_pairs}
    near = []
    from .management.commands.audit_published_content import (
        audit_post_document,
        published_audit_posts,
    )
    cache = signature_cache if signature_cache is not None else CandidateSignatures()
    candidates = list(current.filter(pk__in=candidate_ids).values_list("pk", "updated_at", "category__slug"))
    # Skip serialization entirely when no non-exact language can be compared.
    relevant = [(pk, revision, slug) for pk, revision, slug in candidates
                if any(tokens and (pk, lang) not in exact_languages
                       for (lang, kind), tokens in signatures.items())]
    cached = {}
    missing = []
    for pk, revision, slug in relevant:
        other = cache.get((pk, revision, slug))
        if other is None:
            missing.append(pk)
        else:
            cached[pk] = other
    expected = {pk: (revision, slug) for pk, revision, slug in relevant}
    for candidate in published_audit_posts().filter(pk__in=missing).filter(pk__in=current.values("pk")).iterator(chunk_size=16):
        if expected.get(candidate.pk) != (candidate.updated_at, candidate.category.slug):
            continue
        other = {}
        document_keys(candidate.category.slug, audit_post_document(candidate), other)
        cache.put((candidate.pk, candidate.updated_at, candidate.category.slug), other)
        cached[candidate.pk] = other
    for pk, revision, slug in relevant:
        other = cached.get(pk, {})
        for (language, kind), tokens in signatures.items():
            previous = other.get((language, kind), frozenset())
            if (pk, language) in exact_languages or not tokens or not previous:
                continue
            if kind == "similar topic" and category != slug and category in WORKFLOW and slug in WORKFLOW:
                continue
            score = len(tokens & previous) / len(tokens | previous)
            if score >= (0.68 if kind == "near narrative" else 0.80):
                near.append({"post_id": pk, "kind": kind, "language": language, "similarity": round(score * 100)})
    near.sort(key=lambda item: (-item["similarity"], item["post_id"], item["language"], item["kind"]))
    # Determine scoring presence independently of the bounded evidence sample.
    exact_flags = {kind: matches.filter(key__in=[key for key, item in keys.items() if item["kind"] == kind]).exists()
                   for kind in ("passage", "narrative")}
    passage_keys = {key: item for key, item in keys.items() if item["kind"] == "passage"}
    frequencies = dict(matches.filter(key__in=passage_keys).values("key").annotate(total=Count("post_id")).values_list("key", "total"))
    totals = {lang: 0 for lang in LANGUAGES}
    shared = dict(totals)
    for key, item in passage_keys.items():
        lang = item["language"]
        totals[lang] += item["words"]
        if frequencies.get(key, 0) >= 2:
            shared[lang] += item["words"]
    percentages = {lang: round(100 * shared[lang] / totals[lang]) if totals[lang] else 0 for lang in LANGUAGES}
    return {"repeated_passages": len(frequencies), "shared_words": shared, "shared_percentages": percentages,
            "scope": "indexed exact and bounded lexical similarity", "published_posts": total, "indexed_posts": indexed,
            "coverage_complete": indexed == total, "matched_posts": count, "matches": evidence,
            "evidence_limited": matches.count() > MAX_MATCH_EVIDENCE,
            "exact_flags": exact_flags, "near_narrative_found": any(item["kind"] == "near narrative" for item in near),
            "near_matches": near[:MAX_MATCH_EVIDENCE], "candidate_limit_reached": truncated,
            "near_evidence_limited": len(near) > MAX_MATCH_EVIDENCE,
            "limitations": "Exact normalized matching plus bounded lexical candidate screening (128 candidates). Similarity is not semantic verification; Affected neighbours are marked stale; their catalogue scores require a refresh."}
