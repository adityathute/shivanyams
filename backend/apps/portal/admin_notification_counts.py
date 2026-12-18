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
from .staff_dashboard import PrivateStaffView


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
            "staff": StaffSubmission.objects.filter(status="pending_review").count(),
            "achievements": unread.count(),
            "achievement_website": unread.filter(scope="website").count(),
            "achievement_team": unread.filter(scope="team").count(),
            "achievement_personal": unread.filter(scope="personal").count(),
        })
