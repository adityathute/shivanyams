"""Operational application expiry; never change editorial timestamps."""
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from django.db import transaction
from django.utils import timezone

from .models import JobDetails, Post

IST = ZoneInfo("Asia/Kolkata")


def application_cutoff(post):
    rows = [row for row in post.important_dates.all() if row.date_type == "application_end"]
    deadlines = []
    for row in rows:
        cutoff = None
        if row.date_format == "single":
            day, cutoff = row.date, row.time
        elif row.date_format == "range":
            day = row.end_date
        elif row.date_format in ("revised", "revised_with_time"):
            day = row.new_date
            cutoff = row.new_time if row.date_format == "revised_with_time" else None
            if row.date_format == "revised_with_time" and cutoff is None:
                return None
        else:
            return None
        if not day:
            return None
        deadlines.append(
            datetime.combine(day, cutoff, tzinfo=IST) if cutoff is not None
            else datetime.combine(day, time.min, tzinfo=IST) + timedelta(days=1)
        )
    if deadlines:
        return max(deadlines)
    if post.end_date:
        return datetime.combine(post.end_date, time.min, tzinfo=IST) + timedelta(days=1)
    return None


def application_expired(post, now=None):
    cutoff = application_cutoff(post)
    return cutoff is not None and (now or timezone.now()) >= cutoff


def close_expired_applications(now=None, dry_run=False):
    now = now or timezone.now()
    count = 0
    candidates = JobDetails.objects.filter(
        applications_open=True, post__status=Post.Status.PUBLISHED,
        post__is_active=True, post__category__slug="jobs",
    ).values_list("post_id", flat=True)
    for post_id in candidates.iterator():
        with transaction.atomic():
            post = Post.objects.select_for_update().filter(
                pk=post_id, status=Post.Status.PUBLISHED, is_active=True,
                category__slug="jobs",
            ).first()
            if post is None or not application_expired(post, now):
                continue
            details = JobDetails.objects.filter(post=post, applications_open=True)
            if dry_run:
                count += details.count()
            else:
                count += details.update(applications_open=False)
    return count
