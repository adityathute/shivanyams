"""Explicit forward-confirmed reverse DNS diagnostic; never called by tracking."""

import socket
from ipaddress import ip_address

DNS_SUFFIXES = {
    "googlebot": ("googlebot.com",),
    "bingbot": ("search.msn.com",),
}


def verify_dns(agent, address):
    suffixes = DNS_SUFFIXES.get(agent)
    if not suffixes:
        return "unverified"
    try:
        ip = ip_address(address)
        if not ip.is_global or ip.is_multicast:
            return "unverified"
        hostname = socket.gethostbyaddr(str(ip))[0].rstrip(".").lower()
        if not any(hostname.endswith("." + suffix) for suffix in suffixes):
            return "dns_mismatch"
        results = socket.getaddrinfo(hostname, None, type=socket.SOCK_STREAM)
        addresses = {ip_address(result[4][0]) for result in results}
        return "dns_match" if ip in addresses else "dns_mismatch"
    except (OSError, ValueError):
        return "unverified"
