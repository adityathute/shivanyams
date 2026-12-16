# File Location: shivanyams/backend/apps/portal/notification_matching.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 123738a2de0c82241ffbde752246de289ebe1945
# Cleanup Status: Cleanup Pending
# Cleanup Info: Conservative existing-post and relationship suggestions; integration pending. UI/SDK/CSS: 0.
"""Build review-only matching decisions; never mutate posts or relationships."""

from apps.portal.workflow import WORKFLOW_CATEGORY_PAIRS, WORKFLOW_RELATION_TYPES


def workflow_compatible(left, right):
    return (left, right) in WORKFLOW_CATEGORY_PAIRS or (right, left) in WORKFLOW_CATEGORY_PAIRS


def review_matches(index, category, matches, relations):
    """Use exact identity signals and one-hop existing workflow links only."""
    direct = {row["post_id"]: row for row in matches}
    targets = [row for row in matches if row["same_category"]]
    related = {}
    for row in matches:
        if not row["same_category"] and workflow_compatible(category, row["category"]):
            related[row["post_id"]] = {
                "post_id": row["post_id"], "slug": row["slug"],
                "category": row["category"], "status": row["status"],
                "evidence": ["direct:" + signal for signal in row["signals"]],
            }
    for source_id, target_id, relation_type in relations:
        if relation_type not in WORKFLOW_RELATION_TYPES:
            continue
        for anchor_id, neighbour_id in ((source_id, target_id), (target_id, source_id)):
            if anchor_id not in direct or neighbour_id not in index.posts:
                continue
            anchor, neighbour = index.posts[anchor_id], index.posts[neighbour_id]
            if not workflow_compatible(anchor.category, neighbour.category):
                continue
            if not workflow_compatible(category, neighbour.category):
                continue
            row = related.setdefault(neighbour_id, {
                "post_id": neighbour.id, "slug": neighbour.slug,
                "category": neighbour.category, "status": neighbour.status, "evidence": [],
            })
            evidence = f"existing_relation:{anchor_id}:{relation_type}"
            if evidence not in row["evidence"]:
                row["evidence"].append(evidence)
    if len(targets) > 1:
        decision = "ambiguous_existing_posts"
    elif targets:
        decision = "review_possible_update"
    elif related or matches:
        decision = "review_new_post_and_references"
    else:
        decision = "review_unmatched_candidate"
    return {
        "decision": decision,
        "possible_update_targets": targets,
        "related_workflow_posts": sorted(related.values(), key=lambda row: row["post_id"]),
        "other_cross_category_matches": [
            row for row in matches if not row["same_category"] and row["post_id"] not in related
        ],
        "manual_review_required": True,
        "automatic_update_allowed": False,
    }
