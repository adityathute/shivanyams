"""Manual admin-only audit; never publish, fetch source URLs or run automatically."""
import json
from collections import Counter
from threading import Lock
from uuid import UUID

from django.core.cache import cache
from django.db import connection, transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .audit_run_progress import AuditRunProgress, read_audit_progress
from .content_audit_score import (
    content_audit_score,
    content_audit_summary,
    saved_score_index,
)
from .duplicate_content import AUDIT_VERSION
from .management.commands.audit_published_content import (
    AuditCapacityError,
    audit_post_document,
    audit_rows,
    build_published_audit,
)
from .models import ContentComparisonInvalidation, Post, SeoMeasurement, StaffSubmission
from .content_versions import pending_version, latest_pending_rows
from .permissions import IsPortalAdmin
from .post_table_metadata import DETAILS
from .public_content import public_post_filter
from .staff_dashboard import PrivateStaffView, current_staff

MAX_POSTS = 1500
MAX_REPORT_BYTES = 12 * 1024 * 1024
# Reserve an application-specific PostgreSQL advisory lock, released at transaction end.
AUDIT_LOCK_KEY = 8312041201
local_lock = Lock()
REPORT_ORIGIN = "internal:content-audit:v1"
REPORT_SERVICE = "content-audit"


def saved_report():
    report = SeoMeasurement.objects.filter(origin=REPORT_ORIGIN, service=REPORT_SERVICE).values_list("latest", flat=True).first() or None
    if report and report.get("checked_at"):
        checked = parse_datetime(report["checked_at"])
        if checked:
            ids = [row["post_id"] for row in report.get("rows", [])]
            report["affected_post_ids"] = list(ContentComparisonInvalidation.objects.filter(
                post_id__in=ids, changed_at__gt=checked).values_list("post_id", flat=True))
    return report


def snapshot_stale(post, report):
    if report.get("audit_version") != AUDIT_VERSION:
        return True
    try:
        checked = parse_datetime(report.get("checked_at") or "")
        if checked and timezone.is_naive(checked):
            checked = timezone.make_aware(checked)
    except (TypeError, ValueError):
        checked = None
    if checked is None or bool(post.updated_at and post.updated_at > checked):
        return True
    affected = report.get("affected_post_ids")
    if affected is not None:
        return post.pk in affected
    return ContentComparisonInvalidation.objects.filter(post_id=post.pk, changed_at__gt=checked).exists()


def document_result(post, pending=None):
    # Only a single authorized saved document, cached by its revision.
    revision = f":{pending.pk}:{pending.updated_at.isoformat()}" if pending else ""
    key = f"content-audit-document:{AUDIT_VERSION}:{post.pk}:{post.updated_at.isoformat()}{revision}"
    result = cache.get(key)
    if result is None:
        data = audit_post_document(post)
        if pending:
            data.update(pending.payload)
        row = audit_rows([(post.pk, post.category.slug, data)])[0]
        result = {"row": row, "checked_at": timezone.now().isoformat()}
        cache.set(key, result, 300)
    return result


def valid_run_id(value):
    try:
        return str(UUID(value, version=4)) if isinstance(value, str) and len(value) == 36 and str(UUID(value)) == value and UUID(value).version == 4 else None
    except (ValueError, TypeError, AttributeError):
        return None


