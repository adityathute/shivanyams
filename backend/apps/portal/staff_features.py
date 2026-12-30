"""Category-scoped published content workspace. No private administrator drafts."""
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .content_versions import pending_version
from .google_indexing import queue_google_indexing
from .google_indexing import snapshot as google_snapshot
from .indexnow import queue_indexnow
from .models import (
    Comment,
    CommentReport,
    ContactMessage,
    Post,
    PostQuestion,
    PostReport,
    StaffFeatureAudit,
)
from .public_content import public_post_filter
from .staff_dashboard import PrivateStaffView
from .staff_management import management_page_size, page_number
from .staff_submissions import access


class StaffContentHub(PrivateStaffView):
    def get(self, request):
        _, grants, categories = access(request)
        if not {"content_hub.access", "seo.correct"}.intersection(grants):
            raise PermissionDenied("Content workspace permission required.")
        if set(request.query_params) - {"page", "q", "category", "page_size"}:
            raise ValidationError("Unsupported filter.")
        page = page_number(request.query_params.get("page", "1"))
        size = management_page_size(request)
        term = request.query_params.get("q", "").strip()
        category = request.query_params.get("category", "")
        if len(term) > 200 or (category and category not in categories):
            raise ValidationError("Invalid filter.")
        posts = Post.objects.filter(public_post_filter(), category__is_active=True, category__slug__in=categories)
        if category:
            posts = posts.filter(category__slug=category)
        if term:
            posts = posts.filter(Q(title_en__icontains=term) | Q(slug__icontains=term))
        rows = list(posts.order_by("-updated_at", "-pk").values("id", "title_en", "slug", "category__slug", "updated_at")[(page-1)*size:page*size])
        return Response({"rows": rows, "total": posts.count(), "page": page, "page_size": size, "categories": categories})


# Separate delegated read queues: no personal identity fields or global mutations.
# Existing administrator APIs remain authoritative for replies and moderation.
FEATURES = {
    "tags": "tags.view",
    "contact-messages": "contact.summary",
    "comments": "comments.view",
    "questions": "questions.view",
    "reports": "reports.view",
}


WRITE_GRANTS = {"tags":"tags.manage.delegated","contact-messages":"contact.manage.delegated","comments":"comments.manage.delegated","questions":"questions.manage.delegated","reports":"reports.manage.delegated"}


