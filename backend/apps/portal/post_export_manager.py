"""Bounded, stateless JSON ZIP parts with authorization on every request."""
import json
from io import BytesIO
from zipfile import ZIP_DEFLATED, ZipFile

from django.core import signing
from django.core.serializers.json import DjangoJSONEncoder
from django.db import transaction
from django.db.models import Exists, OuterRef
from django.http import HttpResponse
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .content_audit_score import content_audit_score
from .content_versions import latest_pending_rows, pending_versions
from .duplicate_content import AUDIT_VERSION
from .models import Post
from .permissions import IsPortalAdmin, IsPortalIdentity
from .post_table_metadata import enrich_post_rows
from .post_transfer import CATEGORIES, contract, export_post_payload
from .public_content import public_post_filter
from .staff_submissions import access

MAX_EXPORT_POSTS = 10_000
PART_SIZES = (100, 250, 500)
BROWSER_BATCH_SIZE = 20
MAX_BROWSER_BATCH_BYTES = 16 * 1024 * 1024
PLAN_SALT = "portal.post-export-manager.v1"
PLAN_AGE = 60 * 60 * 6
QUALITY_DEFAULTS = {"seo": "all", "audit": "all", "priority": "all", "document": "published", "issue": "all"}
SCORE_FILTERS = ("all", "100", "95", "90", "80", "70", "60", "40", "unknown")
ISSUE_FILTERS = ("all", "affected", "repeated", "source", "seo", "stale")


def validate_quality(filters, staff):
    if any(not isinstance(value, str) for value in filters.values()):
        raise ValidationError({"detail": "Invalid export filters."})
    if (filters["seo"] not in SCORE_FILTERS or filters["audit"] not in SCORE_FILTERS
            or filters["priority"] not in ("all", "affected", "high", "review", "clean")
            or filters["document"] not in ("latest", "published") or filters["issue"] not in ISSUE_FILTERS):
        raise ValidationError({"detail": "Invalid quality filters."})
    if staff and filters["document"] == "latest":
        raise PermissionDenied("Administrator working revisions are private.")
    if filters["status"] == "edited" and (staff or filters["document"] != "latest"):
        raise ValidationError({"detail": "Edited exports require administrator latest saved documents."})


def score_matches(score, threshold):
    if threshold == "all":
        return True
    if threshold == "unknown":
        return score is None
    return score is not None and score < int(threshold)


def quality_ids(posts, filters):
    """Bounded planning only: reuse compact SEO cache and saved catalogue evidence.
    Audit filters deliberately target the published catalogue, not draft cross-post guesses.
    """
    if all(filters[key] == "all" for key in ("seo", "audit", "priority", "issue")):
        return list(posts.order_by("pk").values_list("pk", flat=True)[:MAX_EXPORT_POSTS + 1])
    candidates = list(posts.order_by("pk").values("id", "updated_at", "status", "is_active", "category__is_active")[:MAX_EXPORT_POSTS + 1])
    if len(candidates) > MAX_EXPORT_POSTS:
        raise ValidationError({"detail": "Narrow scope or category before filtering more than 10,000 posts."})
    from .admin_content_audit import saved_report
    report = saved_report() or {}
    rows = {row["post_id"]: row for row in report.get("rows", [])}
    try:
        checked = parse_datetime(report.get("checked_at") or "")
        if checked and timezone.is_naive(checked):
            checked = timezone.make_aware(checked)
    except (ValueError, TypeError):
        checked = None
    working = filters["document"] == "latest"
    needs_seo = filters["seo"] != "all" or filters["issue"] in ("affected", "seo")
    selected = []
    for start in range(0, len(candidates), 100):
        batch = candidates[start:start+100]
        pending = latest_pending_rows([row["id"] for row in batch]) if working else {}
        if needs_seo:
            enrich_post_rows(batch, working=working)
        for candidate in batch:
            pk = candidate["id"]
            evidence = rows.get(pk) if candidate["status"] == "published" and candidate["is_active"] and candidate["category__is_active"] else None
            stale = bool(evidence and (not checked or candidate["updated_at"] > checked or
                                       report.get("audit_version") != AUDIT_VERSION or pk in pending))
            # Current scores only. Pending/stale catalogue findings can be exported explicitly.
            current = evidence if not stale else None
            priority = current.get("priority") if current else None
            score = content_audit_score(current)
            seo = candidate.get("seo_score")
            if not score_matches(seo, filters["seo"]) or not score_matches(score, filters["audit"]):
                continue
            target = filters["priority"]
            if target != "all" and priority not in {"affected": ("High", "Review"), "high": ("High",), "review": ("Review",), "clean": ("No flags",)}[target]:
                continue
            issue = filters["issue"]
            findings = str((current or {}).get("issues") or "").lower()
            if issue == "affected" and not (priority in ("High", "Review") or (seo is not None and seo < 100)):
                continue
            if issue == "seo" and not (seo is not None and seo < 100):
                continue
            if issue == "repeated" and not any(word in findings for word in ("repeated", "identical substantial", "duplicate narrative")):
                continue
            if issue == "source" and not any(word in findings for word in ("official source", "official link", "government domain", "source link")):
                continue
            if issue == "stale" and current is not None:
                continue
            selected.append(pk)
    return selected


