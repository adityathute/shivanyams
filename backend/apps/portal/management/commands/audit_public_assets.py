"""Generate a read-only inventory; network probes are separately opt-in."""
import json
import time
from collections import Counter
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.portal.asset_probe import probe_asset
from apps.portal.asset_quality import asset_inventory, inventory_summary
from apps.portal.management.commands.audit_published_content import (
    audit_post_document,
    published_audit_posts,
)
from apps.portal.post_table_metadata import DETAILS


class Command(BaseCommand):
    help = "Inventory saved public asset references. Optionally probe explicitly approved HTTPS hosts."

    def add_arguments(self, parser):
        parser.add_argument("--output", required=True)
        parser.add_argument("--check-host", action="append", default=[], help="Exact HTTPS hostname; repeat to approve more hosts.")
        parser.add_argument("--max-checks", type=int, default=100)
        parser.add_argument("--category", choices=sorted(DETAILS))

    def handle(self, *args, **options):
        output = Path(options["output"])
        if output.exists():
            raise CommandError("Choose a new output filename.")
        budget = options["max_checks"]
        if not 1 <= budget <= 500:
            raise CommandError("Use 1 to 500 checks per run.")
        allowed = {host.strip().lower() for host in options["check_host"]}
        if any(not host or "/" in host or ":" in host or "*" in host or "@" in host for host in allowed):
            raise CommandError("Use exact hostnames, without schemes, ports or wildcards.")
        posts = published_audit_posts()
        if options["category"]:
            posts = posts.filter(category__slug=options["category"])
        inventory = asset_inventory(
            ((post.pk, post.category.slug, audit_post_document(post)) for post in posts.iterator(chunk_size=50)),
            {category: details[0] for category, details in DETAILS.items()},
        )
        rows = []
        attempted = 0
        for url, entry in sorted(inventory.items()):
            entry["kinds"] = sorted(entry["kinds"])
            if entry["scheme"] == "https" and entry["host"] in allowed and attempted < budget:
                attempted += 1
                entry["probe"] = probe_asset(url, allowed)
                time.sleep(.15)
            else:
                entry["probe"] = {"status": "not_checked", "reason": "No host approval or check budget remaining"}
            rows.append(entry)
        counts = dict(Counter(row["probe"]["status"] for row in rows))
        report = {"generated_at": timezone.now().isoformat(), "unique_urls": len(rows),
                  "kinds": inventory_summary(inventory), "probe_attempts": attempted, "statuses": counts,
                  "limitations": "Query values omitted; use the saved field for the original URL. No redirects followed, no full downloads. A response is not proof of authenticity or relevance. Missing candidates require manual confirmation.",
                  "assets": rows}
        try:
            with output.open("x", encoding="utf-8") as stream:
                json.dump(report, stream, ensure_ascii=False, indent=2)
        except OSError as exc:
            raise CommandError("Unable to save report.") from exc
        self.stdout.write(f"Unique URLs: {len(rows)}; probe attempts: {attempted}; {counts}")
        self.stdout.write(f"Report: {output}. No content changed.")
