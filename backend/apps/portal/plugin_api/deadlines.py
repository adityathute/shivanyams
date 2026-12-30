"""Read-only application status; use the Indian local clock for notices."""
from zoneinfo import ZoneInfo

from django.db.models import (
    Case,
    CharField,
    DateField,
    F,
    OuterRef,
    Q,
    Subquery,
    TimeField,
    Value,
    When,
)
from django.utils import timezone

from ..models import PostDate


def with_application_status(qs, now=None):
    local = (now or timezone.now()).astimezone(ZoneInfo("Asia/Kolkata"))
    today, clock = local.date(), local.time()
    rows = PostDate.objects.filter(post_id=OuterRef("pk")).annotate(
        effective_date=Case(
            When(date_format="single", then=F("date")),
            When(date_format="range", then=F("end_date")),
            When(date_format__in=["revised", "revised_with_time"], then=F("new_date")),
            output_field=DateField(),
        ),
        effective_time=Case(
            When(date_format="single", then=F("time")),
            When(date_format="revised_with_time", then=F("new_time")),
            output_field=TimeField(),
        ),
        revised=Case(When(date_format__in=["revised", "revised_with_time"], then=Value(1)), default=Value(0)),
    )
    ends = rows.filter(date_type="application_end", effective_date__isnull=False).order_by(
        "-revised", "-effective_date", "-id"
    )
    starts = rows.filter(date_type="application_start").annotate(
        start_value=Case(When(date_format="range", then=F("start_date")),
                         default=F("effective_date"), output_field=DateField())
    ).filter(start_value__isnull=False).order_by("-revised", "-start_value", "-id")
    qs = qs.annotate(
        deadline=Subquery(ends.values("effective_date")[:1]),
        deadline_time=Subquery(ends.values("effective_time")[:1]),
        application_start=Subquery(starts.values("start_value")[:1]),
    )
    return qs.annotate(application_status=Case(
        When(Q(deadline__lt=today) | Q(deadline=today, deadline_time__lt=clock), then=Value("closed")),
        When(application_start__gt=today, then=Value("upcoming")),
        When(job_details__applications_open=False, then=Value("closed")),
        When(job_details__applications_open=True, deadline__isnull=False, then=Value("open")),
        default=Value("unknown"), output_field=CharField(),
    ))