class AdminPostExportManager(APIView):
    permission_classes = (IsPortalAdmin,)
    staff_mode = False

    def finalize_response(self, request, response, *args, **kwargs):
        result = super().finalize_response(request, response, *args, **kwargs)
        result["Cache-Control"] = "private, no-store"
        return result

    def permitted_posts(self, request, filters):
        scope = filters["scope"]
        category = filters["category"]
        status = filters["status"]
        if not all(isinstance(value, str) for value in (scope, category, status)):
            raise ValidationError({"detail": "Invalid export filters."})
        if status not in ("all", "published", "draft", "edited"):
            raise ValidationError({"detail": "Invalid export status."})
        posts = Post.objects.filter(category__slug__in=CATEGORIES)
        if self.staff_mode:
            staff, grants, categories = access(request, "posts.export")
            if category != "all" and category not in categories:
                raise PermissionDenied("Category access is required.")
            posts = posts.filter(category__slug__in=categories, category__is_active=True)
            if scope == "mine":
                posts = posts.filter(owner_auth_id=staff.auth_user_id)
            elif scope == "accessible" and status == "published":
                if "posts.export_others" not in grants:
                    raise PermissionDenied("Export other published posts permission is required.")
                posts = posts.filter(public_post_filter())
            else:
                raise ValidationError({"detail": "Invalid staff export scope."})
        elif scope == "mine":
            posts = posts.filter(owner_auth_id=str(request.user.id))
        elif scope != "all":
            raise ValidationError({"detail": "Invalid administrator export scope."})
        if category != "all":
            if category not in CATEGORIES:
                raise ValidationError({"detail": "Invalid category."})
            posts = posts.filter(category__slug=category)
        if status == "published":
            posts = posts.filter(status=Post.Status.PUBLISHED)
        elif status == "draft":
            posts = posts.filter(status=Post.Status.DRAFT)
        elif status == "edited":
            if self.staff_mode:
                raise PermissionDenied("Administrator revisions are private.")
            posts = posts.filter(status=Post.Status.PUBLISHED).filter(Exists(pending_versions().filter(post_id=OuterRef("pk"))))
        return posts

    @transaction.atomic
    def post(self, request):
        data = request.data
        if not isinstance(data, dict) or request.query_params:
            raise ValidationError({"detail": "Invalid export request."})
        identity = str(request.user.id)
        if data.get("action") == "plan" and {"action", "scope", "category", "status", "part_size"} <= set(data) <= {"action", "scope", "category", "status", "part_size", *QUALITY_DEFAULTS}:
            filters = {key: data[key] for key in ("scope", "category", "status")}
            defaults = {**QUALITY_DEFAULTS, "document": "latest" if not self.staff_mode and filters["status"] != "published" else "published"}
            filters.update({key: data.get(key, value) for key, value in defaults.items()})
            validate_quality(filters, self.staff_mode)
            part_size = data["part_size"]
            if type(part_size) is not int or part_size not in (*PART_SIZES, BROWSER_BATCH_SIZE):
                raise ValidationError({"detail": "Invalid archive part size."})
            posts = self.permitted_posts(request, filters)
            ids = quality_ids(posts, filters)
            if len(ids) > MAX_EXPORT_POSTS:
                raise ValidationError({"detail": "Maximum 10,000 posts per export. Narrow the category or status."})
            if not ids:
                raise ValidationError({"detail": "No posts match your permitted export filters."})
            plan = {"identity": identity, "staff": self.staff_mode, "filters": filters, "ids": ids, "size": part_size}
            return Response({"token": signing.dumps(plan, salt=PLAN_SALT, compress=True),
                             "total": len(ids), "parts": (len(ids) + part_size - 1) // part_size,
                             "part_size": part_size})
        if data.get("action") not in ("part", "documents") or set(data) != {"action", "token", "part"}:
            raise ValidationError({"detail": "Invalid export request."})
        token, part = data["token"], data["part"]
        if not isinstance(token, str) or len(token) > 200_000 or type(part) is not int or part < 1:
            raise ValidationError({"detail": "Invalid export part."})
        try:
            plan = signing.loads(token, salt=PLAN_SALT, max_age=PLAN_AGE)
        except signing.BadSignature as exc:
            raise ValidationError({"detail": "Export plan expired or invalid. Start a new export."}) from exc
        if plan["identity"] != identity or plan["staff"] != self.staff_mode:
            raise PermissionDenied("Export plan belongs to another account.")
        if len(plan["ids"]) > MAX_EXPORT_POSTS or plan["size"] not in (*PART_SIZES, BROWSER_BATCH_SIZE):
            raise ValidationError({"detail": "Invalid export plan."})
        posts = self.permitted_posts(request, plan["filters"])
        size = plan["size"]
        total_parts = (len(plan["ids"]) + size - 1) // size
        if part > total_parts:
            raise ValidationError({"detail": "Invalid export part."})
        ids = plan["ids"][(part - 1) * size:part * size]
        # Recheck live ownership, publication state, active categories and grants.
        rows = list(posts.filter(pk__in=ids).select_related("category").order_by("pk"))
        if len(rows) != len(ids):
            raise PermissionDenied("Export access or post availability changed. Start a new export.")
        from .export_reports import (
            POLICIES,
            REPORT_INSTRUCTIONS,
            ExportReports,
            report_entries,
            website_checks,
        )
        reports = ExportReports(staff=self.staff_mode, post_ids=ids)
        if data["action"] == "documents":
            if size != BROWSER_BATCH_SIZE:
                raise ValidationError({"detail": "Browser export requires a browser batch plan."})
            documents = []
            schemas = {}
            bytes_used = 0
            for post in rows:
                kind = post.category.slug
                if kind not in schemas:
                    schemas[kind] = contract(kind)
                payload = export_post_payload(post, include_pending=not self.staff_mode and plan["filters"].get("document", "latest" if plan["filters"]["status"] != "published" else "published") == "latest", schema=schemas[kind], reports=reports)
                # Use the same transfer contract as legacy ZIP exports, without building any archive.
                encoded = json.dumps(payload, cls=DjangoJSONEncoder, ensure_ascii=False, separators=(",", ":"))
                bytes_used += len(encoded.encode("utf-8"))
                if bytes_used > MAX_BROWSER_BATCH_BYTES:
                    raise ValidationError({"detail": "Export batch exceeds memory limit. Use the existing individual export for oversized posts."})
                documents.append({"name": f"{kind}/{post.pk}-{post.slug}.json", "document": json.loads(encoded)})
            return Response({"part": part, "documents": documents, "report_instructions": REPORT_INSTRUCTIONS, "adsense_policy": {"policies": POLICIES, "website_checks": [] if self.staff_mode else website_checks()}})
        if size not in PART_SIZES:
            raise ValidationError({"detail": "Browser plans require the documents action."})
        output = BytesIO()
        documents = []
        schemas = {}
        with ZipFile(output, "w", compression=ZIP_DEFLATED) as archive:
            for post in rows:
                kind = post.category.slug
                if kind not in schemas:
                    schemas[kind] = contract(kind)
                payload = export_post_payload(post, include_pending=not self.staff_mode and plan["filters"].get("document", "latest" if plan["filters"]["status"] != "published" else "published") == "latest", schema=schemas[kind], reports=reports)
                documents.append(payload)
                archive.writestr(f"{kind}/{post.pk}-{post.slug}.json",
                                 json.dumps(payload, cls=DjangoJSONEncoder, ensure_ascii=False, indent=2))
            for name, document in report_entries(documents):
                archive.writestr(name, json.dumps(document, cls=DjangoJSONEncoder, ensure_ascii=False))
            archive.writestr("AI-INSTRUCTIONS.md", REPORT_INSTRUCTIONS)
        response = HttpResponse(output.getvalue(), content_type="application/zip")
        response["Content-Disposition"] = f'attachment; filename="shivanyams-posts-part-{part:03d}.zip"'
        return response


class StaffPostExportManager(AdminPostExportManager):
    permission_classes = (IsPortalIdentity,)
    staff_mode = True
