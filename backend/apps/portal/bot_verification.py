"""Offline request-path verification using bounded, expiring official snapshots."""

from datetime import timedelta
from ipaddress import ip_address, ip_network

from django.core.cache import cache
from django.utils import timezone

from .models import BotRangeSnapshot

FEEDS = {
    "googlebot": "https://developers.google.com/static/crawling/ipranges/common-crawlers.json",
    "bingbot": "https://www.bing.com/toolbox/bingbot.json",
    "gptbot": "https://openai.com/gptbot.json",
    "oai-searchbot": "https://openai.com/searchbot.json",
    "chatgpt-user": "https://openai.com/chatgpt-user.json",
    "claudebot": "https://claude.com/crawling/bots.json",
    "perplexitybot": "https://www.perplexity.ai/perplexitybot.json",
    "perplexity-user": "https://www.perplexity.ai/perplexity-user.json",
}
FEED_ALIASES = {"claude-searchbot": "claudebot", "claude-user": "claudebot"}
MAX_AGE = timedelta(hours=48)
CACHE_SECONDS = 300


def parse_prefixes(payload):
    rows = payload.get("prefixes") if isinstance(payload, dict) else None
    if not isinstance(rows, list) or not 0 < len(rows) <= 10000:
        raise ValueError("Invalid prefix list")
    networks = set()
    for row in rows:
        if not isinstance(row, dict):
            raise ValueError("Invalid prefix entry")
        values = [(key, row[key]) for key in ("ipv4Prefix", "ipv6Prefix") if key in row]
        if len(values) != 1:
            raise ValueError("Expected one IP prefix")
        key, value = values[0]
        if not isinstance(value, str) or "/" not in value:
            raise ValueError("Invalid network")
        network = ip_network(value, strict=True)
        if (
            network.version != (4 if key == "ipv4Prefix" else 6)
            or network.prefixlen == 0
            or not network.network_address.is_global
            or not network.broadcast_address.is_global
            or network.overlaps(ip_network("224.0.0.0/4" if network.version == 4 else "ff00::/8"))
            or not network.is_global
        ):
            raise ValueError("Invalid public crawler network")
        networks.add(str(network))
    return sorted(networks)


def cache_key(agent):
    return f"portal:bot-ranges:v1:{agent}"


def verify_bot_ip(agent, address):
    agent = FEED_ALIASES.get(agent, agent)
    if agent not in FEEDS or not address:
        return "unverified"
    try:
        ip = ip_address(address)
    except ValueError:
        return "unverified"
    key = cache_key(agent)
    snapshot = cache.get(key)
    if snapshot is None:
        row = BotRangeSnapshot.objects.filter(pk=agent).first()
        snapshot = (row.fetched_at, tuple(ip_network(item) for item in row.prefixes)) if row else ()
        cache.set(key, snapshot, CACHE_SECONDS)
    if not snapshot or timezone.now() - snapshot[0] > MAX_AGE:
        return "unverified"
    if any(ip.version == network.version and ip in network for network in snapshot[1]):
        return "range_match"
    return "range_mismatch"
