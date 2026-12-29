"""Shared recorded navigation scope for the private admin live counter and terminal."""

from django.db.models import Q

from .models import ExcludedTrafficEvent, WebsiteView

SOURCES = ("website", "custom_admin", "custom_staff", "admin_panel")


def navigation_queries(now):
    web = WebsiteView.objects.filter(viewed_at__lte=now).exclude(
        Q(path="/admin/live") | Q(path__startswith="/admin/live/") |
        Q(path="/admin/terminal") | Q(path__startswith="/admin/terminal/"))
    excluded = ExcludedTrafficEvent.objects.filter(source__in=SOURCES, viewed_at__lte=now).exclude(
        Q(path="/admin/live") | Q(path__startswith="/admin/live/") |
        Q(path="/admin/terminal") | Q(path__startswith="/admin/terminal/"))
    return web, excluded

