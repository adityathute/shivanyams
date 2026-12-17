"""Read-only calculations over retained portal data, not a new tracker."""
from collections import defaultdict
from datetime import timedelta
from zoneinfo import ZoneInfo

from django.db.models import Count, Min
from django.db.models.functions import TruncDate

from .achievement_definitions import CATEGORIES
from .models import (
    OutboundLinkClick,
    PortalActivity,
    Post,
    PostQuestion,
    StaffSubmissionEvent,
)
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
        elif period == "year":
            start = day.replace(month=1, day=1)
            end = start.replace(year=start.year + 1)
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
    result["yearly_views"] = measurement(completed_best(days, today, "year"), "Highest completed IST calendar year in retained website views.")
    result["active_days"] = measurement(len(days), "Distinct IST dates with retained public website views.")
    post_keys = scope.identities.event_identity_keys(postviews, post=True)
    result["post_visitor_count"] = measurement(len(post_keys), "Resolved retained post visitor identities.")
    result["combined_visitors"] = measurement(len(keys | post_keys), "Union of resolved website and post visitor identities.")
    result["post_registered_visitors"] = measurement(sum(key.startswith("user:") for key in post_keys), "Resolved registered post visitor identities.")
    result["post_anonymous_visitors"] = measurement(sum(not key.startswith("user:") for key in post_keys), "Resolved anonymous post visitor identities.")
    post_days = daily_rows(postviews, "viewed_at")
    result["post_active_days"] = measurement(len(post_days), "Distinct IST days with retained post views.")
    result["post_view_streak"] = measurement(best_streak(row["day"] for row in post_days), "Longest streak in retained post events.")
    for period, key in (("day", "post_daily_best"), ("week", "post_weekly_best"), ("month", "post_monthly_best")):
        result[key] = measurement(completed_best(post_days, today, period), "Best completed calendar period in retained post events.")
    multilingual = public
    for lang in ("en", "mr", "hi"):
        multilingual = multilingual.exclude(**{"title_" + lang: ""}).exclude(**{"summary_" + lang: ""})
    result["published_multilingual"] = measurement(multilingual.count(), "Active posts with nonempty title and summary in all three languages; not quality verification.")
    result["published_viewed"] = measurement(postviews.order_by().values("post_id").distinct().count(), "Distinct posts referenced by retained public post events.")
    result["distinct_tool_types"] = measurement(PortalActivity.objects.filter(kind="tool", started_at__lt=now).exclude(tool_key="").order_by().values("tool_key").distinct().count(), "Distinct nonempty recorded tool keys in retained consent-based activity.")
    for device in ("mobile", "desktop", "tablet"):
        result[device + "_views"] = measurement(web.filter(device=device).count(), "Retained website views with recorded device classification.")
    for lang, name in (("en", "english"), ("mr", "marathi"), ("hi", "hindi")):
        result[name + "_views"] = measurement(web.filter(language=lang).count(), "Retained website views with recorded language.")
    result["published_days"] = measurement(len(publications), "Distinct publication dates among active retained posts.")
    activity = PortalActivity.objects.filter(started_at__lt=now)
    result["guide_scroll"] = measurement(activity.filter(kind="page", path__startswith="/guides/", scroll_percent__gte=90).count(), "Recorded guide page samples with at least 90 percent scroll.")
    result["video_samples"] = measurement(activity.filter(kind__in=("page", "youtube_sample"), video_percent__isnull=False).count(), "Recorded video engagement samples, not unique viewers.")
    result["scheme_clicks"] = measurement(activity.filter(kind="scheme_click").count(), "Recorded consent-based scheme external actions.")
    result["dislikes"] = measurement(scope.count("dislikes"), "Existing retained dislike records.")
    months = (today.year - start.year) * 12 + today.month - start.month - int(today.day < start.day) if start else 0
    result["tracking_months"] = measurement(max(0, months), "Completed calendar months since earliest retained website view; not launch date.", start)
    result["tracking_years"] = measurement(max(0, months // 12), "Completed calendar years since earliest retained website view; not launch date.", start)
    result["post_page_views"] = measurement(postviews.filter(view_type="page").count(), "Retained post page events.")
    result["post_quick_use"] = measurement(postviews.filter(view_type="quick_use").count(), "Retained quick-use events.")
    result["registered_web_views"] = measurement(web.exclude(auth_user_id="").count(), "Website events with authenticated identity at view time.")
    result["anonymous_web_views"] = measurement(web.filter(auth_user_id="").count(), "Website events without authenticated identity at view time.")
    for lang, name in (("en", "english"), ("mr", "marathi"), ("hi", "hindi")):
        result["published_" + name] = measurement(public.exclude(**{"title_" + lang: ""}).exclude(**{"summary_" + lang: ""}).count(), "Current active posts with nonempty localized title and summary; not translation quality.")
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
    approved = events.filter(action="approve")
    result["approved_new"] = measurement(distinct(approved.filter(submission__target_post_id__isnull=True)), "Distinct new submissions with approval event.")
    result["approved_revisions"] = measurement(distinct(approved.filter(submission__target_post_id__isnull=False)), "Distinct revision submissions with approval event.")
    result["published_days"] = measurement(len(set(stamp.astimezone(TZ).date() for stamp in dates)), "Distinct dates of first retained publish events per submission.")
    result["approved_days"] = measurement(approved.order_by().annotate(day=TruncDate("created_at", tzinfo=TZ)).values("day").distinct().count(), "Distinct IST dates with approval events.")
    result["approved_streak"] = measurement(best_streak(approved.order_by().annotate(day=TruncDate("created_at", tzinfo=TZ)).values_list("day", flat=True).distinct()), "Longest retained streak of approval dates.")
    result["published_revision_manual"] = measurement(distinct(published.filter(submission__target_post_id__isnull=False, submission__source="manual")), "Distinct published manual revision submissions.")
    for source in ("manual", "json", "zip"):
        result["published_new_" + source] = measurement(distinct(new.filter(submission__source=source)), "Distinct published new submissions by source.")
        result["approved_" + source] = measurement(distinct(approved.filter(submission__source=source)), "Distinct approved submissions by source.")
        result["published_" + source] = measurement(distinct(published.filter(submission__source=source)), "Distinct published submissions by recorded source.")
    for key in CATEGORIES:
        result["published_" + key] = measurement(distinct(new.filter(submission__category_slug=key)), "Distinct new published staff submissions in this category.")
    return result
