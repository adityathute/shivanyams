"""Narrow SEO-only updates and independent staff approval queue."""
import json
from hashlib import sha256

from django.core.paginator import Paginator
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .content_versions import pending_version, post_label
from .google_indexing import queue_google_indexing
from .google_indexing import snapshot as google_snapshot
from .indexnow import queue_indexnow
from .models import PortalStaff, Post, PostSeoCorrection
from .permissions import IsPortalAdmin
from .post_table_metadata import audit_document, saved_post_payload
from .public_content import public_post_filter
from .staff_dashboard import PrivateStaffView, current_staff
from .staff_submissions import access, permitted_target
from .staff_management import management_page_size

FIELDS = ("meta_title_en", "meta_title_mr", "meta_title_hi", "meta_description_en",
          "meta_description_mr", "meta_description_hi", "meta_keywords")


def values(post):
    return {field: getattr(post, field) for field in FIELDS}


def token(post):
    return sha256(json.dumps([post.pk, post_label(post), post.updated_at.isoformat(), values(post)], sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def editable_fields(report):
    ids = {row["id"] for row in report["rows"] if row["status"] in ("warning", "failed")}
    lang = report["language"]
    fields = []
    if ids & {"1", "2", "7"}:
        fields.append("meta_title_" + lang)
    if ids & {"3", "4", "8"}:
        fields.append("meta_description_" + lang)
    if ids & {"6", "20"}:
        fields.append("meta_keywords")
    return fields


def validate_changes(post, language, changes):
    data = saved_post_payload(post)
    before = audit_document(post.category.slug, data, language)
    if not isinstance(changes, dict) or not changes or set(changes) - set(editable_fields(before)):
        raise ValidationError("Only fields associated with current SEO improvements can be changed.")
    for key, value in changes.items():
        if key == "meta_keywords":
            if not isinstance(value, list) or len(value) > 30 or any(not isinstance(tag, str) or not tag.strip() or len(tag) > 120 for tag in value):
                raise ValidationError({key: "Enter up to 30 non-empty tags, maximum 120 characters each."})
            changes[key] = list(dict.fromkeys(tag.strip() for tag in value))
        elif not isinstance(value, str) or not value.strip() or len(value) > (240 if "title" in key else 320):
            raise ValidationError({key: "Enter non-empty metadata within the field limit."})
        else:
            changes[key] = value.strip()
    changes = {key: value for key, value in changes.items() if value != data.get(key)}
    if not changes:
        raise ValidationError("No changes detected.")
    after = audit_document(post.category.slug, {**data, **changes}, language)
    previously_passed = {row["id"] for row in before["rows"] if row["status"] == "passed"}
    if any(row["id"] in previously_passed and row["status"] != "passed" for row in after["rows"]):
        raise ValidationError("The correction would regress a previously passed SEO check.")
    return changes


def apply_correction(post, correction, actor):
    if pending_version(post):
        raise ValidationError("A content revision is pending. Resolve it before applying SEO corrections.")
    if correction.base_token != token(post):
        raise ValidationError("The post changed after the correction was prepared. Reject and submit a fresh correction.")
    changes = validate_changes(post, correction.language, correction.changes)
    previous = google_snapshot(post)
    previous_revision = post.updated_at
    for key, value in changes.items():
        setattr(post, key, value)
    post.save(update_fields=[*changes, "updated_at"])
    if set(changes) == {"meta_keywords"} and post.status == Post.Status.PUBLISHED:
        from .content_verification import carry_known_tag_revisions
        carry_known_tag_revisions({post.pk: (previous_revision, post.updated_at)})
    correction.status = "approved"
    correction.reviewer_auth_id = actor
    correction.reviewed_at = timezone.now()
    correction.save(update_fields=["status", "reviewer_auth_id", "reviewed_at", "updated_at"])
    if post.status == Post.Status.PUBLISHED:
        queue_indexnow(post)
        queue_google_indexing(post, previous)


def serialize(item):
    # Historical scores were not stored. Never reconstruct them from unrelated later content.
    before_score = proposed_score = None
    stale = False
    if item.status == "pending_review":
        stale = item.base_token != token(item.post) or bool(pending_version(item.post))
        if not stale:
            payload = saved_post_payload(item.post)
            before_score = audit_document(item.post.category.slug, payload, item.language)["score"]
            proposed_score = audit_document(item.post.category.slug, {**payload, **item.changes}, item.language)["score"]
    author = PortalStaff.objects.filter(auth_user_id=item.author_auth_id).values_list("display_name", flat=True).first()
    return {"id": item.pk, "post_id": item.post_id, "title": item.post.title_en,
            "version": item.content_version, "status": item.status, "before": item.before,
            "changes": item.changes, "author_auth_id": item.author_auth_id,
            "created_at": item.created_at, "author_label": author or "Unknown contributor",
            "before_score": before_score, "proposed_score": proposed_score, "stale": stale,
            "language": item.language}


def permitted_seo_target(post, staff):
    member, grants, categories = staff
    if "seo.correct" in grants:
        if post.category.slug not in categories or not post.category.is_active or not Post.objects.filter(public_post_filter(), pk=post.pk).exists():
            raise PermissionDenied("Published post in an assigned category required.")
        return
    if "posts.submit" not in grants:
        raise PermissionDenied("SEO correction permission is required.")
    permitted_target(post, member, grants, categories)


class SeoCorrectionPreview(PrivateStaffView):
    def post(self, request, post_id):
        admin = IsPortalAdmin().has_permission(request, self)
        staff = None if admin else current_staff(request)
        if not admin and (staff is None or not {"posts.submit", "seo.correct"}.intersection(staff[1])):
            raise PermissionDenied("SEO correction permission is required.")
        post = get_object_or_404(Post.objects.select_related("category"), pk=post_id)
        if staff:
            permitted_seo_target(post, staff)
        if post.status != Post.Status.PUBLISHED or not post.published_at:
            raise ValidationError("Only published posts support SEO corrections.")
        data = request.data
        if not isinstance(data, dict) or set(data) != {"base_token", "language", "changes"} or data["language"] not in ("en", "mr", "hi"):
            raise ValidationError("Invalid SEO correction.")
        if token(post) != data["base_token"]:
            raise ValidationError("Post changed. Refresh the audit.")
        payload = saved_post_payload(post)
        before = audit_document(post.category.slug, payload, data["language"])
        changes = data["changes"]
        if not isinstance(changes, dict) or set(changes) - set(editable_fields(before)):
            raise ValidationError("Only eligible SEO fields may be previewed.")
        for key, value in changes.items():
            if key == "meta_keywords":
                if not isinstance(value, list) or len(value) > 30 or any(not isinstance(tag, str) or len(tag) > 120 for tag in value):
                    raise ValidationError("Invalid keywords.")
            elif not isinstance(value, str) or len(value) > (240 if "title" in key else 320):
                raise ValidationError("Invalid metadata.")
        result = audit_document(post.category.slug, {**payload, **changes}, data["language"])
        try:
            validate_changes(post, data["language"], dict(changes))
            valid, reason = not bool(pending_version(post)), ""
            if not valid:
                reason = "A content revision is pending."
        except ValidationError as error:
            valid, reason = False, str(error.detail)
        return Response({**result, "can_save": valid, "reason": reason})


class SeoCorrectionCreate(PrivateStaffView):
    @transaction.atomic
    def post(self, request, post_id):
        admin = IsPortalAdmin().has_permission(request, self)
        staff = None if admin else access(request)
        post = get_object_or_404(Post.objects.select_for_update().select_related("category"), pk=post_id)
        if staff:
            permitted_seo_target(post, staff)
        if post.status != Post.Status.PUBLISHED or not post.published_at:
            raise ValidationError("SEO-only publication is available for published posts.")
        if post.versions.filter(is_published=False, version_number__gt=post.versions.filter(is_published=True).values_list("version_number", flat=True).first() or 0).exists():
            raise ValidationError("A content revision is pending. Resolve it before applying SEO-only corrections.")
        data = request.data
        if not isinstance(data, dict) or set(data) != {"base_token", "language", "changes"} or data["language"] not in ("en", "mr", "hi"):
            raise ValidationError("Invalid SEO correction.")
        if data["base_token"] != token(post):
            raise ValidationError("Post changed. Refresh the audit.")
        changes = validate_changes(post, data["language"], data["changes"])
        if not admin and PostSeoCorrection.objects.filter(post=post, author_auth_id=str(request.user.id), status="pending_review").exists():
            raise ValidationError("You already have a pending SEO correction for this post.")
        item = PostSeoCorrection.objects.create(post=post, author_auth_id=str(request.user.id),
            base_token=token(post), content_version=post_label(post), before={key: getattr(post, key) for key in changes},
            changes=changes, language=data["language"])
        if admin:
            apply_correction(post, item, str(request.user.id))
        return Response(serialize(item), status=201)


class SeoCorrectionQueue(PrivateStaffView):
    def get(self, request):
        queryset = PostSeoCorrection.objects.select_related("post")
        admin = IsPortalAdmin().has_permission(request, self)
        if not admin:
            staff, _, categories = access(request)
            queryset = queryset.filter(author_auth_id=staff.auth_user_id, post__category__slug__in=categories, post__category__is_active=True)
        status = request.query_params.get("status", "pending_review")
        if status not in ("pending_review", "approved", "rejected"):
            raise ValidationError("Invalid status.")
        queryset = queryset.filter(status=status).order_by("-created_at", "-pk")
        # The Admin queue opts in to fixed ten-row pages. Preserve the legacy
        # response for existing callers and the Staff corrections view.
        if "page" in request.query_params:
            try:
                requested = int(request.query_params["page"])
            except (TypeError, ValueError):
                raise ValidationError("Invalid page.")
            if requested < 1:
                raise ValidationError("Invalid page.")
            paginator = Paginator(queryset, management_page_size(request, default=10))
            page = paginator.page(min(requested, paginator.num_pages))
            return Response({"total": paginator.count, "page": page.number,
                             "page_size": paginator.per_page,
                             "rows": [serialize(item) for item in page.object_list]})
        return Response({"total": queryset.count(), "rows": [serialize(item) for item in queryset[:100]]})

    @transaction.atomic
    def patch(self, request, correction_id=None):
        if not IsPortalAdmin().has_permission(request, self):
            raise PermissionDenied("Administrator access required.")
        if not isinstance(request.data, dict) or set(request.data) != {"action"} or request.data["action"] not in ("approve", "reject"):
            raise ValidationError("Invalid review action.")
        item = get_object_or_404(PostSeoCorrection.objects.select_for_update(), pk=correction_id, status="pending_review")
        post = get_object_or_404(Post.objects.select_for_update().select_related("category"), pk=item.post_id)
        if request.data["action"] == "approve":
            if post.status != Post.Status.PUBLISHED or not post.published_at:
                raise ValidationError("Post is no longer published.")
            apply_correction(post, item, str(request.user.id))
        else:
            item.status = "rejected"
            item.reviewer_auth_id = str(request.user.id)
            item.reviewed_at = timezone.now()
            item.save(update_fields=["status", "reviewer_auth_id", "reviewed_at", "updated_at"])
        return Response(serialize(item))
