"""Command Center inventory counts and matching, bounded administrator records."""
from django.db.models import CharField, Count, F, Q, Value
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .models import Post, StaffSubmission
from .permissions import IsPortalAdmin
from .public_content import public_post_filter
from .staff_dashboard import PrivateStaffView
from .statistics_records import pagination
from .statistics_scope import edited_posts

DRAFT_POSTS = Q(status__in=(Post.Status.DRAFT, Post.Status.CHANGES_REQUESTED))
PENDING_POSTS = Q(status=Post.Status.PENDING_REVIEW)
DRAFT_SUBMISSIONS = Q(status__in=("draft", "changes_requested"), target_post_id__isnull=True)
PENDING_SUBMISSIONS = Q(status="pending_review")
OPEN_REVISIONS = Q(status__in=("draft", "changes_requested", "pending_review", "approved"),
                   target_post_id__isnull=False)
METRICS = ("drafts", "pending", "edited", "published")


def staff_inventory():
    return StaffSubmission.objects.exclude(events__action="discard")


def edited_inventory(staff):
    proposed = staff.filter(OPEN_REVISIONS).values("target_post_id")
    return Post.objects.filter(public_post_filter()).filter(
        Q(pk__in=edited_posts().values("pk")) | Q(pk__in=proposed),
    )


def inventory_counts():
    # Preserve the existing bounded aggregate queries; never load detail rows here.
    counts = Post.objects.aggregate(
        total=Count("pk"), published=Count("pk", filter=public_post_filter()),
        drafts=Count("pk", filter=DRAFT_POSTS), pending=Count("pk", filter=PENDING_POSTS),
    )
    staff = staff_inventory()
    extra = staff.aggregate(drafts=Count("pk", filter=DRAFT_SUBMISSIONS),
                            pending=Count("pk", filter=PENDING_SUBMISSIONS))
    for key in ("drafts", "pending"):
        counts[key] += extra[key]
    counts["edited"] = edited_inventory(staff).count()
    return counts


def inventory_rows(query, staff=False):
    # Explicit, common projection for SQL UNION; no documents or private IDs of authors.
    return query.order_by().values(
        row_id=F("pk"), row_title=F("title" if staff else "title_en"),
        row_category=F("category_slug" if staff else "category__slug"),
        row_slug=F("slug"), row_status=F("status"), row_updated=F("updated_at"),
        row_source=Value("staff" if staff else "post", output_field=CharField()),
    )


def inventory_query(metric):
    staff = staff_inventory()
    if metric == "published":
        return inventory_rows(Post.objects.filter(public_post_filter()))
    if metric == "edited":
        return inventory_rows(edited_inventory(staff))
    post_filter, staff_filter = ((DRAFT_POSTS, DRAFT_SUBMISSIONS) if metric == "drafts"
                                 else (PENDING_POSTS, PENDING_SUBMISSIONS))
    return inventory_rows(Post.objects.filter(post_filter)).union(
        inventory_rows(staff.filter(staff_filter), staff=True), all=True,
    )


class AdminCommandInventory(PrivateStaffView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request):
        params = request.query_params
        if set(params) - {"metric", "offset", "limit"} or any(
            len(params.getlist(key)) != 1 for key in params
        ):
            raise ValidationError({"filters": "Unsupported or repeated filter."})
        metric = params.get("metric")
        if metric not in METRICS:
            raise ValidationError({"metric": "Invalid inventory metric."})
        offset, limit = pagination(params)
        if limit > 100:
            raise ValidationError({"limit": "Maximum 100 rows."})
        query = inventory_query(metric)
        total = query.count()
        rows = list(query.order_by("-row_updated", "row_source", "row_id")[offset:offset + limit])
        return Response({
            "metric": metric, "checked_at": timezone.now().isoformat(),
            "total": total, "offset": offset, "limit": limit,
            "next_offset": offset + limit if offset + limit < total else None,
            "results": rows,
        })
