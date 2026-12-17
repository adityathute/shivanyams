"""Read-only calculations over retained portal data, not a new tracker."""
from collections import defaultdict
from datetime import timedelta
from zoneinfo import ZoneInfo

from django.db.models import Count, Min
from django.db.models.functions import TruncDate

from .achievement_definitions import CATEGORIES
from .models import OutboundLinkClick, PortalActivity, Post, PostQuestion, PostView, StaffSubmissionEvent, WebsiteView
from .statistics_scope import StatisticsScope

TZ = ZoneInfo("Asia/Kolkata")


def measurement(value, evidence, start=None, crossings=None):
    return {"value": value, "evidence": evidence, "start": start.isoformat() if start else None,
            "crossings": crossings or []}


def daily_rows(query, field):
    return list(query.order_by().annotate(day=TruncDate(field, tzinfo=TZ)).values("day").annotate(total=Count("pk")).order_by("day"))


def cumulative(rows):
    total = 0
    result = []
    for row in rows:
        total += row["total"]
        result.append([row["day"].isoformat(), total])
    return result


def best_streak(days):
    best = current = 0
    previous = None
    for day in sorted(set(days)):
        current = current + 1 if previous and day == previous + timedelta(days=1) else 1
        best = max(best, current)
        previous = day
    return best


def completed_best(rows, today, period):
    groups = defaultdict(int)
    for row in rows:
        day = row["day"]
        if period == "day":
            start, end = day, day + timedelta(days=1)
        elif period == "week":
            start = day - timedelta(days=day.weekday())
            end = start + timedelta(days=7)
        else:
            start = day.replace(day=1)
            end = (start + timedelta(days=32)).replace(day=1)
        if end <= today:
            groups[(start, end)] += row["total"]
    return max(groups.values(), default=0)


def website_measurements(now):
    scope = StatisticsScope(None, now)
    web = scope.views()
    postviews = scope.views(post=True)
    days = daily_rows(web, "viewed_at")
    start = days[0]["day"] if days else None
    today = now.astimezone(TZ).date()
    keys = scope.identities.event_identity_keys(web)
    public = Post.objects.filter(status=Post.Status.PUBLISHED, is_active=True,
                                 published_at__lt=now, category__is_active=True)
    publications = daily_rows(public, "published_at")
    result = {
        "website_views": measurement(sum(row["total"] for row in days), "Retained public WebsiteView events; historical dates reflect retained evidence only.", start, cumulative(days)),
        "post_views": measurement(postviews.count(), "Retained public PostView events including quick use."),
        "unique_visitors": measurement(len(keys), "Resolved public website visitor identities; current observation only."),
        "registered_visitors": measurement(sum(key.startswith("user:") for key in keys), "Resolved authenticated website visitors; not all Auth accounts."),
        "anonymous_visitors": measurement(sum(not key.startswith("user:") for key in keys), "Resolved anonymous public website visitors."),
        "published_posts": measurement(public.count(), "Current active published inventory; deleted/archived history not reconstructed."),
        "subscribers": measurement(scope.count("subscribers"), "Current active newsletter subscribers."),
        "answered_questions": measurement(PostQuestion.objects.filter(status="active", answer_visibility="public", answered_at__lt=now).exclude(answer="").count(), "Current active publicly answered questions."),
        "outbound_clicks": measurement(OutboundLinkClick.objects.filter(clicked_at__lt=now).count(), "Retained recorded outbound clicks; not unique visitors."),
        "tool_runs": measurement(PortalActivity.objects.filter(kind="tool", started_at__lt=now).count(), "Retained consent-based tool activity."),
        "guide_complete": measurement(PortalActivity.objects.filter(kind="guide_complete", started_at__lt=now).count(), "Retained explicit guide completion confirmations."),
        "guide_views": measurement(postviews.filter(post__category__slug="guides").count(), "Retained guide PostView events."),
        "video_views": measurement(postviews.filter(post__category__slug="videos").count(), "Retained video PostView events; not confirmed plays."),
        "traffic_streak": measurement(best_streak(row["day"] for row in days), "Longest streak in retained public website events."),
        "publishing_streak": measurement(best_streak(row["day"] for row in publications), "Longest streak among currently active published posts."),
        "tracking_days": measurement((today - start).days if start else 0, "Elapsed calendar days since earliest retained website view; not launch date.", start),
    }
    for period in ("day", "week", "month"):
        key = {"day": "daily_views", "week": "weekly_views", "month": "monthly_views"}[period]
        result[key] = measurement(completed_best(days, today, period), "Highest completed IST calendar period among retained website views.")
    for key in CATEGORIES:
        result["published_" + key] = measurement(public.filter(category__slug=key).count(), "Current active published category inventory.")
    for key in ("likes", "comments", "replies", "shares", "saved", "questions"):
        result[key] = measurement(scope.count(key), "Existing statistics definition; retained current records.")
    return result


def contribution_measurements(now, owner=None):
    events = StaffSubmissionEvent.objects.filter(created_at__lt=now)
    if owner is not None:
        events = events.filter(submission__author_auth_id=owner)
    def distinct(query):
        return query.order_by().values("submission_id").distinct().count()
    new = events.filter(action="publish", submission__target_post_id__isnull=True)
    published = events.filter(action="publish")
    dates = published.order_by().values("submission_id").annotate(first=Min("created_at")).values_list("first", flat=True)
    result = {
        "new_published": measurement(distinct(new), "Distinct staff submissions with a publish workflow event; new posts only."),
        "revisions_published": measurement(distinct(published.filter(submission__target_post_id__isnull=False)), "Distinct published revision submissions."),
        "approved": measurement(distinct(events.filter(action="approve")), "Distinct submissions with an approval workflow event; repeat review cycles not counted."),
        "submitted": measurement(distinct(events.filter(action="submit")), "Distinct submissions sent for review; not a quality claim."),
        "publishing_streak": measurement(best_streak(date.astimezone(TZ).date() for date in dates), "Consecutive days of first retained publication events per submission."),
    }
    for key in CATEGORIES:
        result["published_" + key] = measurement(distinct(new.filter(submission__category_slug=key)), "Distinct new published staff submissions in this category.")
    return result
