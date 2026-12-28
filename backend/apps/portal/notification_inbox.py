# File Location: shivanyams/backend/apps/portal/notification_inbox.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 6fff28ccd64380e827b3b17901a3d06ae88d77ad
# Cleanup Status: Cleanup Pending
# Cleanup Info: Private candidate inbox and explicit review status; integration pending.
"""Admin-only notification inbox; no post publishing or import."""

import hashlib

from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.portal.data.notification_sources import SOURCES
from apps.portal.models import ContentNotification
from apps.portal.notification_amendments import amendment_signals, title_changed
from apps.portal.notification_controls import (
    control_state,
    enqueue_manual,
    schedule_allowed,
    set_automatic,
)
from apps.portal.notification_discovery import source_document_link
from apps.portal.notification_schedule import source_status
from apps.portal.permissions import IsPortalAdmin
from apps.portal.staff_dashboard import PrivateStaffView
from apps.portal.staff_submissions import access

from .staff_management import management_page_size

PAGE_SIZE = 15


@transaction.atomic
def record_candidate(candidate):
    source = next((row for row in SOURCES if row.key == candidate.source_key), None)
    if source is None:
        raise ValueError("Unregistered source")
    url = source_document_link(source, candidate.url)
    if not url or len(url) > 1000 or candidate.document_type not in ("html", "pdf"):
        raise ValueError("Invalid candidate")
    fingerprint = hashlib.sha256(f"{source.key}\n{url}".encode()).hexdigest()
    now = timezone.now()
    title = candidate.title[:500] or url[:500]
    categories = [category for category in source.categories if category in candidate.possible_categories]
    if not categories:
        raise ValueError("Candidate has no approved category")
    # Unchanged scans retain editorial status; observed title changes reopen review.
    row, created = ContentNotification.objects.get_or_create(
        fingerprint=fingerprint,
        defaults={
            "source_key": source.key, "source_url": url,
            "title": title, "amendment_signals": amendment_signals(title),
            "possible_categories": categories,
            "document_type": candidate.document_type, "last_seen_at": now,
        },
    )
    if not created:
        row = ContentNotification.objects.select_for_update().get(pk=row.pk)
        if row.last_seen_at <= now:
            changes = {"last_seen_at": now, "possible_categories": categories}
            signals = amendment_signals(title)
            if title_changed(row.title, title):
                changes.update(previous_title=row.title, title=title, title_changed_at=now,
                               status=ContentNotification.Status.PENDING,
                               reviewed_at=None, reviewed_by_auth_id="", updated_at=now)
            if signals != row.amendment_signals:
                changes["amendment_signals"] = signals
            ContentNotification.objects.filter(pk=row.pk).update(**changes)
    return created


class AdminContentNotifications(APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def finalize_response(self, request, response, *args, **kwargs):
        result = super().finalize_response(request, response, *args, **kwargs)
        result["Cache-Control"] = "private, no-store"
        return result

    def inbox_queryset(self, request):
        return ContentNotification.objects.all()

    def monitoring(self, request):
        return source_status()

    def get(self, request):
        size = management_page_size(request, default=PAGE_SIZE)
        queryset = self.inbox_queryset(request)
        counts = {key: 0 for key in ContentNotification.Status.values}
        for row in queryset.order_by().values("status").annotate(total=Count("pk")):
            counts[row["status"]] = row["total"]
        amendment_count = queryset.exclude(amendment_signals=[]).count()
        changed_count = queryset.filter(Q(title_changed_at__isnull=False) | Q(pdf_changed_at__isnull=False)).count()
        status = request.query_params.get("status", "all")
        if status != "all":
            if status not in ContentNotification.Status.values:
                raise ValidationError({"status": "Invalid status."})
            queryset = queryset.filter(status=status)
        kind = request.query_params.get("kind", "all")
        if kind == "amendment":
            queryset = queryset.exclude(amendment_signals=[])
        elif kind == "changed":
            queryset = queryset.filter(Q(title_changed_at__isnull=False) | Q(pdf_changed_at__isnull=False))
        elif kind != "all":
            raise ValidationError({"kind": "Invalid notification kind."})
        try:
            page = int(request.query_params.get("page", "1"))
            if not 1 <= page <= 100000:
                raise ValueError()
        except ValueError as exc:
            raise ValidationError({"page": "Invalid page."}) from exc
        total = queryset.count()
        rows = list(queryset.values(
            "id", "source_key", "title", "source_url", "possible_categories",
            "document_type", "status", "created_at", "last_seen_at",
            "amendment_signals", "previous_title", "title_changed_at",
            "pdf_sha256", "pdf_checked_at", "pdf_changed_at", "pdf_error",
        )[(page - 1) * size:page * size])
        return Response({"source_monitoring": self.monitoring(request), "counts": counts, "amendment_count": amendment_count, "changed_count": changed_count, "total": total, "page": page, "page_size": size, "rows": rows})

    def post(self, request):
        data = request.data
        if not isinstance(data, dict):
            raise ValidationError({"detail": "Invalid collection action."})
        if set(data) == {"action", "enabled"} and data["action"] == "set_automatic":
            if type(data["enabled"]) is not bool:
                raise ValidationError({"enabled": "Provide a boolean."})
            if data["enabled"] and not schedule_allowed():
                raise ValidationError({"detail": "Automatic collection is blocked by the environment safety gate."})
            set_automatic(data["enabled"])
            return Response(control_state())
        if set(data) == {"action"} and data["action"] == "fetch_all":
            if not enqueue_manual():
                return Response({"detail": "A manual collection is already queued or running."}, status=409)
            return Response(control_state(), status=202)
        raise ValidationError({"detail": "Invalid collection action."})

    def patch(self, request):
        data = request.data
        if not isinstance(data, dict) or set(data) != {"id", "status"}:
            raise ValidationError({"detail": "Provide ID and review status."})
        if type(data["id"]) is not int or data["id"] < 1 or data["status"] not in ContentNotification.Status.values:
            raise ValidationError({"detail": "Invalid ID or review status."})
        row = get_object_or_404(ContentNotification, pk=data["id"])
        row.status = data["status"]
        row.reviewed_by_auth_id = str(request.user.id) if row.status != ContentNotification.Status.PENDING else ""
        row.reviewed_at = timezone.now() if row.status != ContentNotification.Status.PENDING else None
        row.save(update_fields=["status", "reviewed_by_auth_id", "reviewed_at", "updated_at"])
        return Response({"id": row.pk, "status": row.status})



class StaffContentNotifications(PrivateStaffView):
    """Read-only candidate inbox; never inherit administrator write methods."""
    def inbox_queryset(self, request):
        _, _, categories = access(request, "content_hub.access")
        return ContentNotification.objects.filter(possible_categories__contained_by=categories).exclude(possible_categories=[])

    def monitoring(self, request):
        _, _, categories = access(request, "content_hub.access")
        allowed = {source.key for source in SOURCES if set(source.categories) <= set(categories)}
        state = source_status()
        sources = [row for row in state["sources"] if row["source_key"] in allowed]
        control = state["control"]
        reports = [{**row, "error": "", "diagnostic": ""} for row in control["reports"] if row["source"] in allowed]
        return {"scheduled_enabled": state["scheduled_enabled"], "sources": sources,
                "control": {**control, "reports": reports, "current_source": "", "last_error": "",
                            "total_sources": len(sources), "completed_sources": len(reports)}}

    def get(self, request):
        return AdminContentNotifications.get(self, request)
