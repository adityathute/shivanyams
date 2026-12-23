"""Shared, conservative analytics traffic classification (no network I/O)."""

from dataclasses import dataclass
from enum import StrEnum

from .bot_verification import verify_bot_ip
from .client_ip import get_client_ip
from .permissions import IsPortalAdmin


class TrafficKind(StrEnum):
    ANONYMOUS = "anonymous"
    REGISTERED = "registered"
    ADMIN = "admin"
    STAFF = "staff"
    SEARCH_BOT = "search_bot"
    AI_BOT = "ai_bot"
    OTHER_BOT = "other_bot"
    UNKNOWN = "unknown"


@dataclass(frozen=True)
class Traffic:
    kind: TrafficKind
    agent: str = ""
    verification: str = "unverified"

    @property
    def public(self):
        return self.kind in (TrafficKind.ANONYMOUS, TrafficKind.REGISTERED)


# User-Agent claims are evaluated against separately refreshed official ranges.
AGENTS = (
    (TrafficKind.AI_BOT, ("gptbot", "oai-searchbot", "chatgpt-user", "claudebot",
                          "claude-searchbot", "claude-user", "perplexitybot",
                          "perplexity-user", "meta-externalagent", "amazonbot",
                          "google-extended", "applebot-extended", "bytespider")),
    (TrafficKind.SEARCH_BOT, ("googlebot", "bingbot", "duckduckbot", "slurp",
                              "yandexbot", "baiduspider", "applebot")),
    (TrafficKind.OTHER_BOT, ("facebookexternalhit", "facebot", "twitterbot",
                              "linkedinbot", "telegrambot", "whatsapp", "ahrefsbot",
                              "semrushbot", "uptimerobot", "petalbot", "discordbot")),
)


def classify_traffic(request):
    user = request.user
    authenticated = bool(getattr(user, "is_authenticated", False))
    if authenticated and (
        getattr(user, "is_superuser", False)
        or getattr(user, "is_staff", False)
        or IsPortalAdmin().has_permission(request, None)
    ):
        return Traffic(TrafficKind.ADMIN)

    if authenticated:
        from .staff_dashboard import current_staff

        if current_staff(request) is not None:
            return Traffic(TrafficKind.STAFF)

    ua = request.META.get("HTTP_USER_AGENT", "").lower()
    for kind, names in AGENTS:
        for name in names:
            if name in ua:
                return Traffic(kind, name, verify_bot_ip(name, get_client_ip(request)))
    # Explicit HTTP client identities are automation, not browser visits.
    # Do not infer automation from ordinary Chrome/Safari user agents.
    if ua.strip() in ("node", "undici", "okhttp", "python-httpx", "aiohttp") or ua.strip().startswith(("undici/", "node-fetch/", "axios/", "python-httpx/", "aiohttp/", "go-http-client/", "postmanruntime/", "okhttp/")):
        return Traffic(TrafficKind.OTHER_BOT, "generic")
    if any(marker in ua for marker in ("bot", "crawler", "spider", "headlesschrome",
                                       "python-requests", "curl/", "wget/", "scrapy")):
        return Traffic(TrafficKind.OTHER_BOT, "generic")
    if not ua.strip():
        return Traffic(TrafficKind.UNKNOWN)
    return Traffic(TrafficKind.REGISTERED if authenticated else TrafficKind.ANONYMOUS)
