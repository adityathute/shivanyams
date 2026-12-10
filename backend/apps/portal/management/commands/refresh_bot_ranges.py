"""Refresh crawler snapshots explicitly, never from a tracking request."""

import json
from datetime import timedelta
from urllib.error import URLError
from urllib.request import Request, urlopen

from django.core.cache import cache
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from ...bot_verification import FEEDS, cache_key, parse_prefixes
from ...models import BotRangeSnapshot

MAX_BYTES = 2 * 1024 * 1024
REFRESH_INTERVAL = timedelta(hours=24)


class Command(BaseCommand):
    help = "Refresh official crawler IP ranges; retain prior snapshots on failure."

    def add_arguments(self, parser):
        parser.add_argument("--due-only", action="store_true", help="Skip snapshots younger than 24 hours.")

    def handle(self, *args, **options):
        failures = []
        for agent, url in FEEDS.items():
            if options["due_only"] and BotRangeSnapshot.objects.filter(
                pk=agent, fetched_at__gt=timezone.now() - REFRESH_INTERVAL,
            ).exists():
                self.stdout.write(f"{agent}: fresh; skipped")
                continue
            try:
                request = Request(url, headers={"User-Agent": "ShivanyaMS/1.0 bot-range-refresh"})
                with urlopen(request, timeout=10) as response:
                    if not response.geturl().startswith("https://"):
                        raise ValueError("Insecure redirect")
                    raw = response.read(MAX_BYTES + 1)
                if len(raw) > MAX_BYTES:
                    raise ValueError("Feed exceeds size limit")
                prefixes = parse_prefixes(json.loads(raw))
            except (URLError, OSError, ValueError, TypeError) as exc:
                failures.append(agent)
                self.stderr.write(f"{agent}: refresh failed ({type(exc).__name__})")
                continue
            BotRangeSnapshot.objects.update_or_create(
                agent=agent, defaults={"prefixes": prefixes, "fetched_at": timezone.now()},
            )
            cache.delete(cache_key(agent))
            self.stdout.write(f"{agent}: {len(prefixes)} networks refreshed")
        if failures:
            raise CommandError("Refresh failed for: " + ", ".join(failures))
