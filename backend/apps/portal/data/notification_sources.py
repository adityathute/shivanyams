# File Location: shivanyams/backend/apps/portal/data/notification_sources.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 99ec2a59b0eb0859a2b3deb674e107ce0d3a8407
# Cleanup Status: Cleanup Pending
# Cleanup Info: Source registry only; live discovery and integration pending. UI/SDK/CSS: 0.
"""Explicit, read-only pilot registry. No network requests or scheduling."""

from dataclasses import dataclass
from urllib.parse import urlsplit

MONITORED_CATEGORIES = frozenset({"jobs", "exams", "admit-cards", "results", "schemes", "guides"})
MANUAL_CATEGORIES = frozenset({"videos", "tools"})


@dataclass(frozen=True)
class NotificationSource:
    key: str
    name: str
    url: str
    categories: tuple[str, ...]
    interval_minutes: int = 60


SOURCES = (
    NotificationSource("ssc", "Staff Selection Commission", "https://ssc.gov.in/home/notice-board", ("jobs", "exams", "admit-cards", "results")),
    NotificationSource("upsc-jobs", "UPSC Recruitment", "https://www.upsc.gov.in/advertisements/", ("jobs",)),
    NotificationSource("upsc-exams", "UPSC Examinations", "https://www.upsc.gov.in/exam-notification/", ("exams",)),
    NotificationSource("ibps", "Institute of Banking Personnel Selection", "https://www.ibps.in/index.php/crp-updates/", ("jobs", "exams", "admit-cards", "results")),
    NotificationSource("mahadbt", "MahaDBT", "https://mahadbt.maharashtra.gov.in/Home/LandingPage", ("schemes",), 360),
)


def validate_sources(sources=SOURCES):
    """Check static configuration; never interpret validation as live verification."""
    keys = set()
    urls = set()
    for source in sources:
        url = urlsplit(source.url)
        if (not source.key or source.key in keys or source.url in urls
                or url.scheme != "https" or not url.hostname
                or url.username or url.password or url.fragment
                or url.port not in (None, 443)):
            raise ValueError(f"Invalid or duplicate source: {source.key}")
        if (not source.categories or not set(source.categories) <= MONITORED_CATEGORIES
                or len(set(source.categories)) != len(source.categories)
                or not 60 <= source.interval_minutes <= 1440):
            raise ValueError(f"Invalid monitoring policy: {source.key}")
        keys.add(source.key)
        urls.add(source.url)
