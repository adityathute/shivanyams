"""Staff workspace and verified identity checks; live Post writes remain admin-only."""
from datetime import timedelta

from django.db import transaction
from django.db.models import BooleanField, Count, DateTimeField, F, Q, Value
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .admin_identity import author_names, enrich_post_authors
from .content_audit_score import saved_score_index
from .content_versions import label, live_label, post_label
from .models import Category, PortalStaff, Post, StaffSubmission
from .permissions import IsPortalIdentity
from .post_table_metadata import enrich_post_rows, score_document
from .public_content import public_post_filter
from .staff_access import (
    STAFF_CATEGORIES,
    STAFF_PERMISSIONS,
    effective_grants,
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
    permissions, categories = effective_grants(staff)
    return staff, permissions, [value for value in categories if value in active_categories]


class PrivateStaffView(APIView):
    permission_classes = (IsPortalIdentity,)

    def finalize_response(self, request, response, *args, **kwargs):
        result = super().finalize_response(request, response, *args, **kwargs)
        result["Cache-Control"] = "private, no-store"
        return result


def welcome_pending(staff):
    """One fixed v1.4.0 celebration, independent of later version bumps."""
    return staff.welcome_completed_at is None or staff.welcome_v140_completed_at is None


class StaffAccess(PrivateStaffView):
    def get(self, request):
        access = current_staff(request)
        if access is None:
            return Response({"available": False, "welcome_pending": False})
        staff = access[0]
        return Response({
            "available": True,
            "welcome_pending": welcome_pending(staff),
            "display_name": staff.display_name,
            "role": staff.role,
            "permissions": access[1],
            "categories": access[2],
        })


class StaffWelcome(PrivateStaffView):
    """Acknowledge onboarding and the v1.4.0 celebration for this account only."""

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
        completed_at = timezone.now()
        fields = []
        if staff.welcome_completed_at is None:
            staff.welcome_completed_at = completed_at
            fields.append("welcome_completed_at")
        if staff.welcome_v140_completed_at is None:
            staff.welcome_v140_completed_at = completed_at
            fields.append("welcome_v140_completed_at")
        if fields:
            staff.save(update_fields=fields)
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
        if active not in ("all", "active", "inactive") or changed not in ("all", "1", "7", "30") or sort not in (*orders, "views", "views_asc", "seo_asc", "seo_desc", "audit_asc", "audit_desc") or size not in ("10", "15", "25", "50"):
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
        proposals = StaffSubmission.objects.filter(author_auth_id=staff.auth_user_id, category_slug__in=categories).exclude(status="published").exclude(events__action="discard")
        table_total = counts["total"] + proposals.count()
        posts = visible
        id_text = term.removeprefix("#")
        post_id = int(id_text) if id_text.isascii() and id_text.isdigit() and len(id_text) <= 19 else None
        if post_id is not None and not 0 < post_id <= 9223372036854775807:
            post_id = None
        if term.startswith("#") and id_text.isascii() and id_text.isdigit():
            posts = posts.filter(pk=post_id) if post_id is not None else posts.none()
            proposals = proposals.none()
        elif term:
            match = Q(title_en__icontains=term) | Q(title_mr__icontains=term) | Q(title_hi__icontains=term) | Q(slug__icontains=term)
            if post_id is not None:
                match |= Q(pk=post_id)
            posts = posts.filter(match)
            proposals = proposals.filter(Q(title__icontains=term) | Q(slug__icontains=term)
                                         | Q(document__post__title_mr__icontains=term) | Q(document__post__title_hi__icontains=term))
        if status != "all":
            posts = posts.filter(status=status)
            proposals = proposals.filter(status=status)
        if category != "all":
            posts = posts.filter(category__slug=category)
            proposals = proposals.filter(category_slug=category)
        if active != "all":
            posts = posts.filter(is_active=active == "active")
            if active == "active":
                proposals = proposals.none()
        if changed != "all":
            since = timezone.now() - timedelta(days=int(changed))
            posts = posts.filter(updated_at__gte=since)
            proposals = proposals.filter(updated_at__gte=since)
        # The combined visible page is selected in the database, without retrieving all documents.
        post_rows = posts.order_by().values(
            row_kind=Value("post"), row_id=F("pk"), row_title=F("title_en"),
            row_slug=F("slug"), row_category=F("category__slug"), row_status=F("status"),
            row_active=F("is_active"), row_created=F("created_at"), row_updated=F("updated_at"),
            row_published=F("published_at"), row_owner=F("owner_auth_id"),
            row_views=F("views_count"), row_author=F("author_label"),
            row_major=F("content_major"), row_minor=F("content_minor"),
        )
        proposal_rows = proposals.order_by().values(
            row_kind=Value("submission"), row_id=F("pk"), row_title=F("title"),
            row_slug=F("slug"), row_category=F("category_slug"), row_status=F("status"),
            row_active=Value(False, output_field=BooleanField()), row_created=F("created_at"), row_updated=F("updated_at"),
            row_published=Value(None, output_field=DateTimeField()), row_owner=F("author_auth_id"),
            row_views=Value(0), row_author=F("author_label"),
            row_major=F("content_major"), row_minor=F("content_minor"),
        )
        order = {
            "updated": ("-row_updated", "-row_id"), "updated_oldest": ("row_updated", "row_id"),
            "newest": ("-row_published", "-row_id"), "oldest": ("row_published", "row_id"),
            "title": ("row_title", "row_id"),
            "views": ("-row_views", "-row_updated", "-row_id"),
            "views_asc": ("row_views", "-row_updated", "-row_id"),
        }.get(sort, ("-row_updated", "-row_id"))
        combined = post_rows.union(proposal_rows, all=True).order_by(*order, "row_kind")
        if sort.startswith(("seo_", "audit_")):
            # Rank compact permission-scoped rows before taking the page.
            # SEO uses the same revision-keyed cache as the displayed table.
            candidates = list(combined.iterator(chunk_size=250))
            metrics = {}
            if sort.startswith("seo_"):
                post_items = [{"id": item["row_id"], "updated_at": item["row_updated"]} for item in candidates if item["row_kind"] == "post"]
                for start in range(0, len(post_items), 50):
                    enrich_post_rows(post_items[start:start + 50])
                metrics.update({("post", item["id"]): item["seo_score"] for item in post_items})
                for item in proposals.only("id", "category_slug", "document").iterator(chunk_size=50):
                    metrics[("submission", item.pk)] = score_document(item.category_slug, item.document.get("post", {}))
            else:
                saved, _ = saved_score_index()
                for item in candidates:
                    if item["row_kind"] == "post" and item["row_status"] == Post.Status.PUBLISHED and item["row_active"] and item["row_published"]:
                        metrics[("post", item["row_id"])] = saved.get(str(item["row_id"]), {}).get("score")
            descending = sort.endswith("_desc")

            def rank(item):
                value = metrics.get((item["row_kind"], item["row_id"]))
                return (value is None, 0 if value is None else -value if descending else value)

            candidates.sort(key=rank)  # Stable default last-changed order for ties.
            combined = candidates
        rows = [{
            "id": item["row_id"], "row_kind": item["row_kind"], "title_en": item["row_title"],
            "slug": item["row_slug"], "category__slug": item["row_category"], "status": item["row_status"],
            "is_active": item["row_active"], "created_at": item["row_created"], "updated_at": item["row_updated"],
            "published_at": item["row_published"], "is_own": item["row_owner"] == staff.auth_user_id,
            "views_count": item["row_views"], "author_label": item["row_author"] or "Unknown",
            "content_version": label(item["row_major"], item["row_minor"]),
        } for item in combined[(page - 1) * size:page * size]]
        post_entries = [row for row in rows if row["row_kind"] == "post"]
        enrich_post_rows(post_entries)
        enrich_post_authors(post_entries, Post.objects.filter(pk__in=[row["id"] for row in post_entries]).only("id", "owner_auth_id", "author_label"))
        private = StaffSubmission.objects.in_bulk([row["id"] for row in rows if row["row_kind"] == "submission"])
        names = author_names({item.author_auth_id: item.author_label for item in private.values()})
        targets = Post.objects.in_bulk([item.target_post_id for item in private.values() if item.target_post_id])
        active_category_ids = set(Category.objects.filter(slug__in=categories, is_active=True).values_list("pk", flat=True)) if private else set()
        legacy_candidates = Post.objects.in_bulk([row["id"] for row in rows if row["row_kind"] == "post" and row["status"] == "published" and row["content_version"] == "0.01"])
        for row in rows:
            if row["row_kind"] == "post":
                if row["id"] in legacy_candidates:
                    row["content_version"] = post_label(legacy_candidates[row["id"]])
                row["can_edit"] = row["status"] not in ("approved", "rejected") and ("posts.edit_own" if row["is_own"] else "posts.edit_others") in permissions
                row["can_delete"] = False
                continue
            item = private.get(row["id"])
            if item is None:
                row.update(can_edit=False, can_delete=False, seo_score=None)
                continue
            row["author_label"] = names.get(item.author_auth_id, item.author_label or "Unknown staff")
            target = targets.get(item.target_post_id)
            row["live_version"] = live_label(target)
            row["outdated"] = bool(target and (target.content_major, target.content_minor) >= (item.content_major, item.content_minor))
            if item.target_post_id:
                allowed = target is not None and target.status not in ("approved", "rejected") and target.category_id in active_category_ids and (
                    "posts.edit_own" in permissions if target.owner_auth_id == staff.auth_user_id else
                    "posts.edit_others" in permissions and target.is_active and target.status == Post.Status.PUBLISHED and bool(target.published_at)
                )
            else:
                required = {"manual": "posts.create", "json": "posts.import", "zip": "posts.import"}.get(item.source)
                allowed = required in permissions if required else {"posts.create", "posts.import"}.issubset(permissions)
            row["can_edit"] = bool(allowed and item.status in ("draft", "changes_requested", "pending_review"))
            row["can_delete"] = item.status in ("draft", "changes_requested", "pending_review") and "posts.delete_own_drafts" in permissions
            row["seo_score"] = score_document(item.category_slug, item.document.get("post", {}))
            row["revision"] = item.revision
        return Response({
            "scope": scope,
            "display_name": staff.display_name,
            "welcome_pending": welcome_pending(staff),
            "role": staff.role,
            "configured_permissions": permissions, "categories": categories,
            "feature_access_enabled": False, "submission_workflow_enabled": True, "counts": counts,
            "submission_counts": dict(StaffSubmission.objects.filter(
                author_auth_id=staff.auth_user_id, category_slug__in=categories
            ).exclude(events__action="discard").order_by().values("status").annotate(total=Count("pk")).values_list("status", "total")),
            "page": page, "page_size": size, "total": posts.count() + proposals.count(),
            "table_total": table_total, "published_total": published_total, "rows": rows,
        })
