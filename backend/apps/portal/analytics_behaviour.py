"""Behaviour summaries reuse established definitions, with explicit metric units."""
from django.db.models import Q
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .advanced_statistics import measured_activity, retention
from .models import PortalActivity, Post, WebsiteView
from .statistics import visitor_behaviour, visitor_cohorts
from .statistics_records import pagination
from .analytics_window import record_window
from .visitor_analytics import VisitorAnalytics

GROUPS = ("cohorts", "sessions", "entry", "exit", "retention", "daily", "engagement")


def metric(key, label, value, unit="count"):
    return {"key": key, "label": label, "views": value, "unit": unit}


def behaviour_report(request, *, staff_level=None):
    params = request.query_params
    if staff_level is not None and staff_level < 3:
        raise PermissionDenied("Level 3 website statistics required.")
    allowed = {"source", "group", "period", "as_of", "offset", "limit"}
    if set(params) - allowed or any(len(params.getlist(key)) != 1 for key in params):
        raise ValidationError({"filters": "Unsupported or repeated behaviour filter."})
    group = params.get("group", "cohorts")
    if group not in GROUPS:
        raise ValidationError({"group": "Unsupported behaviour grouping."})
    period, lower, upper = record_window(params)
    offset, limit = pagination({"offset": params.get("offset", "0"), "limit": params.get("limit", "25")})
    if limit > 100:
        raise ValidationError({"limit": "Maximum 100 rows."})
    identities = VisitorAnalytics(upper=upper) if group != "engagement" else None
    rows = []
    if group == "cohorts":
        calendar = WebsiteView.objects.filter(viewed_at__lt=upper)
        if staff_level is not None:
            calendar = calendar.exclude(Q(path__in=("/admin", "/staff")) |
                                        Q(path__startswith="/admin/") | Q(path__startswith="/staff/"))
        data = visitor_cohorts(calendar, lower, identities)
        rows = [metric("new", "New visitors", data["new_visitors"]),
                metric("returning", "Returning visitors", data["returning_visitors"])]
        definition = data["definition"]
    elif group in ("sessions", "entry", "exit"):
        # Existing estimator uses all public website records. Staff receive only
        # the cohort/retention and measured-public-activity summaries below.
        if staff_level is not None:
            raise PermissionDenied("Estimated session paths require administrator access.")
        data = visitor_behaviour(lower, upper, identities)
        if group == "sessions":
            fields = (("estimated_sessions", "Estimated sessions", "count"),
                      ("estimated_single_view_sessions", "Single-view sessions", "count"),
                      ("estimated_single_view_session_rate", "Single-view session rate", "percent"),
                      ("estimated_views_per_session", "Views per session", "count"),
                      ("estimated_mean_observed_span_seconds", "Mean observed session span", "seconds"),
                      ("missing_browser_views", "Views without browser identity", "count"))
            rows = [metric(key, label, data[key], unit) for key, label, unit in fields]
        else:
            field = "entries" if group == "entry" else "exits"
            rows = [metric(row["path"], row["path"], row[field]) for row in data[group + "_pages"]]
        definition = "Estimated sessions split after 30 minutes of inactivity; period boundaries truncate sessions. Entry/exit lists show top ten recorded paths. Observed span is not foreground engagement."
    elif group in ("retention", "daily"):
        if staff_level is not None:
            raise PermissionDenied("Use the existing staff retention report.")
        data = retention(upper, identities)
        if group == "daily":
            rows = [metric(row["day"], row["day"], row["visitors"]) for row in data["daily_unique"]]
        else:
            rows = [metric(key, label, data[key]) for key, label in
                    (("dau", "Active visitors — 24 hours"), ("wau", "Active visitors — 7 days"),
                     ("mau", "Active visitors — 30 days"), ("repeat_day_visitors_30d", "Repeat-day visitors"))]
            rows += [metric("d" + str(row["day"]), f'D{row["day"]} retention ({row["returned"]}/{row["eligible"]})',
                            row["percentage"], "percent") for row in data["cohorts"]]
        definition = data["definition"] + " Exact-day retention uses eligible first-recorded cohorts from the last 60 complete local days. These rolling windows do not follow the selected period."
    else:
        samples = PortalActivity.objects.all()
        if staff_level is not None:
            posts = Post.objects.filter(status=Post.Status.PUBLISHED, is_active=True,
                                        published_at__isnull=False, category__is_active=True)
            paths = {"/", "/jobs", "/schemes", "/exams", "/admit-cards", "/results", "/guides", "/videos", "/tools"}
            paths.update("/" + category + "/" + slug for category, slug in posts.values_list("category__slug", "slug"))
            samples = samples.filter(path__in=paths)
        data = measured_activity(lower, upper, samples)
        fields = (("measured_page_visits", "Measured page visits", "count"),
                  ("measured_sessions", "Measured sessions", "count"),
                  ("foreground_seconds", "Total foreground activity", "seconds"),
                  ("average_engagement_seconds", "Average measured engagement", "seconds"),
                  ("average_observed_session_seconds", "Average observed session", "seconds"),
                  ("average_scroll_percent", "Average measured scroll", "percent"),
                  ("short_single_page_percent", "Short ended single-page sessions", "percent"))
        if staff_level is not None and data["measured_page_visits"] < 5:
            fields = ()
        rows = [metric(key, label, data[key], unit) for key, label, unit in fields]
        definition = data["definition"]
    if staff_level is not None and group == "cohorts":
        rows = [row for row in rows if row["views"] >= 5]
    response = Response({
        "source": "behaviour", "group": group, "period": period, "start": lower, "end": upper,
        "offset": offset, "limit": limit, "total_groups": len(rows),
        "next_offset": offset + limit if offset + limit < len(rows) else None,
        "results": rows[offset:offset + limit], "small_groups_suppressed": staff_level is not None,
        "definition": definition,
    })
    response["Cache-Control"] = "private, no-store"
    return response
