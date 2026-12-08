# File Location: shivanyams/backend/apps/portal/workflow.py
# References: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2), read-only.
# Repository Commit: 4a594bbc016d3586a3f1256005c2abb9004a0acd
# Cleanup Status: Cleanup Pending
# Cleanup Info: Shared workflow graph and existing publication propagation functions; UI/SDK/custom components/CSS selectors: 0. Runtime verification pending. E: shared publication query predicates or duplicate-query removal; UI/SDK/custom/CSS: 0; local runtime verification pending.

"""Shared recruitment workflow relationships and publication services."""

from django.db.models import F, Q, Value
from django.db.models.functions import Greatest

from .models import Post, PostRelation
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
        links = PostRelation.objects.filter(
            relation_type__in=WORKFLOW_RELATION_TYPES,
        ).filter(
            Q(source_post_id=post_id, target_post__category__slug__in=allowed)
            | Q(target_post_id=post_id, source_post__category__slug__in=allowed)
        ).values_list("source_post_id", "target_post_id")
        candidate_ids = {
            target if source == post_id else source
            for source, target in links
        } - visited
        candidates = Post.objects.filter(
            public_post_filter(), pk__in=candidate_ids, category__is_active=True,
        ).values_list("pk", "category__slug")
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
