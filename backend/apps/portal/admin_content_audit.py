"""Manual admin-only audit; never publish, fetch source URLs or run automatically."""
import json
from collections import Counter
from threading import Lock

from django.db import connection, transaction
from django.utils import timezone
from rest_framework.response import Response

from .management.commands.audit_published_content import AuditCapacityError, build_published_audit
from .permissions import IsPortalAdmin
from .models import SeoMeasurement, Post
from .public_content import public_post_filter
from .post_table_metadata import DETAILS
from .staff_dashboard import current_staff
from .management.commands.audit_published_content import audit_rows
from rest_framework.exceptions import PermissionDenied, ValidationError
from django.shortcuts import get_object_or_404
from .staff_dashboard import PrivateStaffView

MAX_POSTS = 1500
MAX_REPORT_BYTES = 12 * 1024 * 1024
# Reserve an application-specific PostgreSQL advisory lock, released at transaction end.
AUDIT_LOCK_KEY = 8312041201
local_lock = Lock()
REPORT_ORIGIN = "internal:content-audit:v1"
REPORT_SERVICE = "content-audit"


def saved_report():
    return SeoMeasurement.objects.filter(origin=REPORT_ORIGIN, service=REPORT_SERVICE).values_list("latest", flat=True).first() or None


class AdminContentAudit(PrivateStaffView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request):
        return Response({"report": saved_report()})

    def post(self, request):
        if request.query_params or request.data != {"manual": True} or request.data.get("manual") is not True:
            return Response({"detail": "Explicit manual audit required."}, status=400)
        if not local_lock.acquire(blocking=False):
            return Response({"detail": "An audit is already running."}, status=409)
        try:
            with transaction.atomic():
                if connection.vendor == "postgresql":
                    with connection.cursor() as cursor:
                        cursor.execute("SELECT pg_try_advisory_xact_lock(%s)", [AUDIT_LOCK_KEY])
                        if not cursor.fetchone()[0]:
                            return Response({"detail": "An audit is already running."}, status=409)
                rows, tags = build_published_audit(max_posts=MAX_POSTS)
                payload = {
                    "audit_version": 4,
                    "checked_at": timezone.now().isoformat(),
                    "compared_published_posts": len(rows),
                    "priorities": dict(Counter(row["priority"] for row in rows)),
                    "rows": rows,
                    "tags": tags,
                }
                if len(json.dumps(payload, ensure_ascii=False).encode("utf-8")) > MAX_REPORT_BYTES:
                    raise AuditCapacityError("Report exceeds interactive size limit; use the management command.")
                SeoMeasurement.objects.update_or_create(origin=REPORT_ORIGIN, service=REPORT_SERVICE,
                    defaults={"latest": payload, "previous": {}, "attempted_at": timezone.now()})
            return Response(payload)
        except AuditCapacityError as exc:
            return Response({"detail": str(exc)}, status=422)
        finally:
            local_lock.release()


def staff_safe_row(row):
    # Do not expose catalogue comparisons or tag suggestions that can disclose other categories.
    return {**row, **{key: "" for key in ("repeated_with", "repeated_examples", "duplicate_metadata", "similar_posts", "suggested_existing_tags")}}


class StaffContentAudit(PrivateStaffView):
    """Saved published findings only, scoped to active staff category access."""
    def get(self, request):
        access = current_staff(request)
        if access is None:
            raise PermissionDenied("Active staff access required.")
        staff, grants, categories = access
        report = saved_report()
        if not report:
            return Response({"report": None})
        current = {item["id"]: item for item in Post.objects.filter(public_post_filter(), category__is_active=True,
                    category__slug__in=categories).values("id", "owner_auth_id", "slug", "category__slug")}
        rows = []
        for row in report.get("rows", []):
            post = current.get(row["post_id"])
            if post is None:
                continue
            permission = "posts.edit_own" if post["owner_auth_id"] == staff.auth_user_id else "posts.edit_others"
            rows.append({**staff_safe_row(row), "category": post["category__slug"], "slug": post["slug"],
                         "can_edit": permission in grants})
        return Response({"report": {"checked_at": report.get("checked_at"), "audit_version": report.get("audit_version", 3),
                         "priorities": dict(Counter(row["priority"] for row in rows)), "rows": rows}})


class PublishedContentAuditDetail(PrivateStaffView):
    """Return only an authorized current post's last published audit evidence."""
    def get(self, request, post_id):
        admin = IsPortalAdmin().has_permission(request, self)
        access = None if admin else current_staff(request)
        if not admin and access is None:
            raise PermissionDenied("Administrator or active staff access required.")
        posts = Post.objects.filter(public_post_filter(), category__is_active=True)
        if not admin:
            posts = posts.filter(category__slug__in=access[2])
        post = get_object_or_404(posts, pk=post_id)
        report = saved_report()
        row = next((row for row in (report or {}).get("rows", []) if row["post_id"] == post.pk), None)
        if row and not admin:
            # Cross-post evidence may mention posts outside the staff member's scope.
            row = staff_safe_row(row)
        return Response({"checked_at": (report or {}).get("checked_at"), "row": row,
                         "cross_post_details_restricted": not admin})


class ContentDocumentAudit(PrivateStaffView):
    """Audit an explicitly supplied working document, without writes or cross-post reads."""
    def post(self, request):
        admin = IsPortalAdmin().has_permission(request, self)
        access = None if admin else current_staff(request)
        if not admin and access is None:
            raise PermissionDenied("Administrator or active staff access required.")
        data = request.data
        if not isinstance(data, dict) or set(data) != {"category", "document"}:
            raise ValidationError("Invalid audit request.")
        category, document = data["category"], data["document"]
        if not isinstance(category, str) or category not in DETAILS or not isinstance(document, dict):
            raise ValidationError("Invalid audit document.")
        if not admin and category not in access[2]:
            raise PermissionDenied("Category access required.")
        if len(json.dumps(document, ensure_ascii=False).encode("utf-8")) > 2 * 1024 * 1024:
            raise ValidationError("Document exceeds individual audit limit.")
        try:
            row = audit_rows([(0, category, document)])[0]
        except (TypeError, ValueError, AttributeError, KeyError, OverflowError, RecursionError):
            raise ValidationError("The working document could not be audited.")
        return Response({"row": row, "checked_at": timezone.now().isoformat(),
                         "limitations": "Working document only; no cross-post comparison."})
