# File Location: shivanyams/backend/apps/portal/workflow.py
# References: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2), read-only.
# Repository Commit: 5238db95aac68d1aa6ef4a58fdced4f0a3c55b10
# Cleanup Status: Cleanup Pending
# Cleanup Info: Shared workflow graph and existing publication propagation functions; UI/SDK/custom components/CSS selectors: 0. Runtime verification pending. E: shared publication query predicates or duplicate-query removal; UI/SDK/custom/CSS: 0; local runtime verification pending. H: direct public ancestor lookup and reciprocal query-count regression; UI/SDK/custom/CSS: 0; local verification pending.

"""Shared recruitment workflow relationships and publication services."""

from django.db.models import F, Q, Value
from django.db.models.functions import Greatest

from .models import Post
from .public_content import public_post_filter

# Workflow parents are inferred by category, including older reciprocal links.
# The rank strictly decreases at every step; unrelated links cannot propagate.
WORKFLOW_PARENT_CATEGORIES = {
    "exams": ("jobs",),
    "admit-cards": ("exams",),
    "results": ("admit-cards", "exams"),
}
WORKFLOW_RELATION_TYPES = ("job", "examination", "admit_card", "result", "related")
WORKFLOW_CATEGORY_RANKS = {"jobs": 0, "exams": 1, "admit-cards": 2, "results": 3}
WORKFLOW_CATEGORY_PAIRS = frozenset(
    (parent, child)
    for child, parents in WORKFLOW_PARENT_CATEGORIES.items()
    for parent in parents
)


def published_workflow_parent_ids(post):
    """Collect published ancestors through either stored relationship direction."""
    visited = {post.pk}
    parents = set()
    frontier = [(post.pk, post.category.slug)]
    while frontier:
        post_id, category_slug = frontier.pop()
        allowed = WORKFLOW_PARENT_CATEGORIES.get(category_slug)
        if not allowed:
            continue
        # Select public parent rows directly, rather than fetching relation
        # IDs first and then issuing a second query for their publication state.
        candidates = Post.objects.filter(
            public_post_filter(), category__is_active=True, category__slug__in=allowed,
        ).filter(
            Q(incoming_relations__source_post_id=post_id,
              incoming_relations__relation_type__in=WORKFLOW_RELATION_TYPES)
            | Q(outgoing_relations__target_post_id=post_id,
                outgoing_relations__relation_type__in=WORKFLOW_RELATION_TYPES)
        ).exclude(pk__in=visited).order_by().values_list("pk", "category__slug").distinct()
        for parent_id, parent_category in candidates:
            visited.add(parent_id)
            parents.add(parent_id)
            frontier.append((parent_id, parent_category))
    return parents


def is_public_workflow_post(post):
    return (post.category.slug in WORKFLOW_PARENT_CATEGORIES
            and post.status == Post.Status.PUBLISHED and post.published_at is not None
            and post.is_active and post.category.is_active)


def propagate_parent_publication(parent_ids, now):
    """Refresh published parent dates without applying their pending versions."""
    if not parent_ids:
        return
    Post.objects.filter(
        public_post_filter(), pk__in=parent_ids, category__is_active=True,
    ).update(
        published_at=Greatest(F("published_at"), Value(now)),
        updated_at=Greatest(F("updated_at"), Value(now)),
    )