class AdminContentAudit(PrivateStaffView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request):
        if "progress" in request.query_params:
            run_id = valid_run_id(request.query_params["progress"])
            if not run_id or set(request.query_params) != {"progress"}:
                return Response({"detail": "Invalid audit run ID."}, status=400)
            return Response({"progress": read_audit_progress(run_id)})
        from .content_verification import decorate_catalogue
        return Response({"report": decorate_catalogue(saved_report())})

    def post(self, request):
        if (request.query_params or not isinstance(request.data, dict)
                or set(request.data) not in ({"manual"}, {"manual", "run_id"})
                or request.data.get("manual") is not True):
            return Response({"detail": "Explicit manual audit required."}, status=400)
        run_id = valid_run_id(request.data.get("run_id")) if "run_id" in request.data else None
        if "run_id" in request.data and not run_id:
            return Response({"detail": "Invalid audit run ID."}, status=400)
        if not local_lock.acquire(blocking=False):
            return Response({"detail": "An audit is already running."}, status=409)
        progress = None
        finished = False
        try:
            with transaction.atomic():
                if connection.vendor == "postgresql":
                    with connection.cursor() as cursor:
                        cursor.execute("SELECT pg_try_advisory_xact_lock(%s)", [AUDIT_LOCK_KEY])
                        if not cursor.fetchone()[0]:
                            return Response({"detail": "An audit is already running."}, status=409)
                if run_id:
                    progress = AuditRunProgress(run_id)
                    progress.update(0, None, "preparing")
                rows, tags = build_published_audit(max_posts=MAX_POSTS, **({"progress": progress.update} if progress else {}))
                payload = {
                    "audit_version": AUDIT_VERSION,
                    "checked_at": timezone.now().isoformat(),
                    "compared_published_posts": len(rows),
                    "priorities": dict(Counter(row["priority"] for row in rows)),
                    "rows": rows,
                    "scores": {str(row["post_id"]): content_audit_summary(row) for row in rows},
                    "tags": tags,
                }
                if len(json.dumps(payload, ensure_ascii=False).encode("utf-8")) > MAX_REPORT_BYTES:
                    raise AuditCapacityError("Report exceeds interactive size limit; use the management command.")
                SeoMeasurement.objects.update_or_create(origin=REPORT_ORIGIN, service=REPORT_SERVICE,
                    defaults={"latest": payload, "previous": {}, "attempted_at": timezone.now()})
            finished = True
            if progress:
                progress.update(len(rows), len(rows), "complete")
            from .content_verification import decorate_catalogue
            return Response(decorate_catalogue(payload))
        except AuditCapacityError as exc:
            return Response({"detail": str(exc)}, status=422)
        finally:
            if progress and not finished:
                progress.fail()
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
        if row:
            row = {**row, "audit_score": content_audit_score(row)}
        if row and not admin:
            # Cross-post evidence may mention posts outside the staff member's scope.
            row = staff_safe_row(row)
        return Response({"checked_at": (report or {}).get("checked_at"), "row": row,
                         "cross_post_details_restricted": not admin,
                         "stale": snapshot_stale(post, report) if row and report else None,
                         "compared_published_posts": (report or {}).get("compared_published_posts")})


class ContentAuditScores(PrivateStaffView):
    """One compact request per visible table page; never run a catalogue audit."""
    def get(self, request):
        admin = IsPortalAdmin().has_permission(request, self)
        access = None if admin else current_staff(request)
        if not admin and access is None:
            raise PermissionDenied("Administrator or active staff access required.")
        all_scores = set(request.query_params) == {"all"} and request.query_params["all"] == "1"
        if all_scores:
            if not admin:
                raise PermissionDenied("Administrator access required for the full score index.")
            scores, checked_at = saved_score_index()
            selected_ids = [int(key) for key in scores if key.isascii() and key.isdigit()]
            # Include active working revisions even when no catalogue score exists.
            from .content_versions import pending_versions
            selected_ids = list(set(selected_ids) | set(pending_versions().values_list("post_id", flat=True).distinct()[:MAX_POSTS]))
        else:
            if set(request.query_params) != {"ids"}:
                raise ValidationError("Select post IDs.")
            raw = request.query_params["ids"].split(",")
            if not 1 <= len(raw) <= 50 or any(not value.isascii() or not value.isdigit() or len(value) > 18 or int(value) <= 0 for value in raw):
                raise ValidationError("Select 1 to 50 valid post IDs.")
            selected_ids = {int(value) for value in raw}
            scores, checked_at = saved_score_index()
        posts = Post.objects.filter(pk__in=selected_ids, category__is_active=True)
        if not admin:
            posts = posts.filter(public_post_filter(), category__slug__in=access[2])
        updated = {str(pk): stamp for pk, stamp in posts.values_list("pk", "updated_at")}
        ids = set(updated)
        try:
            checked = parse_datetime(checked_at) if isinstance(checked_at, str) else None
            if checked is not None and timezone.is_naive(checked):
                checked = timezone.make_aware(checked)
        except (TypeError, ValueError):
            checked = None
        affected = set(str(pk) for pk in ContentComparisonInvalidation.objects.filter(post_id__in=selected_ids, changed_at__gt=checked).values_list("post_id", flat=True)) if checked else set()
        result = {key: {**value, "checked_at": checked_at,
            "stale": bool(value.get("stale")) or key in affected or checked is None or bool(updated[key] and updated[key] > checked)}
            for key, value in scores.items() if key in ids}
        # A new post has no catalogue score. Give visible rows a provisional
        # document-only score without silently running a full catalogue audit.
        if admin:
            pending = latest_pending_rows(selected_ids)
            for post in posts.filter(pk__in=pending).select_related("category"):
                local = document_result(post, pending[post.pk])
                result[str(post.pk)] = {**content_audit_summary(local["row"]), "checked_at": local["checked_at"],
                                        "stale": False, "document_only": True}
        if not all_scores:
            missing = ids - result.keys()
            for post in posts.filter(pk__in=missing).select_related("category"):
                local = document_result(post)
                result[str(post.pk)] = {**content_audit_summary(local["row"]),
                    "checked_at": local["checked_at"], "stale": False, "document_only": True}
        return Response({"scores": result})


