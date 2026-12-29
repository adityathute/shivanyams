"""Administrator-only staff registry and historical creator lookup."""
from django.db import IntegrityError, transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import AdminIdentity, PortalStaff, PortalStaffAudit, Post, StaffSubmission
from .permissions import IsPortalAdmin
from .staff_access import (
    IMPLEMENTED_STAFF_PERMISSIONS,
    ROLE_CEILINGS,
    ROLE_LABELS,
    ROLE_PRESETS,
    STAFF_CATEGORIES,
    STAFF_PERMISSIONS,
    valid_identity,
    validate_grants,
    validate_role,
    validate_role_permissions,
)
from .statistics_auth import auth_account_page, auth_staff_lookup

PAGE_SIZE = 15


def management_page_size(request, default=PAGE_SIZE, key="page_size"):
    value = request.query_params.get(key, str(default))
    if value not in {"10", "15", "25", "30", "50", "100"}:
        raise ValidationError({key: "Invalid rows per page."})
    return int(value)


def page_number(value):
    try:
        if isinstance(value, bool):
            raise ValueError()
        page = int(value)
        if str(page) != str(value) or not 1 <= page <= 100000:
            raise ValueError()
        return page
    except (TypeError, ValueError) as exc:
        raise ValidationError({"page": "Invalid page."}) from exc


def account_name(request, identity, directory_page=None, *, direct=False):
    """Revalidate identity on Auth; keep the old page contract for existing clients."""
    result = (auth_staff_lookup(request.auth, identity=identity) if direct
              else auth_account_page(request.auth, page_number(directory_page)))
    if not result.get("available"):
        raise ValidationError({"auth_user_id": "Auth directory unavailable. No staff access was changed."})
    rows = [row for row in result.get("results", []) if str(row.get("id")) == identity]
    if len(rows) != 1:
        raise ValidationError({"auth_user_id": "Account not found or no longer eligible."})
    row = rows[0]
    roles = row.get("roles")
    if (row.get("is_active") is not True or row.get("email_verified") is not True
            or not isinstance(roles, list) or any(not isinstance(role, str) for role in roles)
            or "admin" in roles):
        raise ValidationError({"auth_user_id": "Select an active verified non-admin Auth account."})
    return " ".join(
        value.strip() for key in ("first_name", "last_name")
        if isinstance(value := row.get(key), str) and value.strip()
    )[:240]


def configuration(staff):
    return {"is_active": staff.is_active, "permissions": staff.permissions, "categories": staff.categories, "role": staff.role}


def staff_row(staff):
    return {"auth_user_id": staff.auth_user_id, "display_name": staff.display_name,
            **configuration(staff), "created_at": staff.created_at, "updated_at": staff.updated_at,
            "auth_account_status": "not_checked", "feature_access_enabled": False}


def audit(request, staff, action, before):
    PortalStaffAudit.objects.create(
        staff_auth_id=staff.auth_user_id, actor_auth_id=str(request.user.id),
        action=action, before=before, after=configuration(staff),
    )


class PrivateAdminView(APIView):
    permission_classes = (IsPortalAdmin,)

    def finalize_response(self, request, response, *args, **kwargs):
        result = super().finalize_response(request, response, *args, **kwargs)
        result["Cache-Control"] = "private, no-store"
        return result


class AdminStaffRegistry(PrivateAdminView):
    def get(self, request):
        page = page_number(request.query_params.get("page", "1"))
        size = management_page_size(request)
        staff = PortalStaff.objects.order_by("auth_user_id")
        rows = list(staff[(page - 1) * size:page * size])
        counts = dict(Post.objects.filter(owner_auth_id__in=[row.auth_user_id for row in rows])
                      .order_by().values("owner_auth_id").annotate(total=Count("pk"))
                      .values_list("owner_auth_id", "total"))
        return Response({
            "phase": 6, "feature_access_enabled": False, "submission_workflow_enabled": True,
            "permissions": STAFF_PERMISSIONS, "implemented_permissions": IMPLEMENTED_STAFF_PERMISSIONS, "categories": STAFF_CATEGORIES,
            "roles": [{"value": key, "label": ROLE_LABELS[key], "permissions": ROLE_PRESETS[key], "allowed_permissions": ROLE_CEILINGS[key]} for key in ROLE_PRESETS],
            "total": staff.count(), "configured_active": staff.filter(is_active=True).count(),
            "post_counts": Post.objects.filter(owner_auth_id__in=staff.values("auth_user_id")).aggregate(
                total=Count("pk"),
                drafts=Count("pk", filter=Q(status=Post.Status.DRAFT)),
                pending=Count("pk", filter=Q(status=Post.Status.PENDING_REVIEW)),
                approved=Count("pk", filter=Q(status=Post.Status.APPROVED)),
                published=Count("pk", filter=Q(status=Post.Status.PUBLISHED)),
                returned=Count("pk", filter=Q(status=Post.Status.CHANGES_REQUESTED)),
            ),
            "submission_counts": dict(StaffSubmission.objects.exclude(events__action="discard").order_by().values("status")
                                      .annotate(total=Count("pk")).values_list("status", "total")),
            "page": page, "page_size": size,
            "rows": [{**staff_row(row), "created_posts": counts.get(row.auth_user_id, 0)} for row in rows],
        })

    def post(self, request):
        data = request.data
        if (not isinstance(data, dict) or
                (set(data) != {"auth_user_id", "auth_page"} and
                 not (set(data) == {"auth_user_id", "auth_lookup"} and data["auth_lookup"] is True))):
            raise ValidationError({"detail": "Provide an existing Auth account ID and verification method."})
        identity = data["auth_user_id"]
        if not valid_identity(identity) or identity == str(request.user.id):
            raise ValidationError({"auth_user_id": "Invalid staff identity."})
        name = account_name(request, identity, data.get("auth_page"), direct=data.get("auth_lookup") is True)
        try:
            with transaction.atomic():
                staff = PortalStaff.objects.create(auth_user_id=identity, display_name=name)
                audit(request, staff, "created", {})
        except IntegrityError as exc:
            raise ValidationError({"auth_user_id": "Staff profile already exists."}) from exc
        return Response(staff_row(staff), status=201)


