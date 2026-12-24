"""Separate workflow events from website traffic and published inventory."""
from django.db.models import Count
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .analytics_window import record_window
from .models import PortalStaff, StaffSubmission, StaffSubmissionEvent
from .staff_statistics import EVENT_ACTIONS
from .statistics_records import pagination
from .statistics_scope import scoped


def workspace_report(request, *, access=None):
    params = request.query_params
    dimensions = {"workflow_action": "action", "category": "submission__category_slug",
                  "contributor": "submission__author_auth_id", "submission": "submission_id"}
    if access is not None:
        dimensions.pop("contributor")
    group = params.get("group", "workflow_action")
    allowed = {"source", "group", "period", "as_of", "offset", "limit", *dimensions}
    if group not in dimensions or set(params) - allowed or any(len(params.getlist(key)) != 1 for key in params):
        raise ValidationError({"filters": "Unsupported or repeated workspace filter."})
    period, lower, upper = record_window(params)
    offset, limit = pagination({"offset": params.get("offset", "0"), "limit": params.get("limit", "25")})
    if limit > 100:
        raise ValidationError({"limit": "Maximum 100 rows."})
    submissions = StaffSubmission.objects.all()
    if access is not None:
        staff, _, categories = access
        submissions = submissions.filter(author_auth_id=staff.auth_user_id, category_slug__in=categories)
    events = scoped(StaffSubmissionEvent.objects.filter(submission_id__in=submissions.values("pk")), lower, upper)
    for name, field in dimensions.items():
        if name not in params:
            continue
        value = params[name]
        if not value or len(value) > 128:
            raise ValidationError({name: "Invalid filter."})
        if name == "workflow_action" and value not in EVENT_ACTIONS:
            raise ValidationError({name: "Invalid action."})
        if name == "submission":
            try:
                value = int(value)
            except ValueError as exc:
                raise ValidationError({name: "Invalid submission ID."}) from exc
            if not 1 <= value <= 9223372036854775807:
                raise ValidationError({name: "Invalid submission ID."})
        events = events.filter(**{field: value})
    field = dimensions[group]
    ranked = events.order_by().values(field).annotate(views=Count("pk")).order_by("-views", field)
    total = ranked.count()
    rows = [{"key": row[field], "views": row["views"]} for row in ranked[offset:offset + limit]]
    if group == "contributor":
        profiles = PortalStaff.objects.in_bulk([row["key"] for row in rows])
        for row in rows:
            profile = profiles.get(row["key"])
            row["label"] = profile.display_name if profile and profile.display_name else "Historical contributor"
    elif group == "submission":
        titles = dict(submissions.filter(pk__in=[row["key"] for row in rows]).values_list("pk", "title"))
        for row in rows:
            row["label"] = titles.get(row["key"]) or str(row["key"])
    response = Response({
        "source": "workspace", "group": group, "period": period, "start": lower, "end": upper,
        "offset": offset, "limit": limit, "total_groups": total,
        "next_offset": offset + limit if offset + limit < total else None,
        "results": rows, "small_groups_suppressed": False,
        "definition": "Recorded staff submission workflow actions, including historical discarded drafts. Counts are events, not distinct published posts. Contributor means submission author, not necessarily the actor performing the action. Staff see only their own permitted categories.",
    })
    response["Cache-Control"] = "private, no-store"
    return response