class ContentItemAudit(PrivateStaffView):
    """Authorized on-demand saved-document audit for rows without a published snapshot."""
    def get(self, request, kind, item_id):
        admin = IsPortalAdmin().has_permission(request, self)
        access = None if admin else current_staff(request)
        if not admin and access is None:
            raise PermissionDenied("Administrator or active staff access required.")
        if kind == "post":
            posts = Post.objects.select_related("category")
            if not admin:
                posts = posts.filter(category__slug__in=access[2], category__is_active=True).filter(
                    Q(owner_auth_id=access[0].auth_user_id) | public_post_filter())
            post = get_object_or_404(posts, pk=item_id)
            document_scope = request.query_params.get("document", "latest" if admin else "published")
            if document_scope not in ("latest", "published"):
                raise ValidationError("Invalid document scope.")
            pending = pending_version(post) if admin and document_scope == "latest" else None
            individual = request.query_params.get("individual")
            if individual not in (None, "1"):
                raise ValidationError("Invalid individual audit option.")
            if individual == "1":
                result = document_result(post, pending)
                if admin:
                    from .content_index import compare_document
                    data = audit_post_document(post)
                    if pending:
                        data.update(pending.payload)
                    comparison = compare_document(post.category.slug, data, post.pk)
                    from .editorial_quality import editorial_priority
                    row = dict(result["row"])
                    issues = [item for item in row["issues"].split(" | ") if item]
                    if comparison["exact_flags"]["narrative"]:
                        issues.append("Exact normalized narrative across posts; verify distinct facts and purpose")
                    if comparison["near_narrative_found"]:
                        issues.append("Similar multilingual narrative across posts; inspect matching posts")
                    if comparison["exact_flags"]["passage"]:
                        issues.append("Identical substantial passage across posts; review for generic or justified shared text")
                    row.update(issues=" | ".join(issues), priority=editorial_priority(issues))
                    row["audit_score"] = content_audit_score(row)
                    result = {**result, "row": row, "indexed_comparison": comparison}
                return Response({**result, "snapshot": False,
                                 "can_refresh_catalogue": False,
                                 "limitations": "Individual score includes detected indexed narrative/passage flags for administrators; not a complete catalogue score. Concentrated shared narrative and other catalogue checks may differ."})
            if pending:
                return Response({**document_result(post, pending), "snapshot": False, "can_refresh_catalogue": False,
                                 "limitations": "Working revision only; no cross-post comparison."})
            if post.status == Post.Status.PUBLISHED and post.is_active and post.published_at and post.category.is_active:
                report = saved_report() or {}
                row = next((row for row in report.get("rows", []) if row["post_id"] == post.pk), None)
                if row:
                    row = {**row, "audit_score": content_audit_score(row)}
                    return Response({"row": row if admin else staff_safe_row(row), "checked_at": report.get("checked_at"),
                                     "snapshot": True, "stale": snapshot_stale(post, report),
                                     "compared_published_posts": report.get("compared_published_posts"),
                                     "can_refresh_catalogue": admin, "cross_post_details_restricted": not admin})
                return Response({**document_result(post), "snapshot": False, "can_refresh_catalogue": admin,
                                 "limitations": "Document-only score; no catalogue snapshot. Recheck the published catalogue for cross-post evidence."})
            category, data = post.category.slug, audit_post_document(post)
        elif kind == "submission":
            items = StaffSubmission.objects.all()
            if not admin:
                items = items.filter(author_auth_id=access[0].auth_user_id, category_slug__in=access[2]).exclude(events__action="discard")
            item = get_object_or_404(items, pk=item_id)
            category, data = item.category_slug, item.document.get("post", {})
        else:
            raise ValidationError("Invalid audit item type.")
        row = audit_rows([(item_id, category, data)])[0]
        return Response({"row": row, "checked_at": timezone.now().isoformat(), "snapshot": False,
                         "can_refresh_catalogue": False, "limitations": "Saved document only; no cross-post comparison."})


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
