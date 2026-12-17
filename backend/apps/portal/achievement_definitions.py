"""Versioned, integer-only milestone rules. No final threshold."""
MAX_VALUE = 9_223_372_036_854_775_807
CATEGORIES = ("jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools")
RULE_VERSION = 1


def levels(value, first=1):
    """1, 2.5, 5 per decade (integer thresholds only), bounded by database range."""
    scale = 1
    while scale <= MAX_VALUE:
        for target in (scale, scale * 5 // 2, scale * 5):
            if first <= target <= MAX_VALUE:
                yield target
                if target > value:
                    return
        scale *= 10


def definition(key, title, category, first=1):
    return {"key": key, "title": title, "category": category, "first": first}


WEBSITE = (
    definition("website_views", "Website views", "Traffic", 100),
    definition("post_views", "Post views", "Traffic", 100),
    definition("daily_views", "Best completed day: website views", "Traffic", 100),
    definition("weekly_views", "Best completed calendar week: website views", "Traffic", 100),
    definition("monthly_views", "Best completed calendar month: website views", "Traffic", 100),
    definition("unique_visitors", "Unique website visitors", "Audience", 10),
    definition("registered_visitors", "Registered website visitors", "Audience", 10),
    definition("anonymous_visitors", "Anonymous website visitors", "Audience", 10),
    definition("registered_accounts", "Registered accounts", "Users"),
    definition("subscribers", "Active newsletter subscribers", "Users"),
    definition("published_posts", "Active published posts", "Publishing"),
    *(definition("published_" + key, "Published " + key.replace("-", " "), "Publishing") for key in CATEGORIES),
    *(definition(key, title, "Engagement", 10) for key, title in (
        ("likes", "Likes"), ("comments", "Comments"), ("replies", "Replies"),
        ("shares", "Shares"), ("saved", "Saved posts"), ("questions", "Questions"),
        ("answered_questions", "Answered public questions"),
    )),
    definition("outbound_clicks", "Recorded external link clicks", "Engagement", 10),
    definition("tool_runs", "Recorded tool usage", "Usage", 10),
    definition("guide_views", "Guide post views", "Usage", 10),
    definition("guide_complete", "Guide completion confirmations", "Usage", 10),
    definition("video_views", "Video post views", "Usage", 10),
    definition("tracking_days", "Days since first retained website view", "Consistency"),
    definition("traffic_streak", "Longest consecutive days with website views", "Consistency"),
    definition("publishing_streak", "Longest consecutive retained publication days", "Consistency"),
)
CONTRIBUTIONS = (
    definition("new_published", "New posts published after review", "Contributions"),
    definition("revisions_published", "Published revisions", "Contributions"),
    definition("approved", "Distinct approved submissions", "Quality"),
    definition("submitted", "Distinct submissions sent for review", "Contributions"),
    definition("publishing_streak", "Longest consecutive publication days", "Consistency"),
    *(definition("published_" + key, "New " + key.replace("-", " ") + " published after review", "Contributions") for key in CATEGORIES),
)

WEBSITE += (
    definition("yearly_views", "Best completed calendar year: website views", "Traffic", 100),
    definition("active_days", "Recorded days with website views", "Consistency", 1),
    definition("post_visitor_count", "Unique post visitors", "Audience", 10),
    definition("combined_visitors", "Combined unique public visitors", "Audience", 10),
    definition("mobile_views", "Mobile website views", "Traffic", 100),
    definition("desktop_views", "Desktop website views", "Traffic", 100),
    definition("tablet_views", "Tablet website views", "Traffic", 100),
    definition("english_views", "English website views", "Audience", 100),
    definition("marathi_views", "Marathi website views", "Audience", 100),
    definition("hindi_views", "Hindi website views", "Audience", 100),
    definition("published_days", "Distinct retained publication days", "Publishing", 1),
    definition("guide_scroll", "Guide sessions reaching 90% scroll", "Usage", 10),
    definition("video_samples", "Recorded video engagement samples", "Usage", 10),
    definition("scheme_clicks", "Recorded scheme external actions", "Usage", 10),
    definition("dislikes", "Recorded dislikes", "Engagement", 10),
    definition("tracking_months", "Completed months since retained tracking start", "Anniversary", 1),
    definition("tracking_years", "Completed years since retained tracking start", "Anniversary", 1),
)
CONTRIBUTIONS += (
    definition("approved_new", "Distinct approved new submissions", "Quality"),
    definition("approved_revisions", "Distinct approved revision submissions", "Quality"),
    definition("published_days", "Distinct contribution publication days", "Consistency"),
    definition("published_manual", "Published manual submissions", "Contributions"),
    definition("published_json", "Published JSON submissions", "Contributions"),
    definition("published_zip", "Published ZIP submissions", "Contributions"),
    definition("approved_days", "Distinct approval days", "Quality"),
)

WEBSITE += (
    definition("gsc_clicks_30d", "Google Search clicks in finalized 30-day period", "Search", 10),
    definition("gsc_impressions_30d", "Google Search impressions in finalized 30-day period", "Search", 100),
    definition("gsc_clicks_day", "Highest finalized daily Google clicks", "Search", 10),
    definition("gsc_impressions_day", "Highest finalized daily Google impressions", "Search", 100),
    definition("registered_new_30d", "Registered accounts created in last 30 days and still retained", "Users", 1),
    definition("post_page_views", "Post page views excluding quick use", "Traffic", 100),
    definition("post_quick_use", "Post quick-use events", "Usage", 10),
    definition("registered_web_views", "Authenticated website views", "Traffic", 100),
    definition("anonymous_web_views", "Anonymous website views", "Traffic", 100),
    definition("published_english", "Active published posts with English title and summary", "Publishing", 1),
    definition("published_marathi", "Active published posts with Marathi title and summary", "Publishing", 1),
    definition("published_hindi", "Active published posts with Hindi title and summary", "Publishing", 1),
)
CONTRIBUTIONS += (
    definition("published_new_manual", "New manual submissions published", "Contributions"),
    definition("published_new_json", "New JSON submissions published", "Contributions"),
    definition("published_new_zip", "New ZIP submissions published", "Contributions"),
    definition("approved_manual", "Approved manual submissions", "Quality"),
    definition("approved_json", "Approved JSON submissions", "Quality"),
    definition("approved_zip", "Approved ZIP submissions", "Quality"),
    definition("approved_streak", "Longest consecutive approval days", "Consistency"),
    definition("published_revision_manual", "Manual revisions published", "Contributions"),
)

WEBSITE += (
    definition("registered_verified", "Email-verified registered accounts", "Users"),
    definition("registered_active", "Active registered accounts", "Users"),
)

WEBSITE += (
    definition("post_registered_visitors", "Resolved registered post visitors", "Audience", 10),
    definition("post_anonymous_visitors", "Resolved anonymous post visitors", "Audience", 10),
    definition("post_active_days", "Days with recorded post views", "Consistency", 1),
    definition("post_view_streak", "Consecutive days with post views", "Consistency", 1),
    definition("post_daily_best", "Best completed day of post views", "Traffic", 100),
    definition("post_weekly_best", "Best completed week of post views", "Traffic", 100),
    definition("post_monthly_best", "Best completed month of post views", "Traffic", 100),
    definition("published_multilingual", "Active posts with titles and summaries in all three languages", "Publishing", 1),
    definition("published_viewed", "Distinct posts with retained public views", "Usage", 1),
    definition("distinct_tool_types", "Distinct recorded tool types used", "Usage", 1),
)
