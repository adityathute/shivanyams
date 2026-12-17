"""Aggregate achievements for verified admins and active staff."""
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .achievement_calculations import measurement, website_measurements
from .achievement_services import projection, reconcile
from .models import PortalStaff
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
        if set(request.query_params) - {"scope", "owner"}:
            raise ValidationError("Unsupported filters.")
        scope = request.query_params.get("scope", "website")
        owner = request.query_params.get("owner")
        if scope not in ("website", "team", "personal"):
            raise ValidationError("Invalid scope.")
        if owner is not None and (not admin or scope != "personal" or not valid_identity(owner)):
            raise PermissionDenied("Only administrators can select a contributor.")
        owner = (owner or str(request.user.id)) if scope == "personal" else ""
        result = projection(scope, owner)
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
