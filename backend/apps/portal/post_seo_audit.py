"""Read-only saved-content audit with the same rules as table scores."""
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .content_versions import label, post_label
from .models import Post, StaffSubmission
from .permissions import IsPortalAdmin
from .post_table_metadata import audit_document, saved_post_payload
from .public_content import public_post_filter
from .seo_corrections import FIELDS, editable_fields, permitted_seo_target, token
from .staff_dashboard import PrivateStaffView, current_staff


class PostSeoAudit(PrivateStaffView):
    def get(self, request, kind, item_id):
        admin = IsPortalAdmin().has_permission(request, self)
        access = None if admin else current_staff(request)
        if not admin and access is None:
            raise PermissionDenied("Administrator or active staff access required.")
        language = request.query_params.get("language", "en")
        if language not in ("en", "mr", "hi") or set(request.query_params) - {"language"}:
            raise ValidationError("Invalid audit language.")
        if kind == "submission":
            queryset = StaffSubmission.objects.all()
            if not admin:
                queryset = queryset.filter(author_auth_id=access[0].auth_user_id, category_slug__in=access[2]).exclude(events__action="discard")
            item = get_object_or_404(queryset, pk=item_id)
            category = item.category_slug
            data = item.document.get("post", {})
            version = label(item.content_major, item.content_minor)
            title, slug, status = item.title, item.slug, item.status
        elif kind == "post":
            queryset = Post.objects.select_related("category")
            if not admin:
                queryset = queryset.filter(category__slug__in=access[2], category__is_active=True).filter(
                    Q(owner_auth_id=access[0].auth_user_id) | public_post_filter()
                )
            item = get_object_or_404(queryset, pk=item_id)
            category = item.category.slug
            data = saved_post_payload(item)
            version = post_label(item)
            title, slug, status = item.title_en, item.slug, item.status
        else:
            raise ValidationError("Invalid audit item type.")
        result = audit_document(category, data, language)
        editable = kind == "post" and item.status == "published" and bool(item.published_at)
        if editable and not admin:
            try:
                permitted_seo_target(item, access)
            except PermissionDenied:
                editable = False
        return Response({**result, "checked_at": timezone.now().isoformat(), "editable_fields": editable_fields(result) if editable else [],
                         "seo_values": {field: data.get(field, [] if field == "meta_keywords" else "") for field in FIELDS},
                         "current_values": {field: data.get(field, "") for field in ("title_en", "title_mr", "title_hi", "summary_en", "summary_mr", "summary_hi", "featured_image_url", "slug")}, "base_token": token(item) if editable else "", "admin": admin, "title": title, "slug": slug, "status": status, "version": version,
                         "category": category, "languages": ["en", "mr", "hi"] if category == "guides" else ["en"]})