class StaffFeatureQueue(PrivateStaffView):
    def get(self, request, feature):
        permission = FEATURES.get(feature)
        if permission is None:
            raise ValidationError("Unknown feature.")
        _member, grants, categories = access(request)
        can_write = WRITE_GRANTS[feature] in grants
        if permission not in grants and not can_write:
            raise PermissionDenied("Feature permission required.")
        if set(request.query_params) - {"page", "page_size"}:
            raise ValidationError("Unsupported filter.")
        page = page_number(request.query_params.get("page", "1"))
        size = management_page_size(request)
        posts = Post.objects.filter(public_post_filter(), category__is_active=True, category__slug__in=categories)
        if feature == "tags" and can_write:
            rows = [{"id": row.pk, "title": row.title_en, "status": "Published", "detail": ", ".join(row.meta_keywords or [])} for row in posts.order_by("-updated_at", "-pk")[:500]]
        elif feature == "tags":
            # Keywords are shared globally; never rename or delete across categories.
            counts = {}
            for keywords in posts.values_list("meta_keywords", flat=True).iterator():
                for tag in set(value.strip() for value in keywords if isinstance(value, str) and value.strip()) if isinstance(keywords, list) else ():
                    counts[tag] = counts.get(tag, 0) + 1
            rows = [{"id": tag, "title": tag, "status": str(count) + " posts"} for tag, count in sorted(counts.items())]
        elif feature == "contact-messages" and can_write:
            rows = [{"id": row.pk, "title": row.subject, "status": row.status, "detail": row.message} for row in ContactMessage.objects.all().order_by("-created_at", "-pk")[:500]]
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
        return Response({"rows": rows[(page-1)*size:page*size], "total": len(rows), "page": page, "page_size": size, "read_only": not can_write})


    @transaction.atomic
    def patch(self, request, feature):
        permission = WRITE_GRANTS.get(feature)
        if permission is None:
            raise ValidationError("Unknown feature.")
        member, _, categories = access(request, permission)
        data = request.data
        if not isinstance(data, dict) or set(data) != {"id", "value"}:
            raise ValidationError("Provide an item ID and action value.")
        value = data["value"]
        if not isinstance(value, str) or not value.strip() or len(value) > 2000:
            raise ValidationError("Invalid action value.")
        value = value.strip()
        key = str(data["id"])
        posts = Post.objects.filter(public_post_filter(), category__is_active=True, category__slug__in=categories)
        if feature != "reports" and (not key.isascii() or not key.isdecimal() or len(key) > 18):
            raise ValidationError("Invalid item ID.")
        if feature == "tags":
            item = get_object_or_404(posts.select_for_update(), pk=int(key))
            if pending_version(item):
                raise ValidationError("Resolve pending content revision first.")
            before = {"keywords": item.meta_keywords}
            tags = list(dict.fromkeys(tag.strip() for tag in value.split(",") if tag.strip()))
            if not tags or len(tags) > 30 or any(len(tag) > 120 for tag in tags):
                raise ValidationError("Provide 1–30 tags, up to 120 characters each.")
            previous = google_snapshot(item)
            item.meta_keywords = tags
            item.save(update_fields=["meta_keywords", "updated_at"])
            after = {"keywords": tags}
            queue_indexnow(item)
            queue_google_indexing(item, previous)
        elif feature == "comments":
            item = get_object_or_404(Comment.objects.select_for_update(), pk=int(key), post__in=posts)
            if value not in Comment.Status.values:
                raise ValidationError("Invalid comment status.")
            before = {"status": item.status}
            item.status = value
            item.reviewed_by_auth_id = member.auth_user_id
            item.reviewed_at = timezone.now()
            item.save(update_fields=["status", "reviewed_by_auth_id", "reviewed_at", "updated_at"])
            after = {"status": value}
        elif feature == "questions":
            item = get_object_or_404(PostQuestion.objects.select_for_update(), pk=int(key), post__in=posts, status=PostQuestion.Status.ACTIVE, answer_visibility=PostQuestion.AnswerVisibility.PUBLIC)
            before = {"answer": item.answer}
            item.answer = value
            item.answered_by_auth_id = member.auth_user_id
            item.answered_at = timezone.now()
            item.save(update_fields=["answer", "answered_by_auth_id", "answered_at", "updated_at"])
            after = {"answer": value}
        elif feature == "reports":
            prefix, _, number = key.partition("-")
            if not number.isascii() or not number.isdecimal() or len(number) > 18 or prefix not in ("post", "comment"):
                raise ValidationError("Invalid report ID.")
            queryset = PostReport.objects.filter(post__in=posts) if prefix == "post" else CommentReport.objects.filter(comment__post__in=posts)
            item = get_object_or_404(queryset.select_for_update(), pk=int(number))
            if value not in ("reviewed", "dismissed"):
                raise ValidationError("Invalid resolution.")
            before = {"status": item.status}
            item.status = value
            item.save(update_fields=["status", "updated_at"])
            after = {"status": value}
        else:
            item = get_object_or_404(ContactMessage.objects.select_for_update(), pk=int(key))
            if not item.email or item.status == ContactMessage.Status.REPLIED:
                raise ValidationError("Message already replied to or missing email.")
            before = {"status": item.status}
            # Record the reply before sending via a committed outbox is preferred;
            # existing support workflow uses synchronous SMTP.
            sent = send_mail("Re: " + item.subject, value + "\n\nSHIVANYAMS Support", None, [item.email], fail_silently=False)
            if not sent:
                raise ValidationError("Email provider did not accept the message.")
            item.admin_reply = value
            item.status = ContactMessage.Status.REPLIED
            item.replied_at = timezone.now()
            item.save(update_fields=["admin_reply", "status", "replied_at", "updated_at"])
            after = {"status": item.status}
        StaffFeatureAudit.objects.create(actor_auth_id=member.auth_user_id, feature=feature, target=key, before=before, after=after)
        return Response({"ok": True})


