"""Preserve the provider's actual timestamp and timezone; never invent a time."""
import re
from datetime import datetime

from django.utils import timezone

TIMESTAMP = re.compile(r"^[1-9]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-](?:0\d|1[0-4]):[0-5]\d)$")


def verified_video_timestamp(value):
    if not isinstance(value, str) or not TIMESTAMP.fullmatch(value):
        return None
    if value.endswith("-00:00"):
        return None  # unknown offset
    if value[-6:-3] in ("+14", "-14") and not value.endswith(":00"):
        return None
    try:
        stamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return stamp if stamp <= timezone.now() else None
    except ValueError:
        return None