class AdminStaffConfiguration(PrivateAdminView):
    def patch(self, request, auth_user_id):
        data = request.data
        required = {"is_active", "permissions", "categories"}
        if (not isinstance(data, dict) or not required <= set(data)
                or set(data) - required - {"auth_page", "auth_lookup", "role"}
                or type(data["is_active"]) is not bool):
            raise ValidationError({"detail": "Provide complete staff access configuration."})
        permissions = validate_grants(data["permissions"], STAFF_PERMISSIONS, "permissions")
        categories = validate_grants(data["categories"], STAFF_CATEGORIES, "categories")
        name = None
        if data["is_active"]:
            direct = data.get("auth_lookup") is True
            if ("auth_lookup" in data and not direct) or (direct and "auth_page" in data) or (not direct and "auth_page" not in data):
                raise ValidationError({"auth_user_id": "Verify the account before enabling access."})
            if not valid_identity(auth_user_id) or auth_user_id == str(request.user.id):
                raise ValidationError({"auth_user_id": "Invalid staff identity."})
            name = account_name(request, auth_user_id, data.get("auth_page"), direct=direct)
        with transaction.atomic():
            staff = get_object_or_404(PortalStaff.objects.select_for_update(), pk=auth_user_id)
            before = configuration(staff)
            role = validate_role(data.get("role", staff.role))
            validate_role_permissions(role, permissions)
            staff.role = role
            staff.is_active = data["is_active"]
            staff.permissions = permissions
            staff.categories = categories
            if name is not None:
                staff.display_name = name
            staff.save()
            if before != configuration(staff):
                audit(request, staff, "configured", before)
        return Response(staff_row(staff))


class AdminPostCreators(PrivateAdminView):
    """Existing Post.owner_auth_id is the original owner; never guess missing identities."""

    def get(self, request):
        page = page_number(request.query_params.get("page", "1"))
        size = management_page_size(request)
        groups = Post.objects.order_by().values("owner_auth_id").annotate(total=Count("pk")).order_by("owner_auth_id")
        rows = list(groups[(page - 1) * size:page * size])
        ids = [row["owner_auth_id"] for row in rows if row["owner_auth_id"]]
        staff = PortalStaff.objects.in_bulk(ids)
        profiles = AdminIdentity.objects.in_bulk(ids)
        for row in rows:
            identity = row["owner_auth_id"]
            member = staff.get(identity)
            profile = profiles.get(identity)
            row["display_name"] = (member.display_name if member else "") or (profile.full_name if profile else "")
            row["staff_registered"] = member is not None
        return Response({"page": page, "page_size": size, "total": groups.count(), "rows": rows})


class AdminCreatorPosts(PrivateAdminView):
    def get(self, request):
        identity = request.query_params.get("auth_user_id")
        if identity != "" and not valid_identity(identity):
            raise ValidationError({"auth_user_id": "Provide a valid creator ID."})
        page = page_number(request.query_params.get("page", "1"))
        size = management_page_size(request)
        posts = Post.objects.filter(owner_auth_id=identity).order_by("-created_at", "-pk")
        rows = list(posts.values("id", "title_en", "slug", "category__slug", "status",
                                 "is_active", "created_at", "published_at")[(page - 1) * size:page * size])
        return Response({"owner_auth_id": identity, "page": page, "page_size": size,
                         "total": posts.count(), "rows": rows})


