"""Read-only admin access to the existing bounded VPS health snapshot."""
from django.conf import settings
from django.utils import timezone
from rest_framework.response import Response

from .permissions import IsPortalAdmin
from .staff_dashboard import PrivateStaffView
from .vps_health import read_snapshot


class AdminVpsHealth(PrivateStaffView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request):
        now = timezone.now()
        filename = settings.PORTAL_VPS_HEALTH_FILE
        snapshot = read_snapshot(filename, now)
        return Response({
            "configured": bool(filename),
            "checked_at": now.isoformat(),
            "snapshot": snapshot,
        })
