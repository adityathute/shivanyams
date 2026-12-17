"""Aggregate achievements for verified admins and active staff."""
from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .achievement_calculations import measurement, website_measurements
from .achievement_services import projection, reconcile
from .models import AchievementRead, AchievementRecord, PortalStaff
from .permissions import IsPortalAdmin
from .staff_access import valid_identity
from .staff_dashboard import PrivateStaffView, current_staff
from .statistics_auth import auth_statistics


class Achievements(PrivateStaffView):
    def get(self, request):
        admin = IsPortalAdmin().has_permission(request, self)
        access = None if admin else current_staff(request)
        if not admin and access is None:
            raise PermissionDenied("Active staff or administrator access required.")
        if set(request.query_params) - {"scope", "owner", "page"}:
            raise ValidationError("Unsupported filters.")
        scope = request.query_params.get("scope", "website")
        owner = request.query_params.get("owner")
        if scope not in ("website", "team", "personal"):
            raise ValidationError("Invalid scope.")
        if owner is not None and (not admin or scope != "personal" or not valid_identity(owner)):
            raise PermissionDenied("Only administrators can select a contributor.")
        owner = (owner or str(request.user.id)) if scope == "personal" else ""
        raw_page = request.query_params.get("page", "1")
        if not raw_page.isascii() or not raw_page.isdecimal() or len(raw_page) > 6 or not 1 <= int(raw_page) <= 100000:
            raise ValidationError("Invalid page.")
        result = projection(scope, owner, str(request.user.id), int(raw_page))
        if admin and scope == "personal":
            result["contributors"] = list(PortalStaff.objects.order_by("display_name", "pk").values("auth_user_id", "display_name")[:500])
        return Response(result)

    def post(self, request):
        if not IsPortalAdmin().has_permission(request, self):
            raise PermissionDenied("Administrator access required.")
        if request.data != {} or request.query_params:
            raise ValidationError("No parameters accepted.")
        now = timezone.now()
        # Auth is only queried with the authenticated administrator's verified token.
        from django.core.cache import cache
        lock = "portal:achievements:website-refresh"
        if not cache.add(lock, True, timeout=300):
            return Response({"detail": "Refresh already running."}, status=409)
        try:
            data = website_measurements(now)
            auth = auth_statistics(request.auth, end=now)
            count = auth.get("total_registered_users")
            if type(count) is int and count >= 0:
                data["registered_accounts"] = measurement(count, "Observed authoritative Auth account total; deleted accounts and historical crossing dates unavailable.")
            reconcile("website", "", data, now)
        finally:
            cache.delete(lock)
        return Response(projection("website", ""))


class AchievementAcknowledgement(PrivateStaffView):
    def post(self, request):
        admin = IsPortalAdmin().has_permission(request, self)
        if not admin and current_staff(request) is None:
            raise PermissionDenied("Active staff or administrator access required.")
        ids = request.data.get("ids") if isinstance(request.data, dict) else None
        if request.query_params or not isinstance(ids, list) or not 1 <= len(ids) <= 50 or any(type(value) is not int or not 0 < value <= 9223372036854775807 for value in ids):
            raise ValidationError("Provide up to 50 valid milestone IDs.")
        account = str(request.user.id)
        records = AchievementRecord.objects.filter(pk__in=ids, historical=False).filter(
            Q(scope__in=("website", "team"), owner="") | Q(scope="personal", owner=account)
        )
        allowed = list(records.values_list("pk", flat=True))
        if set(allowed) != set(ids):
            raise PermissionDenied("One or more achievements cannot be acknowledged.")
        AchievementRead.objects.bulk_create([AchievementRead(account=account, record_id=pk) for pk in allowed], ignore_conflicts=True)
        return Response({"acknowledged": len(allowed)})
