"""Lightweight administrator-only actionable notification totals."""
from django.db.models import Exists, OuterRef, Q
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .achievement_services import valid_records
from .models import (
    AchievementRead,
    AchievementRecord,
    Comment,
    CommentReport,
    ContactMessage,
    ContentNotification,
    PostQuestion,
    PostReport,
    PostSeoCorrection,
    StaffSubmission,
)
from .permissions import IsPortalAdmin
from .staff_dashboard import PrivateStaffView, current_staff
from .public_content import public_post_filter
from .models import Post


class AdminNotificationCounts(PrivateStaffView):
    def get(self, request):
        if not IsPortalAdmin().has_permission(request, self):
            raise PermissionDenied("Administrator access required.")
        account = str(request.user.id)
        unread = valid_records(AchievementRecord.objects.filter(historical=False)).filter(
            Q(scope__in=("website", "team"), owner="") | Q(scope="personal", owner=account)
        ).annotate(seen=Exists(AchievementRead.objects.filter(account=account, record_id=OuterRef("pk")))).filter(seen=False)
        return Response({
            "contact": ContactMessage.objects.filter(status=ContactMessage.Status.NEW).count(),
            "comments": Comment.objects.filter(status=Comment.Status.PENDING).count(),
            "questions": PostQuestion.objects.filter(status=PostQuestion.Status.ACTIVE, answer="").count(),
            "reports": PostReport.objects.filter(status=PostReport.Status.OPEN).count() + CommentReport.objects.filter(status=CommentReport.Status.OPEN).count(),
            "content": ContentNotification.objects.filter(status=ContentNotification.Status.PENDING).count(),
            "seo": PostSeoCorrection.objects.filter(status="pending_review").count(),
            "staff": StaffSubmission.objects.filter(status="pending_review").exclude(events__action="discard").count(),
            "achievements": unread.count(),
            "achievement_website": unread.filter(scope="website").count(),
            "achievement_team": unread.filter(scope="team").count(),
            "achievement_personal": unread.filter(scope="personal").count(),
        })


class StaffNotificationCounts(PrivateStaffView):
    def get(self, request):
        access = current_staff(request)
        if access is None:
            raise PermissionDenied("Active staff access required.")
        _staff, grants, categories = access
        counts = {}
        posts = Post.objects.filter(public_post_filter(), category__is_active=True, category__slug__in=categories)
        if {"contact.summary", "contact.manage.delegated"}.intersection(grants):
            counts["contact"] = ContactMessage.objects.filter(status=ContactMessage.Status.NEW).count()
        if {"comments.view", "comments.manage.delegated"}.intersection(grants):
            counts["comments"] = Comment.objects.filter(post__in=posts, status=Comment.Status.PENDING).count()
        if {"questions.view", "questions.manage.delegated"}.intersection(grants):
            counts["questions"] = PostQuestion.objects.filter(post__in=posts, status=PostQuestion.Status.ACTIVE, answer="", answer_visibility=PostQuestion.AnswerVisibility.PUBLIC).count()
        if {"reports.view", "reports.manage.delegated"}.intersection(grants):
            counts["reports"] = PostReport.objects.filter(post__in=posts, status=PostReport.Status.OPEN).count() + CommentReport.objects.filter(comment__post__in=posts, status=CommentReport.Status.OPEN).count()
        if "content_hub.access" in grants:
            counts["content"] = ContentNotification.objects.filter(status=ContentNotification.Status.PENDING, possible_categories__contained_by=categories).exclude(possible_categories=[]).count()
        return Response(counts)
