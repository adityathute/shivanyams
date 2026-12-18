"""Category-scoped published content workspace. No private administrator drafts."""
from django.db.models import Q
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .models import Post, Comment, PostQuestion, PostReport, CommentReport, ContactMessage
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


# Separate delegated read queues: no personal identity fields or global mutations.
# Existing administrator APIs remain authoritative for replies and moderation.
FEATURES = {
    "tags": "tags.view",
    "contact-messages": "contact.summary",
    "comments": "comments.view",
    "questions": "questions.view",
    "reports": "reports.view",
}


class StaffFeatureQueue(PrivateStaffView):
    def get(self, request, feature):
        permission = FEATURES.get(feature)
        if permission is None:
            raise ValidationError("Unknown feature.")
        _, _, categories = access(request, permission)
        if set(request.query_params) - {"page"}:
            raise ValidationError("Unsupported filter.")
        page = page_number(request.query_params.get("page", "1"))
        posts = Post.objects.filter(public_post_filter(), category__is_active=True, category__slug__in=categories)
        if feature == "tags":
            # Keywords are shared globally; never rename or delete across categories.
            counts = {}
            for keywords in posts.values_list("meta_keywords", flat=True).iterator():
                for tag in set(value.strip() for value in keywords if isinstance(value, str) and value.strip()) if isinstance(keywords, list) else ():
                    counts[tag] = counts.get(tag, 0) + 1
            rows = [{"id": tag, "title": tag, "status": str(count) + " posts"} for tag, count in sorted(counts.items())]
        elif feature == "contact-messages":
            # Contact categories are not post categories. Expose counts only, not private messages.
            rows = [{"id": status, "title": status.title(), "status": str(ContactMessage.objects.filter(status=status).count()) + " messages"} for status in ContactMessage.Status.values]
        elif feature == "comments":
            rows = [{"id": row.pk, "title": row.post.title_en, "status": row.status, "detail": row.content} for row in Comment.objects.filter(post__in=posts).select_related("post").order_by("-created_at", "-pk")[:500]]
        elif feature == "questions":
            rows = [{"id": row.pk, "title": row.post.title_en, "status": "answered" if row.answer else "unanswered", "detail": row.question} for row in PostQuestion.objects.filter(post__in=posts, status=PostQuestion.Status.ACTIVE, answer_visibility=PostQuestion.AnswerVisibility.PUBLIC).select_related("post").order_by("-created_at", "-pk")[:500]]
        else:
            rows = [{"id": "post-" + str(row.pk), "title": row.post.title_en, "status": row.status, "detail": row.reason} for row in PostReport.objects.filter(post__in=posts).select_related("post").order_by("-created_at", "-pk")[:250]]
            rows += [{"id": "comment-" + str(row.pk), "title": row.comment.post.title_en, "status": row.status, "detail": row.reason} for row in CommentReport.objects.filter(comment__post__in=posts).select_related("comment__post").order_by("-created_at", "-pk")[:250]]
        return Response({"rows": rows[(page-1)*15:page*15], "total": len(rows), "page": page, "page_size": 15, "read_only": True})
