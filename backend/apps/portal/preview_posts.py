"""Private, bounded post list for the authenticated creator."""
from django.db.models import F, OuterRef, Subquery, Value
from django.db.models.functions import Coalesce, Greatest
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .models import Post, PostVersion, StaffSubmission
from .staff_dashboard import PrivateStaffView, current_staff
from .staff_management import PrivateAdminView


def personal_posts(request, identity, categories=None):
    state = request.query_params.get("status", "all")
    if set(request.query_params) - {"status"} or state not in ("all", *Post.Status.values):
        raise ValidationError({"status": "Invalid sidebar filter."})
    posts = Post.objects.filter(owner_auth_id=identity, category__is_active=True)
    if categories is not None:
        posts = posts.filter(category__slug__in=categories)
    if state != "all":
        posts = posts.filter(status=state)
    if categories is None:
        latest = PostVersion.objects.filter(post_id=OuterRef("pk")).order_by("-version_number").values("updated_at")[:1]
        posts = posts.annotate(changed=Greatest("updated_at", Coalesce(Subquery(latest), F("updated_at"))))
    else:
        posts = posts.annotate(changed=F("updated_at"))
    rows = posts.order_by().values(
        row_kind=Value("post"), row_id=F("pk"), row_title=F("title_en"), row_slug=F("slug"),
        row_category=F("category__slug"), row_status=F("status"), row_changed=F("changed"),
    )
    total = posts.count()
    if categories is not None:
        proposals = StaffSubmission.objects.filter(author_auth_id=identity, category_slug__in=categories).exclude(status="published").exclude(events__action="discard")
        if state != "all":
            proposals = proposals.filter(status=state)
        total += proposals.count()
        private = proposals.order_by().values(
            row_kind=Value("submission"), row_id=F("pk"), row_title=F("title"), row_slug=F("slug"),
            row_category=F("category_slug"), row_status=F("status"), row_changed=F("updated_at"),
        )
        rows = rows.union(private, all=True)
    return Response({"total": total, "rows": list(rows.order_by("-row_changed", "-row_id", "row_kind")[:20])})


class AdminPreviewPosts(PrivateAdminView):
    def get(self, request):
        return personal_posts(request, str(request.user.id))


class StaffPreviewPosts(PrivateStaffView):
    def get(self, request):
        access = current_staff(request)
        if access is None:
            raise PermissionDenied("Active staff access is required.")
        staff, _, categories = access
        return personal_posts(request, staff.auth_user_id, categories)
