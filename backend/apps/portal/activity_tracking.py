"""Consent-gated public usage samples, separate from existing view counters."""

import re
from uuid import UUID

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle
from rest_framework.views import APIView

from .models import PortalActivity
from .traffic_classification import classify_traffic
from .visitor_analytics import account_key, browser_key

TOOL_KEYS = frozenset((
    "age", "passport-photo", "signature", "image-compressor", "image-converter",
    "image-resizer", "passport-sheet", "background-remover", "document-scanner",
    "image-to-pdf", "qr-code", "pdf-compressor", "pdf-resizer", "pdf-unlock",
    "pdf-protect", "pdf-merge", "pdf-split", "pdf-rotate", "pdf-remove-pages",
    "pdf-organizer", "document-generator",
))
PATH_PATTERN = re.compile(r"^/(?:[a-zA-Z0-9_-]+(?:/[a-zA-Z0-9_-]+)?)?$")
MAX_SECONDS = 14400
ROOTS = frozenset(("", "jobs", "schemes", "exams", "examination", "admit-cards", "results",
                   "guides", "videos", "tools", "search", "tags", "saved", "about", "contact",
                   "privacy", "terms", "disclaimer"))



def browser_name(user_agent):
    """Best-effort classification from explicit UA markers, not fingerprinting."""
    ua = (user_agent or "").lower()
    # Embedded apps and Chromium variants often also advertise Chrome/Safari.
    for label, markers in (
        ("Facebook in-app", ("fban/", "fbav/", "fb_iab", "fb4a")),
        ("Instagram in-app", ("instagram",)),
        ("Google app", ("gsa/",)),
        ("Microsoft Edge", ("edg/", "edga/", "edgios/", "edge/")),
        ("Opera", ("opr/", "opera", "opios/", "opt/")),
        ("Samsung Internet", ("samsungbrowser/",)),
        ("Amazon Silk", ("silk/",)),
        ("Huawei Browser", ("huaweibrowser/",)),
        ("Mi Browser", ("miuibrowser/", "mibrowser/")),
        ("Puffin", ("puffin/",)),
        ("QQ Browser", ("mqqbrowser/", "qqbrowser/")),
        ("UC Browser", ("ucbrowser/", "ucweb/")),
        ("Vivaldi", ("vivaldi/",)),
        ("DuckDuckGo", ("duckduckgo/",)),
        ("Yandex Browser", ("yabrowser/",)),
        ("Brave", ("brave/",)),
        ("Firefox", ("firefox/", "fxios/", "fennec/")),
    ):
        if any(marker in ua for marker in markers):
            # Preserve the established Edge label in historical distributions.
            return "Edge" if label == "Microsoft Edge" else label
    if "android" in ua and ("; wv)" in ua or ("version/4.0" in ua and "chrome/" in ua)):
        return "Android WebView"
    if "chrome/" in ua or "crios/" in ua or "chromium/" in ua:
        return "Chrome"
    if "safari/" in ua and "version/" in ua:
        return "Safari"
    if any(marker in ua for marker in ("iphone", "ipad", "ipod")) and "applewebkit/" in ua:
        return "iOS WebView" if "safari/" not in ua else "Safari"
    if "trident/" in ua or "msie " in ua:
        return "Internet Explorer"
    return "Other" if ua.strip() else "Unknown"


def operating_system(user_agent):
    """Coarse explicit UA markers; unknown or spoofed agents cannot be resolved."""
    ua = (user_agent or "").lower()
    for label, markers in (
        ("Windows Phone", ("windows phone",)),
        ("iOS", ("iphone", "ipad", "ipod")),
        ("HarmonyOS", ("harmonyos", "openharmony")),
        ("Fire OS", ("kindle fire", "silk/")),
        ("Android", ("android",)),
        ("ChromeOS", ("cros",)),
        ("Tizen", ("tizen",)),
        ("webOS", ("webos", "web0s")),
        ("BlackBerry", ("blackberry", "bb10")),
        ("KaiOS", ("kaios",)),
        ("Symbian", ("symbian", "series60")),
        ("PlayStation", ("playstation",)),
        ("Xbox", ("xbox",)),
        ("Nintendo", ("nintendo",)),
        ("Windows", ("windows",)),
        ("macOS", ("macintosh", "mac os")),
        ("FreeBSD", ("freebsd",)),
        ("OpenBSD", ("openbsd",)),
        ("NetBSD", ("netbsd",)),
        ("Solaris", ("sunos", "solaris")),
        ("Linux", ("linux",)),
    ):
        if any(marker in ua for marker in markers):
            return label
    return "Unknown"


def device_type(user_agent, reported="unknown"):
    """Use explicit device evidence, retaining the existing four-value schema."""
    ua = (user_agent or "").lower()
    # TV/console/wearable categories are not supported by the current model.
    # Do not present them as ordinary desktop or mobile devices.
    if any(marker in ua for marker in ("smart-tv", "smarttv", "hbbtv", "googletv",
                                        "android tv", "appletv", "aft", "playstation",
                                        "xbox", "nintendo", "watchos", "wear os")):
        return "unknown"
    if any(marker in ua for marker in ("ipad", "tablet", "kindle", "silk/")):
        return "tablet"
    if any(marker in ua for marker in ("iphone", "ipod", "windows phone", "blackberry",
                                        "bb10", "kaios", "symbian")):
        return "mobile"
    if "android" in ua:
        if "mobile" in ua:
            return "mobile"
        # Desktop-mode Android and tablets can share the same UA.
        return reported if reported in ("mobile", "tablet") else "tablet"
    if reported in ("desktop", "mobile", "tablet"):
        return reported
    if "mobile" in ua:
        return "mobile"
    if operating_system(ua) in ("Windows", "macOS", "ChromeOS", "Linux", "FreeBSD",
                                "OpenBSD", "NetBSD", "Solaris"):
        return "desktop"
    return "unknown"