class StaffTags(PrivateStaffView):
    """Tag operations affect only permitted published posts."""
    def scope(self, request, write=False):
        member, grants, categories = access(request)
        can_write = "tags.manage.delegated" in grants
        if not can_write and (write or "tags.view" not in grants):
            raise PermissionDenied("Tag permission required.")
        return member, can_write, Post.objects.filter(
            public_post_filter(), category__is_active=True, category__slug__in=categories)

    def listing(self, posts):
        counts = {}
        for keywords in posts.values_list("meta_keywords", flat=True).iterator():
            for tag in set(t for t in keywords if isinstance(t, str) and t.strip()) if isinstance(keywords, list) else ():
                counts[tag] = counts.get(tag, 0) + 1
        return [{"name": name, "count": count} for name, count in sorted(counts.items())]

    def get(self, request):
        _, can_write, posts = self.scope(request)
        return Response({"tags": self.listing(posts), "read_only": not can_write})

    @transaction.atomic
    def change(self, request, delete=False):
        member, _, posts = self.scope(request, write=True)
        data = request.data
        if not isinstance(data, dict) or set(data) != ({"name"} if delete else {"old_name", "new_name"}):
            raise ValidationError("Invalid tag action.")
        old = data["name" if delete else "old_name"]
        new = None if delete else data["new_name"]
        if not isinstance(old, str) or not old.strip() or (not delete and (
                not isinstance(new, str) or not new.strip() or len(new.strip()) > 100)):
            raise ValidationError("Invalid tag name.")
        if new is not None:
            new = new.strip()
        for item in posts.filter(meta_keywords__contains=[old]).select_for_update().order_by("pk"):
            if pending_version(item):
                raise ValidationError("Resolve pending content revision first.")
            before = list(item.meta_keywords)
            after = list(dict.fromkeys(new if tag == old else tag for tag in before if not (delete and tag == old)))
            if before == after:
                continue
            previous = google_snapshot(item)
            item.meta_keywords = after
            item.save(update_fields=["meta_keywords", "updated_at"])
            queue_indexnow(item)
            queue_google_indexing(item, previous)
            StaffFeatureAudit.objects.create(actor_auth_id=member.auth_user_id, feature="tags",
                                             target=str(item.pk), before={"keywords": before},
                                             after={"keywords": after})
        return Response({"tags": self.listing(posts)})

    def patch(self, request):
        return self.change(request)

    def delete(self, request):
        return self.change(request, delete=True)


class StaffContact(PrivateStaffView):
    def get(self, request):
        _, grants, _ = access(request)
        if "contact.manage.delegated" not in grants:
            if "contact.summary" not in grants:
                raise PermissionDenied("Contact permission required.")
            return Response({"summary": {status: ContactMessage.objects.filter(status=status).count()
                                         for status in ContactMessage.Status.values}})
        fields = ("id", "submission_type", "name", "email", "user_full_name",
                  "category", "rating", "subject", "message", "status",
                  "admin_reply", "created_at", "replied_at")
        return Response(list(ContactMessage.objects.order_by("-created_at", "-pk").values(*fields)))

    @transaction.atomic
    def patch(self, request):
        member, _, _ = access(request, "contact.manage.delegated")
        data = request.data
        if not isinstance(data, dict) or data.get("action") not in ("read", "reply"):
            raise ValidationError("Invalid contact action.")
        key = data.get("id")
        if type(key) is not int or key <= 0:
            raise ValidationError("Invalid message ID.")
        item = get_object_or_404(ContactMessage.objects.select_for_update(), pk=key)
        before = {"status": item.status}
        if data["action"] == "read":
            if item.status == ContactMessage.Status.NEW:
                item.status = ContactMessage.Status.READ
                item.save(update_fields=["status", "updated_at"])
        else:
            reply = data.get("reply")
            if not isinstance(reply, str) or not reply.strip() or len(reply) > 2000:
                raise ValidationError("Enter a reply of up to 2000 characters.")
            if not item.email or item.status == ContactMessage.Status.REPLIED:
                raise ValidationError("Message already replied to or missing email.")
            if not send_mail("Re: " + item.subject, reply.strip() + "\\n\\nSHIVANYAMS Support",
                             None, [item.email], fail_silently=False):
                raise ValidationError("Email provider did not accept the message.")
            item.admin_reply = reply.strip()
            item.status = ContactMessage.Status.REPLIED
            item.replied_at = timezone.now()
            item.save(update_fields=["admin_reply", "status", "replied_at", "updated_at"])
        StaffFeatureAudit.objects.create(actor_auth_id=member.auth_user_id, feature="contact-messages",
                                         target=str(key), before=before, after={"status": item.status})
        return Response({"status": item.status, "replied_at": item.replied_at})


