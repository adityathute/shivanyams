# File Location: shivanyams/backend/config/urls.py
# References:
#   shivanya-sdk v1.0.0 (branch sdk-v2)
#   shivanya-auth v1.0.0 (branch auth-v2)
#
# Repository Commit: 242c8dc67ae4fe9bee727b883d9a0100b808eed7
# Both repositories are read-only references.
#
# Cleanup Status: Cleanup Pending
# Cleanup Info: Audited root health/admin/Portal route registration; clarified health view and preserved endpoint paths and permissions. No UI/CSS applies. DEBUG-only static route for local Gunicorn; API routes unchanged; UI/CSS: 0; runtime verification pending.

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    """Return a lightweight liveness response for the Portal API."""
    return Response({"status": "ok", "service": "shivanyams-job-portal-api"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("health/", health),
    path("api/v1/portal/", include("apps.portal.urls")),
]

# Local Gunicorn testing only. Production static files are served by Nginx.
if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
