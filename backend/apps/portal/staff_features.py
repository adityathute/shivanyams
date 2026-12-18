"""Category-scoped published content workspace. No private administrator drafts."""
from django.db.models import Q
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .models import Post
from .public_content import public_post_filter
from .staff_dashboard import PrivateStaffView
from .staff_management import page_number
from .staff_submissions import access


class StaffContentHub(PrivateStaffView):
    def get(self, request):
        _, grants, categories = access(request)
        if not {"content_hub.access", "seo.correct"}.intersection(grants):
            raise PermissionDenied("Content workspace permission required.")
        if set(request.query_params) - {"page", "q", "category"}:
            raise ValidationError("Unsupported filter.")
        page = page_number(request.query_params.get("page", "1"))
        term = request.query_params.get("q", "").strip()
        category = request.query_params.get("category", "")
        if len(term) > 200 or (category and category not in categories):
            raise ValidationError("Invalid filter.")
        posts = Post.objects.filter(public_post_filter(), category__is_active=True, category__slug__in=categories)
        if category:
            posts = posts.filter(category__slug=category)
        if term:
            posts = posts.filter(Q(title_en__icontains=term) | Q(slug__icontains=term))
        rows = list(posts.order_by("-updated_at", "-pk").values("id", "title_en", "slug", "category__slug", "updated_at")[(page-1)*15:page*15])
        return Response({"rows": rows, "total": posts.count(), "page": page, "page_size": 15, "categories": categories})
