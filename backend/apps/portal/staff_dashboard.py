"""Staff workspace and verified identity checks; live Post writes remain admin-only."""
from datetime import timedelta

from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Category, PortalStaff, Post, StaffSubmission
from .permissions import IsPortalIdentity
from .public_content import public_post_filter
from .staff_access import (
    IMPLEMENTED_STAFF_PERMISSIONS,
    STAFF_CATEGORIES,
    STAFF_PERMISSIONS,
    valid_identity,
    validate_grants,
)
from .staff_management import PAGE_SIZE, page_number


def current_staff(request):
    """Use the verified Auth identity, never a client-supplied owner ID."""
    user = request.user
    if not getattr(user, "is_authenticated", False):
        return None
    identity = getattr(user, "id", None)
    data = getattr(user, "auth_data", None)
    if not valid_identity(identity) or not isinstance(data, dict):
        return None
    roles = data.get("roles")
    if (not isinstance(roles, list) or any(not isinstance(role, str) for role in roles)
            or "admin" in roles or data.get("email_verified") is not True
            or data.get("is_deletion_scheduled") is not False):
        return None
    staff = PortalStaff.objects.filter(pk=identity, is_active=True).first()
    if staff is None:
        return None
    try:
        permissions = validate_grants(staff.permissions, STAFF_PERMISSIONS, "permissions")
        categories = validate_grants(staff.categories, STAFF_CATEGORIES, "categories")
    except ValidationError:
        return None
    active_categories = set(Category.objects.filter(slug__in=categories, is_active=True).values_list("slug", flat=True))
    return staff, [value for value in permissions if value in IMPLEMENTED_STAFF_PERMISSIONS], [value for value in categories if value in active_categories]


class PrivateStaffView(APIView):
    permission_classes = (IsPortalIdentity,)

    def finalize_response(self, request, response, *args, **kwargs):
        result = super().finalize_response(request, response, *args, **kwargs)
        result["Cache-Control"] = "private, no-store"
        return result


class StaffAccess(PrivateStaffView):
    def get(self, request):
        access = current_staff(request)
        if access is None:
            return Response({"available": False, "welcome_pending": False})
        staff = access[0]
        return Response({
            "available": True,
            "welcome_pending": staff.welcome_completed_at is None,
            "display_name": staff.display_name,
        })


class StaffWelcome(PrivateStaffView):
    """Acknowledge onboarding for the authenticated staff member only."""

    @transaction.atomic
    def post(self, request):
        if request.query_params or request.data != {}:
            raise ValidationError({"detail": "No welcome parameters are accepted."})
        access = current_staff(request)
        if access is None:
            raise PermissionDenied("Active staff access is required.")
        staff = PortalStaff.objects.select_for_update().filter(pk=access[0].pk).first()
        if staff is None or current_staff(request) is None:
            raise PermissionDenied("Active staff access is required.")
        if staff.welcome_completed_at is None:
            staff.welcome_completed_at = timezone.now()
            staff.save(update_fields=["welcome_completed_at"])
        return Response({"welcome_pending": False})


class StaffDashboard(PrivateStaffView):
    def get(self, request):
        access = current_staff(request)
        if access is None:
            raise PermissionDenied("Active staff access is required.")
        staff, permissions, categories = access
        if set(request.query_params) - {"page", "page_size", "q", "status", "category", "active", "changed", "sort", "scope"}:
            raise ValidationError({"filters": "Unsupported staff dashboard filter."})
        page = page_number(request.query_params.get("page", "1"))
        term = request.query_params.get("q", "").strip()
        status = request.query_params.get("status", "all")
        category = request.query_params.get("category", "all")
        scope = request.query_params.get("scope", "mine")
        if scope not in ("mine", "all"):
            raise ValidationError({"scope": "Invalid post scope."})
        active = request.query_params.get("active", "all")
        changed = request.query_params.get("changed", "all")
        sort = request.query_params.get("sort", "updated")
        size = request.query_params.get("page_size", str(PAGE_SIZE))
        orders = {"updated": ("-updated_at", "-pk"), "updated_oldest": ("updated_at", "pk"),
                  "newest": ("-published_at", "-pk"), "oldest": ("published_at", "pk"), "title": ("title_en", "pk")}
        if active not in ("all", "active", "inactive") or changed not in ("all", "1", "7", "30") or sort not in orders or size not in ("10", "15", "25", "50"):
            raise ValidationError({"filters": "Invalid staff dashboard filters."})
        size = int(size)
        if (len(term) > 200 or status not in ("all", *Post.Status.values)
                or category not in ("all", *categories)):
            raise ValidationError({"filters": "Invalid staff dashboard filters."})
        permitted = Post.objects.filter(category__slug__in=categories, category__is_active=True)
        ownership = Q(owner_auth_id=staff.auth_user_id)
        # Other creators' drafts and non-public posts remain private in either scope.
        visible = permitted.filter(ownership | public_post_filter()) if scope == "all" else permitted.filter(ownership)
        counts = visible.aggregate(total=Count("pk"), **{
            value: Count("pk", filter=Q(status=value)) for value in Post.Status.values
        })
        published_total = visible.filter(public_post_filter()).count()
        posts = visible
        if term:
            posts = posts.filter(Q(title_en__icontains=term) | Q(title_mr__icontains=term)
                                 | Q(title_hi__icontains=term) | Q(slug__icontains=term))
        if status != "all":
            posts = posts.filter(status=status)
        if category != "all":
            posts = posts.filter(category__slug=category)
        if active != "all":
            posts = posts.filter(is_active=active == "active")
        if changed != "all":
            posts = posts.filter(updated_at__gte=timezone.now() - timedelta(days=int(changed)))
        rows = list(posts.order_by(*orders[sort]).values(
            "id", "title_en", "slug", "category__slug", "status", "is_active", "created_at", "updated_at", "published_at",
            "owner_auth_id",
        )[(page - 1) * size:page * size])
        for row in rows:
            row["is_own"] = row.pop("owner_auth_id") == staff.auth_user_id
        return Response({
            "scope": scope,
            "display_name": staff.display_name,
            "welcome_pending": staff.welcome_completed_at is None,
            "configured_permissions": permissions, "categories": categories,
            "feature_access_enabled": False, "submission_workflow_enabled": True, "counts": counts,
            "submission_counts": dict(StaffSubmission.objects.filter(
                author_auth_id=staff.auth_user_id, category_slug__in=categories
            ).order_by().values("status").annotate(total=Count("pk")).values_list("status", "total")),
            "page": page, "page_size": size, "total": posts.count(), "published_total": published_total, "rows": rows,
        })