class StaffComments(PrivateStaffView):
    def scope(self, request, write=False):
        member, grants, categories = access(request)
        can_write = "comments.manage.delegated" in grants
        if not can_write and (write or "comments.view" not in grants):
            raise PermissionDenied("Comment permission required.")
        posts = Post.objects.filter(public_post_filter(), category__is_active=True, category__slug__in=categories)
        return member, can_write, Comment.objects.filter(post__in=posts)

    def get(self, request):
        _, can_write, comments = self.scope(request)
        rows = comments.select_related("post").annotate(
            likes_count=Count("reactions", filter=Q(reactions__reaction="like")),
            dislikes_count=Count("reactions", filter=Q(reactions__reaction="dislike")),
        ).order_by("-created_at", "-pk")
        return Response({"rows": [{
            "id": row.pk, "post": row.post_id, "post_title": row.post.title_en,
            "parent": row.parent_id, "author_name": row.author_name,
            "author_avatar": row.author_avatar, "user_auth_id": "",
            "content": row.content, "status": row.status, "is_admin_reply": row.is_admin_reply,
            "likes_count": row.likes_count, "dislikes_count": row.dislikes_count,
            "created_at": row.created_at,
        } for row in rows], "read_only": not can_write})

    @transaction.atomic
    def patch(self, request):
        member, _, comments = self.scope(request, write=True)
        data = request.data
        if not isinstance(data, dict) or set(data) != {"id", "status"} or type(data["id"]) is not int:
            raise ValidationError("Invalid moderation action.")
        if data["status"] not in ("approved", "hidden", "rejected"):
            raise ValidationError("Invalid comment status.")
        item = get_object_or_404(comments.select_for_update(), pk=data["id"])
        before = {"status": item.status}
        item.status = data["status"]
        item.reviewed_by_auth_id = member.auth_user_id
        item.reviewed_at = timezone.now()
        item.save(update_fields=["status", "reviewed_by_auth_id", "reviewed_at", "updated_at"])
        StaffFeatureAudit.objects.create(actor_auth_id=member.auth_user_id, feature="comments",
                                         target=str(item.pk), before=before, after={"status": item.status})
        return Response({"ok": True})

    @transaction.atomic
    def post(self, request):
        member, _, comments = self.scope(request, write=True)
        data = request.data
        if not isinstance(data, dict) or set(data) != {"post", "parent", "content"}:
            raise ValidationError("Invalid reply.")
        if type(data["post"]) is not int or type(data["parent"]) is not int:
            raise ValidationError("Invalid reply target.")
        content = data["content"]
        if not isinstance(content, str) or not content.strip() or len(content) > 2000:
            raise ValidationError("Enter a reply of up to 2000 characters.")
        parent = get_object_or_404(comments.select_for_update(), pk=data["parent"],
                                   post_id=data["post"], parent__isnull=True, status=Comment.Status.APPROVED)
        item = Comment.objects.create(post_id=parent.post_id, parent=parent,
                                      user_auth_id=member.auth_user_id, author_name=member.display_name or "SHIVANYAMS Staff",
                                      content=content.strip(), language=parent.language,
                                      status=Comment.Status.APPROVED, reviewed_by_auth_id=member.auth_user_id,
                                      reviewed_at=timezone.now())
        StaffFeatureAudit.objects.create(actor_auth_id=member.auth_user_id, feature="comments",
                                         target=str(item.pk), before={}, after={"action": "reply", "parent": parent.pk})
        return Response({"id": item.pk}, status=201)