class AdminStaffAccounts(PrivateAdminView):
    """Expose eligible accounts from the same directory pages used to verify grants."""

    def post(self, request):
        data = request.data
        if not isinstance(data, dict) or set(data) - {"q", "identity", "page"}:
            raise ValidationError("Invalid account lookup.")
        identity, q = data.get("identity", ""), data.get("q", "")
        page = page_number(data.get("page", 1))
        if not isinstance(q, str) or len(q) > 200 or not isinstance(identity, str):
            raise ValidationError("Invalid account lookup.")
        q = q.strip()
        if identity:
            if q or page != 1 or not valid_identity(identity) or identity == str(request.user.id):
                raise ValidationError("Invalid staff identity.")
            get_object_or_404(PortalStaff, pk=identity)
            excluded = []
        else:
            if len(q) < 2:
                raise ValidationError("Enter at least two characters.")
            excluded = list(PortalStaff.objects.values_list("auth_user_id", flat=True)[:5001])
            if len(excluded) > 5000:
                return Response({"available": False, "reason": "Staff directory exceeds the supported lookup limit.", "rows": [], "page": page, "has_next": False})
        result = auth_staff_lookup(request.auth, q=q, identity=identity, page=page, exclude_ids=excluded)
        if not result.get("available"):
            return Response({"available": False, "reason": result.get("reason"), "rows": [], "page": page, "has_next": False})
        rows = []
        excluded_set = set(excluded)
        for row in result["results"]:
            account_id = str(row.get("id") or "")
            roles = row.get("roles")
            if (not valid_identity(account_id) or account_id == str(request.user.id) or account_id in excluded_set
                    or (identity and account_id != identity) or row.get("is_active") is not True
                    or row.get("email_verified") is not True or not isinstance(roles, list)
                    or any(not isinstance(role, str) for role in roles) or "admin" in roles):
                return Response({"available": False, "reason": "Invalid eligible account response.", "rows": [], "page": page, "has_next": False})
            name = " ".join(value.strip() for key in ("first_name", "last_name")
                            if isinstance(value := row.get(key), str) and value.strip())
            rows.append({"auth_user_id": account_id, "display_name": name[:240],
                         "email": str(row.get("email") or "")[:254], "registered": bool(identity)})
        return Response({"available": True, "rows": rows, "page": page, "count": result["count"], "has_next": result["has_next"]})

    def get(self, request):
        page = page_number(request.query_params.get("page", "1"))
        result = auth_account_page(request.auth, page)
        if not result.get("available"):
            return Response({"available": False, "reason": result.get("reason") or "Auth directory unavailable.",
                             "page": page, "has_next": False, "rows": []})
        rows = []
        for row in result.get("results", []):
            identity = str(row.get("id") or "")
            roles = row.get("roles")
            if (not valid_identity(identity) or identity == str(request.user.id)
                    or row.get("is_active") is not True or row.get("email_verified") is not True
                    or not isinstance(roles, list) or any(not isinstance(role, str) for role in roles)
                    or "admin" in roles):
                continue
            name = " ".join(value.strip() for key in ("first_name", "last_name")
                            if isinstance(value := row.get(key), str) and value.strip())
            rows.append({"auth_user_id": identity, "display_name": name[:240],
                         "email": str(row.get("email") or "")[:254]})
        registered = set(PortalStaff.objects.filter(auth_user_id__in=[row["auth_user_id"] for row in rows])
                         .values_list("auth_user_id", flat=True))
        for row in rows:
            row["registered"] = row["auth_user_id"] in registered
        return Response({"available": True, "page": page, "has_next": bool(result.get("has_next")), "rows": rows})


class AdminStaffActivity(PrivateAdminView):
    def get(self, request):
        page = page_number(request.query_params.get("page", "1"))
        size = management_page_size(request)
        events = PortalStaffAudit.objects.order_by("-created_at", "-pk")
        identity = request.query_params.get("auth_user_id")
        if identity is not None:
            if not valid_identity(identity):
                raise ValidationError({"auth_user_id": "Invalid staff identity."})
            events = events.filter(staff_auth_id=identity)
        rows = list(events.values("id", "staff_auth_id", "actor_auth_id", "action", "before", "after", "created_at")
                    [(page - 1) * size:page * size])
        ids = {row[key] for row in rows for key in ("staff_auth_id", "actor_auth_id")}
        staff = PortalStaff.objects.in_bulk(ids)
        profiles = AdminIdentity.objects.in_bulk(ids)
        for row in rows:
            for key, label in (("staff_auth_id", "staff_name"), ("actor_auth_id", "actor_name")):
                member = staff.get(row[key])
                profile = profiles.get(row[key])
                row[label] = (member.display_name if member else "") or (profile.full_name if profile else "")
        return Response({"page": page, "page_size": size, "total": events.count(), "rows": rows})
