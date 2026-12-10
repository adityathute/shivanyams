"""Record successful authenticated Django admin HTML navigation separately."""

import logging

from django.db import DatabaseError

from .models import ExcludedTrafficEvent
from .visitor_analytics import account_key

logger = logging.getLogger(__name__)


class AdminPanelTrafficMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if request.method != "GET" or response.status_code != 200:
            return response
        match = getattr(request, "resolver_match", None)
        if not match or match.namespace != "admin" or match.url_name == "login":
            return response
        if not response.get("Content-Type", "").startswith("text/html"):
            return response
        user = request.user
        if not (user.is_authenticated and user.is_active and user.is_staff):
            return response
        # Store the route name, not object IDs, search queries or form data.
        try:
            ExcludedTrafficEvent.objects.create(
                kind="admin", source="admin_panel",
                identity_key=account_key(f"django-admin:{user.pk}"),
                path=match.view_name[:1000],
            )
        except DatabaseError:
            # Analytics must not break an otherwise successful admin page.
            logger.warning("Admin panel traffic recording failed")
        return response