class StaffQuestions(PrivateStaffView):
    def scope(self, request, write=False):
        member, grants, categories = access(request)
        can_write = "questions.manage.delegated" in grants
        if not can_write and (write or "questions.view" not in grants):
            raise PermissionDenied("Question permission required.")
        posts = Post.objects.filter(public_post_filter(), category__is_active=True, category__slug__in=categories)
        return member, can_write, PostQuestion.objects.filter(post__in=posts, status=PostQuestion.Status.ACTIVE, answer_visibility=PostQuestion.AnswerVisibility.PUBLIC)

    def get(self, request):
        _, can_write, questions = self.scope(request)
        rows = questions.select_related("post").annotate(helpful_count=Count("helpful_votes")).order_by("-created_at", "-pk")
        return Response({"read_only": not can_write, "results": [{
            "id": row.pk, "post": row.post_id, "post_title": row.post.title_en,
            "post_slug": row.post.slug, "author_name": row.author_name, "user_auth_id": "",
            "question": row.question, "language": row.language, "answer": row.answer,
            "answer_visibility": row.answer_visibility, "answered": bool(row.answer),
            "status": row.status, "helpful_count": row.helpful_count,
            "created_at": row.created_at, "answered_at": row.answered_at,
        } for row in rows]})

    @transaction.atomic
    def patch(self, request):
        member, _, questions = self.scope(request, write=True)
        data = request.data
        if not isinstance(data, dict) or set(data) != {"id", "answer"} or type(data["id"]) is not int:
            raise ValidationError("Invalid answer action.")
        answer = data["answer"]
        if not isinstance(answer, str) or not answer.strip() or len(answer) > 2000:
            raise ValidationError("Enter an answer of up to 2000 characters.")
        item = get_object_or_404(questions.select_for_update(), pk=data["id"])
        before = {"answer": item.answer}
        item.answer = answer.strip()
        item.answered_by_auth_id = member.auth_user_id
        item.answered_at = timezone.now()
        item.save(update_fields=["answer", "answered_by_auth_id", "answered_at", "updated_at"])
        StaffFeatureAudit.objects.create(actor_auth_id=member.auth_user_id, feature="questions",
                                         target=str(item.pk), before=before, after={"answer": item.answer})
        return Response({"ok": True})


class StaffReports(PrivateStaffView):
    def get(self, request):
        _, grants, categories = access(request)
        can_write = "reports.manage.delegated" in grants
        if not can_write and "reports.view" not in grants:
            raise PermissionDenied("Report permission required.")
        posts = Post.objects.filter(public_post_filter(), category__is_active=True, category__slug__in=categories)
        rows = []
        for report in PostReport.objects.filter(post__in=posts).select_related("post"):
            rows.append({"id": report.post_id, "post": report.post_id, "post_title": report.post.title_en,
                         "parent": None, "author_name": "", "content": report.post.title_en,
                         "reports": [self.report_data(report, "post", report.post_id)]})
        for report in CommentReport.objects.filter(comment__post__in=posts).select_related("comment__post"):
            comment = report.comment
            rows.append({"id": comment.pk, "post": comment.post_id, "post_title": comment.post.title_en,
                         "parent": comment.parent_id, "author_name": comment.author_name, "content": comment.content,
                         "reports": [self.report_data(report, "reply" if comment.parent_id else "comment", comment.pk)]})
        return Response({"rows": rows, "read_only": not can_write})

    @staticmethod
    def report_data(report, kind, target):
        return {"id": report.pk, "reporter_auth_id": "", "reporter_name": "Community member",
                "reason": report.reason, "details": report.details, "status": report.status,
                "created_at": report.created_at, "report_type": kind, "target_id": target}

    @transaction.atomic
    def patch(self, request):
        member, _, categories = access(request, "reports.manage.delegated")
        data = request.data
        if not isinstance(data, dict) or set(data) not in ({"post_report_id", "report_status"}, {"report_id", "report_status"}):
            raise ValidationError("Invalid report action.")
        key = "post_report_id" if "post_report_id" in data else "report_id"
        if type(data[key]) is not int or data["report_status"] not in ("reviewed", "dismissed"):
            raise ValidationError("Invalid report resolution.")
        posts = Post.objects.filter(public_post_filter(), category__is_active=True, category__slug__in=categories)
        reports = PostReport.objects.filter(post__in=posts) if key == "post_report_id" else CommentReport.objects.filter(comment__post__in=posts)
        item = get_object_or_404(reports.select_for_update(), pk=data[key], status="open")
        before = {"status": item.status}
        item.status = data["report_status"]
        item.save(update_fields=["status", "updated_at"])
        StaffFeatureAudit.objects.create(actor_auth_id=member.auth_user_id, feature="reports",
                                         target=key + "-" + str(item.pk), before=before, after={"status": item.status})
        return Response({"ok": True})
