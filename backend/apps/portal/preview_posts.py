"""Private, bounded post list for the authenticated creator."""
from django.db.models import Exists, F, OuterRef, Q, Subquery, Value
from django.db.models.functions import Coalesce, Greatest
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .content_versions import (
    label,
    latest_pending_rows,
    live_label,
    pending_versions,
    post_label,
)
from .models import Post, PostVersion, StaffSubmission
from .staff_dashboard import PrivateStaffView, current_staff
from .staff_management import PrivateAdminView
from .staff_submissions import EDITABLE, base_matches, can_prepare, permitted_target


def personal_posts(request, identity, categories=None, staff=None, grants=()):
    state = request.query_params.get("status", "draft")
    if set(request.query_params) - {"status", "page"} or state not in ("all", "edited", *Post.Status.values):
        raise ValidationError({"status": "Invalid sidebar filter."})
    try:
        page = int(request.query_params.get("page", "1"))
        if not 1 <= page <= 100000:
            raise ValueError
    except ValueError:
        raise ValidationError({"page": "Invalid sidebar page."})
    posts = Post.objects.filter(owner_auth_id=identity, category__is_active=True)
    if categories is not None:
        posts = posts.filter(category__slug__in=categories)
    if categories is None:
        posts = posts.annotate(has_pending=Exists(pending_versions().filter(post_id=OuterRef("pk"))))
        edited = Q(status="published", has_pending=True)
        # An admin's imported/edited revisions also belong in their working sidebar.
        if state != "published":
            posts = Post.objects.filter(category__is_active=True).annotate(
                has_pending=Exists(pending_versions().filter(post_id=OuterRef("pk"))),
                pending_author=Subquery(pending_versions().filter(post_id=OuterRef("pk")).order_by("-version_number").values("created_by_auth_id")[:1]),
            ).filter(Q(owner_auth_id=identity) | Q(pending_author=identity))
        if state == "draft":
            posts = posts.filter(Q(status="draft") | edited)
        elif state == "edited":
            posts = posts.filter(edited)
        elif state != "all":
            posts = posts.filter(status=state)
    elif state == "edited":
        posts = posts.none()
    elif state != "all":
        posts = posts.filter(status=state)
    if categories is None and state != "published":
        latest = PostVersion.objects.filter(post_id=OuterRef("pk")).order_by("-version_number")
        posts = posts.annotate(changed=Greatest("updated_at", Coalesce(Subquery(latest.values("updated_at")[:1]), F("updated_at"))),
                               working_major=Coalesce(Subquery(latest.values("content_major")[:1]), F("content_major")),
                               working_minor=Coalesce(Subquery(latest.values("content_minor")[:1]), F("content_minor")))
    else:
        posts = posts.annotate(changed=F("updated_at"), working_major=F("content_major"), working_minor=F("content_minor"))
    rows = posts.order_by().values(
        row_kind=Value("post"), row_id=F("pk"), row_title=F("title_en"), row_slug=F("slug"),
        row_category=F("category__slug"), row_status=F("status"), row_changed=F("changed"),
        row_major=F("content_major"), row_minor=F("content_minor"),
        row_work_major=F("working_major"), row_work_minor=F("working_minor"),
    )
    total = posts.count()
    if categories is not None:
        proposals = StaffSubmission.objects.filter(author_auth_id=identity, category_slug__in=categories).exclude(status="published").exclude(events__action="discard")
        if state == "edited":
            proposals = proposals.filter(status="draft", target_post_id__isnull=False)
        elif state != "all":
            proposals = proposals.filter(status=state)
        total += proposals.count()
        private = proposals.order_by().values(
            row_kind=Value("submission"), row_id=F("pk"), row_title=F("title"), row_slug=F("slug"),
            row_category=F("category_slug"), row_status=F("status"), row_changed=F("updated_at"),
            row_major=F("content_major"), row_minor=F("content_minor"),
            row_work_major=F("content_major"), row_work_minor=F("content_minor"),
        )
        rows = rows.union(private, all=True)
    page_count = max(1, (total + 19) // 20)
    page = min(page, page_count)
    offset = (page - 1) * 20
    data = list(rows.order_by("-row_changed", "-row_id", "row_kind")[offset:offset + 20])
    proposals_by_id = StaffSubmission.objects.in_bulk([row["row_id"] for row in data if row["row_kind"] == "submission"])
    post_ids = [row["row_id"] for row in data if row["row_kind"] == "post"]
    post_ids += [item.target_post_id for item in proposals_by_id.values() if item.target_post_id]
    posts_by_id = Post.objects.select_related("category").in_bulk(post_ids)
    # Fetch the newest saved snapshot only for the visible Admin page.
    # Staff never receive another account's administrator working version.
    pending_by_post = {}
    if categories is None and state != "published":
        pending_by_post = latest_pending_rows(post_ids)
    for row in data:
        major, minor = row.pop("row_major"), row.pop("row_minor")
        working_major, working_minor = row.pop("row_work_major"), row.pop("row_work_minor")
        target_id = row["row_id"] if row["row_kind"] == "post" else proposals_by_id[row["row_id"]].target_post_id
        target = posts_by_id.get(target_id)
        row["live_version"] = live_label(target) if categories is None or (target and target.category.slug in categories and target.category.is_active) else None
        row["content_version"] = post_label(target) if row["row_kind"] == "post" and target else label(major, minor)
        row["working_version"] = label(working_major, working_minor) if (working_major, working_minor) != (major, minor) else row["content_version"]
        if categories is None:
            row["can_edit"] = True
            row["preview_live"] = state == "published"
            pending = pending_by_post.get(target_id)
            if pending:
                row["working_version"] = label(pending.content_major, pending.content_minor)
                if isinstance(pending.payload, dict):
                    row["row_title"] = pending.payload.get("title_en") or row["row_title"]
                if row["row_status"] == "published":
                    row["row_status"] = "edited"
        else:
            item = proposals_by_id.get(row["row_id"]) if row["row_kind"] == "submission" else None
            if item and item.target_post_id and row["row_status"] == "draft":
                row["row_status"] = "edited"
            allowed = False
            if target:
                try:
                    permitted_target(target, staff, grants, categories)
                    allowed = not item or base_matches(item, target)
                except PermissionDenied:
                    pass
            elif item and not item.target_post_id:
                allowed = can_prepare(item, grants)
            row["can_edit"] = bool(allowed and (not item or item.status in (*EDITABLE, "pending_review")))
    return Response({"total": total, "rows": data, "page": page, "page_count": page_count})


class AdminPreviewPosts(PrivateAdminView):
    def get(self, request):
        return personal_posts(request, str(request.user.id))


class StaffPreviewPosts(PrivateStaffView):
    def get(self, request):
        access = current_staff(request)
        if access is None:
            raise PermissionDenied("Active staff access is required.")
        staff, grants, categories = access
        return personal_posts(request, staff.auth_user_id, categories, staff, grants)