def number(data, name, maximum, optional=False):
    value = data.get(name, None if optional else 0)
    if value is None and optional:
        return None
    if type(value) is not int or not 0 <= value <= maximum:
        raise ValidationError({name: "Invalid bounded measurement."})
    return value


class ActivityThrottle(UserRateThrottle):
    scope = "portal_activity"
    rate = "120/min"


class TrackPortalActivity(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (ActivityThrottle,)

    def post(self, request):
        data = request.data
        # A separate explicit consent version is required for these new measures.
        if data.get("consent") != "activity-v1" or not classify_traffic(request).public:
            return Response({"tracked": False})
        allowed = {"consent", "id", "kind", "visitor_id", "path", "tool_key", "elapsed_seconds",
                   "active_seconds", "scroll_percent", "video_percent", "ended"}
        if set(data) - allowed:
            raise ValidationError({"activity": "Unexpected measurement field."})
        raw = data.get("visitor_id")
        if not isinstance(raw, str) or not raw.strip() or len(raw) > 128:
            raise ValidationError({"visitor_id": "Invalid visitor identifier."})
        try:
            sample_id = UUID(str(data.get("id")))
        except (ValueError, TypeError, AttributeError) as exc:
            raise ValidationError({"id": "Invalid measurement identifier."}) from exc
        if sample_id.version != 4:
            raise ValidationError({"id": "A version 4 UUID is required."})
        kind, path, tool = data.get("kind"), data.get("path", ""), data.get("tool_key", "")
        if kind not in ("page", "tool", "scheme_click", "guide_complete", "youtube_sample"):
            raise ValidationError({"kind": "Invalid activity type."})
        if not isinstance(path, str) or len(path) > 300 or not isinstance(tool, str):
            raise ValidationError({"path": "Invalid activity scope."})
        if kind == "tool":
            if tool not in TOOL_KEYS or path:
                raise ValidationError({"tool_key": "Invalid tool measurement."})
        elif (tool or not PATH_PATTERN.fullmatch(path) or path.split("/")[1] not in ROOTS
              or (kind == "scheme_click" and not re.fullmatch(r"/schemes/[a-zA-Z0-9_-]+", path))
              or (kind == "guide_complete" and not re.fullmatch(r"/guides/[a-zA-Z0-9_-]+", path))
              or (kind == "youtube_sample" and not re.fullmatch(r"/videos/[a-zA-Z0-9_-]+", path))):
            raise ValidationError({"path": "Invalid public activity path."})
        elapsed = number(data, "elapsed_seconds", MAX_SECONDS)
        active = number(data, "active_seconds", MAX_SECONDS)
        scroll = number(data, "scroll_percent", 100, optional=True)
        video = number(data, "video_percent", 100, optional=True)
        ended = data.get("ended", False)
        if type(ended) is not bool or active > elapsed:
            raise ValidationError({"activity": "Invalid duration or completion."})
        if video is not None and not path.startswith("/videos/"):
            raise ValidationError({"video_percent": "Video measurement requires a video page."})
        if kind == "youtube_sample":
            if elapsed or active or scroll is not None or ended or video is None:
                raise ValidationError({"activity": "YouTube samples require playback coverage only."})
        elif kind != "page" and (elapsed or active or scroll is not None or video is not None or ended):
            raise ValidationError({"activity": "Only page samples have duration or progress."})
        browser = browser_key(raw.strip())
        identity = account_key(str(request.user.id)) if request.user.is_authenticated else browser
        immutable = {"kind": kind, "browser_key": browser, "identity_key": identity, "path": path, "tool_key": tool}
        with transaction.atomic():
            row, _ = PortalActivity.objects.select_for_update().get_or_create(pk=sample_id, defaults=immutable)
            if any(getattr(row, key) != value for key, value in immutable.items()):
                raise ValidationError({"id": "Measurement scope cannot change."})
            if kind == "page":
                # Bound cumulative values by server-observed elapsed time plus a
                # small transport allowance. Replays/out-of-order reports never add time.
                ceiling = min(MAX_SECONDS, max(0, int((timezone.now() - row.started_at).total_seconds())) + 20)
                row.elapsed_seconds = max(row.elapsed_seconds, min(elapsed, ceiling))
                row.active_seconds = max(row.active_seconds, min(active, row.elapsed_seconds))
                if scroll is not None:
                    row.scroll_percent = max(row.scroll_percent or 0, scroll)
                if video is not None:
                    row.video_percent = max(row.video_percent or 0, video)
                row.ended = row.ended or ended
                row.save(update_fields=("elapsed_seconds", "active_seconds", "scroll_percent", "video_percent", "ended"))
            elif kind == "youtube_sample":
                row.video_percent = max(row.video_percent or 0, video)
                row.save(update_fields=("video_percent",))
        return Response({"tracked": True})
