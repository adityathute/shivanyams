"""Optional, post-commit Google notifications for confirmed single-job pages."""
import logging
import re
from datetime import datetime, time, timedelta
from datetime import timezone as dt_timezone
from urllib.parse import urlsplit

from decouple import config
from django.db import transaction
from django.utils import timezone

from .indexnow import public_post_path
from .models import Post

logger = logging.getLogger(__name__)
IST = dt_timezone(timedelta(hours=5, minutes=30))
ENDPOINT = "https://indexing.googleapis.com/v3/urlNotifications:publish"
SCOPE = "https://www.googleapis.com/auth/indexing"


def enabled():
    return config("GOOGLE_INDEXING_ENABLED", default="false").strip().lower() == "true"


def eligible_path(post, now=None):
    path = public_post_path(post)
    if not path or not path.startswith("/jobs/"):
        return None
    details = getattr(post, "job_details", None)
    if not details or not details.applications_open:
        return None
    positions = list(details.posts.all()[:2])
    if len(positions) != 1:
        return None
    position = positions[0]
    if not (position.post_name_en or details.designation).strip():
        return None
    if not (position.department_en or details.department).strip():
        return None
    if not post.state.strip() and post.location.strip().lower() in ("", "india", "all india", "pan india", "anywhere"):
        return None
    if not post.body_en.strip():
        return None
    entry = post.important_dates.filter(date_type="application_end").first()
    day = post.end_date
    cutoff = time(23, 59, 59)
    if entry:
        if entry.date_format == "single":
            day = entry.date
            cutoff = entry.time or cutoff
        elif entry.date_format == "range":
            day = entry.end_date
        elif entry.date_format in ("revised", "revised_with_time"):
            day = entry.new_date
            if entry.date_format == "revised_with_time":
                if not entry.new_time:
                    return None
                cutoff = entry.new_time
        else:
            return None
    if not day or (now or timezone.now()) >= datetime.combine(day, cutoff, tzinfo=IST):
        return None
    return path


def snapshot(post):
    if not enabled():
        return None
    try:
        return eligible_path(post)
    except Exception as exc:  # noqa: BLE001 - optional service must not block publication
        logger.warning("Google indexing eligibility failed: %s", type(exc).__name__)
        return None


def submit(path, kind):
    if not enabled():
        return
    try:
        site = config("GOOGLE_INDEXING_SITE_URL", default="").strip().rstrip("/")
        credential_file = config("GOOGLE_APPLICATION_CREDENTIALS", default="").strip()
        origin = urlsplit(site)
        if (not credential_file or origin.scheme != "https" or not origin.hostname
                or origin.username or origin.password or origin.path or origin.query
                or origin.fragment or origin.port not in (None, 443)
                or not re.fullmatch(r"/jobs/[^/?#]+", path)
                or kind not in ("URL_UPDATED", "URL_DELETED")):
            return
        from google.auth.transport.requests import AuthorizedSession
        from google.oauth2.service_account import Credentials

        # Only notify removal when the public URL actually returns 404 or 410.
        if kind == "URL_DELETED":
            import requests

            with requests.get(site + path, timeout=3, allow_redirects=False, stream=True) as response:
                if response.status_code not in (404, 410):
                    return
        credentials = Credentials.from_service_account_file(credential_file, scopes=[SCOPE])
        with AuthorizedSession(credentials, refresh_timeout=3, max_refresh_attempts=0) as session:
            response = session.post(ENDPOINT, json={"url": site + path, "type": kind}, timeout=3, max_allowed_time=8)
            if response.status_code != 200:
                logger.warning("Google indexing returned status %s", response.status_code)
    except Exception as exc:  # noqa: BLE001 - optional external service boundary
        logger.warning("Google indexing submission failed: %s", type(exc).__name__)


def queue_google_indexing(post, previous_eligible=None, removed=False):
    if not enabled():
        return
    try:
        pk = post.pk

        def notify():
            current = None if removed else Post.objects.select_related("category").filter(pk=pk).first()
            current_path = public_post_path(current) if current else None
            current_eligible = eligible_path(current) if current else None
            if previous_eligible and previous_eligible != current_path:
                submit(previous_eligible, "URL_DELETED")
            if current_eligible:
                submit(current_eligible, "URL_UPDATED")
            elif previous_eligible and previous_eligible == current_path:
                # Retained article: request recrawl, never removal.
                submit(previous_eligible, "URL_UPDATED")

        transaction.on_commit(notify, robust=True)
    except Exception as exc:  # noqa: BLE001 - optional service boundary
        logger.warning("Google indexing queue failed: %s", type(exc).__name__)
