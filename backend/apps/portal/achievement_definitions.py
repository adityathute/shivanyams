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
