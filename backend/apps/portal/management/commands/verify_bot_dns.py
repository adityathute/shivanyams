"""Bound DNS resolution with a separate process and a hard timeout."""

import subprocess
import sys
from ipaddress import ip_address

from django.core.management.base import BaseCommand, CommandError

from ...bot_dns import DNS_SUFFIXES

WORKER = (
    "import sys; from apps.portal.bot_dns import verify_dns; "
    "print(verify_dns(sys.argv[1], sys.argv[2]))"
)


class Command(BaseCommand):
    help = "Diagnose a crawler IP with forward-confirmed reverse DNS."

    def add_arguments(self, parser):
        parser.add_argument("agent", choices=sorted(DNS_SUFFIXES))
        parser.add_argument("address")

    def handle(self, *args, **options):
        try:
            address = str(ip_address(options["address"]))
        except ValueError as exc:
            raise CommandError("Invalid IP address") from exc
        try:
            result = subprocess.run(
                [sys.executable, "-c", WORKER, options["agent"], address],
                capture_output=True, text=True, timeout=8, check=True,
            )
        except (OSError, subprocess.SubprocessError):
            self.stdout.write("unverified")
            return
        status = result.stdout.strip()
        self.stdout.write(status if status in {"dns_match", "dns_mismatch"} else "unverified")
