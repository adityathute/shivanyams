"""Read-only drilldowns for the displayed dashboard card and cutoff."""
from datetime import timedelta
from statistics import median

from django.db.models import Count
from django.db.models.functions import ExtractHour, ExtractIsoWeekDay, TruncDate
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import ExcludedTrafficEvent, WebsiteView
from .permissions import IsPortalAdmin
from .statistics_records import pagination, record_window
from .statistics_scope import StatisticsScope, scoped

KINDS = ("admin", "staff", "search_bot", "ai_bot", "other_bot", "unknown")
BOTS = ("search_bot", "ai_bot", "other_bot")


def card_details(scope, card, offset, limit):
    lower, upper = scope.lower, scope.upper
    tz = timezone.get_current_timezone()
    today = timezone.localtime(upper, tz).replace(hour=0, minute=0, second=0, microsecond=0)
    yesterday = today - timedelta(days=1)
    web = scope.views()
    definition = "Recorded public website events in the displayed window."
    if card in ("today", "yesterday"):
        lower, upper = (today, upper) if card == "today" else (yesterday, today)
        web = scoped(WebsiteView.objects.all(), lower, upper, "viewed_at")
    elif card in ("growth", "median"):
        if card == "growth":
            current = web.count()
            previous = scoped(WebsiteView.objects.all(), lower - (upper - lower), lower, "viewed_at").count() if lower is not None else None
            rows = [{"label": "Current window", "views": current, "start": lower, "end": upper},
                    {"label": "Previous equal-duration window", "views": previous,
                     "start": lower - (upper - lower) if lower is not None else None, "end": lower}]
            value = round((current - previous) * 100 / previous, 2) if previous else None
            definition = "Growth = (current − previous) / previous × 100. Unavailable without a positive previous count."
        else:
            lower, upper = today - timedelta(days=8), yesterday
            daily = scoped(WebsiteView.objects.all(), lower, upper, "viewed_at")
            counts = dict(daily.annotate(day=TruncDate("viewed_at", tzinfo=tz)).order_by().values_list("day").annotate(n=Count("pk")))
            rows = [{"label": (lower + timedelta(days=i)).date().isoformat(), "views": counts.get((lower + timedelta(days=i)).date(), 0)} for i in range(7)]
            value = median(row["views"] for row in rows)
            definition = "Median of the seven complete calendar days before yesterday, including zero-view days."
        return lower, upper, len(rows), rows[offset:offset + limit], value, definition
    elif card in ("new", "returning"):
        # Same resolved identity and prior website history as dashboard visitor_cohorts.
        previous = scope.identities.event_identity_keys(WebsiteView.objects.filter(viewed_at__lt=lower)) if lower is not None else set()
        rows = [row for row in scope.identities.rows(events=web)
                if row["visitor_id"] and ((row["visitor_id"] in previous) == (card == "returning"))]
        fields = ("visitor_id", "full_name", "visitor_type", "total_views", "first_seen", "last_seen")
        return lower, upper, len(rows), [{k: row[k] for k in fields} for row in rows[offset:offset + limit]], len(rows), "First recorded website identity; first/last timestamps in this table are within the selected window."
    elif card.startswith("excluded_") or card.startswith("yesterday_"):
        kind = card.split("_", 1)[1]
        if card.startswith("yesterday_"):
            if kind not in ("bots", "admin", "unknown"):
                raise ValidationError({"card": "Unsupported card."})
            lower, upper = yesterday, today
        elif kind not in (*KINDS, "all"):
            raise ValidationError({"card": "Unsupported card."})
        events = scoped(ExcludedTrafficEvent.objects.all(), lower, upper, "viewed_at")
        if card.startswith("yesterday_"):
            events = events.filter(source="website")
        if kind == "bots":
            events = events.filter(kind__in=BOTS)
        elif kind != "all":
            events = events.filter(kind=kind)
        total = events.count()
        rows = list(events.order_by("-viewed_at", "-pk").values("id", "source", "kind", "path", "post_id", "agent", "verification", "viewed_at")[offset:offset + limit])
        return lower, upper, total, rows, total, "Excluded tracking events only; website and post events are not unique HTTP requests."
    elif card in ("peak_hour", "peak_day"):
        field = "hour" if card == "peak_hour" else "weekday"
        extract = ExtractHour if card == "peak_hour" else ExtractIsoWeekDay
        web = web.annotate(**{field: extract("viewed_at", tzinfo=tz)})
        peak = web.order_by().values(field).annotate(views=Count("pk")).order_by("-views", field).first()
        web = web.filter(**{field: peak[field]}) if peak else web.none()
        definition = "All recorded views in the busiest local hour or weekday of the displayed period."
    else:
        raise ValidationError({"card": "Unsupported card."})
    total = web.count()
    rows = list(web.order_by("-viewed_at", "-pk").values("id", "path", "referrer_url", "device", "browser", "language", "viewed_at")[offset:offset + limit])
    return lower, upper, total, rows, total, definition


class AdminStatisticsCardDetails(APIView):
    permission_classes = [IsPortalAdmin]

    def get(self, request):
        params = request.query_params
        if set(params) - {"card", "period", "as_of", "offset", "limit"} or any(len(params.getlist(k)) != 1 for k in params):
            raise ValidationError({"filters": "Unsupported or repeated filter."})
        period, lower, upper = record_window(params)
        offset, limit = pagination(params)
        if limit > 100:
            raise ValidationError({"limit": "Maximum 100 rows."})
        start, end, total, rows, value, definition = card_details(StatisticsScope(lower, upper), params.get("card", ""), offset, limit)
        response = Response({"period": period, "start": start, "end": end, "total": total, "results": rows,
                             "value": value, "definition": definition, "next_offset": offset + limit if offset + limit < total else None})
        response["Cache-Control"] = "private, no-store"
        return response
