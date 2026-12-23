"""Operator-only bounded HTTPS probes. Never call from a web request."""
import http.client
import ipaddress
import socket
import ssl

from .asset_quality import parsed_url


def public_address(value):
    try:
        address = ipaddress.ip_address(value)
        return address.is_global and not address.is_multicast and not address.is_reserved and not address.is_loopback
    except ValueError:
        return False


def probe_asset(value, allowed_hosts, timeout=5):
    parts = parsed_url(value)
    if not parts or parts.scheme != "https" or parts.port not in (None, 443) or parts.hostname not in allowed_hosts:
        return {"status": "not_checked", "reason": "HTTPS and explicit host approval required"}
    host = parts.hostname
    if not host.isascii():
        return {"status": "not_checked", "reason": "Use an ASCII/IDNA hostname"}
    connection = None
    try:
        # Reject mixed/private DNS answers; pin the actual socket to a validated IP.
        answers = socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
        addresses = sorted({answer[4][0] for answer in answers})
        if not addresses or not all(public_address(address) for address in addresses):
            return {"status": "not_checked", "reason": "Non-public or unresolved destination"}
        connection = http.client.HTTPSConnection(host, 443, timeout=timeout, context=ssl.create_default_context())
        ip = addresses[0]
        connection._create_connection = lambda _address, *args, **kwargs: socket.create_connection((ip, 443), *args, **kwargs)
        target = parts.path or "/"
        if parts.query:
            target += "?" + parts.query
        # No cookies, authentication, proxies or redirects. Read at most a small prefix.
        connection.request("GET", target, headers={
            "Range": "bytes=0-1023", "Accept-Encoding": "identity", "User-Agent": "ShivanyaMS-Editorial-Check/1.0",
        })
        response = connection.getresponse()
        code = response.status
        mime = response.getheader("Content-Type", "").split(";")[0].strip().lower()[:100]
        result = {"http_status": code, "content_type": mime}
        if code in (404, 410):
            return {**result, "status": "missing_candidate", "reason": "Confirm manually before changing content"}
        if 300 <= code < 400:
            return {**result, "status": "redirect_review", "reason": "Redirect not followed"}
        if not 200 <= code < 300:
            return {**result, "status": "inconclusive", "reason": "Access, rate-limit or upstream response requires review"}
        sample = response.read(1024)
        return {**result, "status": "responded", "pdf_header": b"%PDF-" in sample[:1024],
                "reason": "Response only; factual relevance, image decoding and complete document not verified"}
    except (OSError, ValueError, UnicodeError, http.client.HTTPException):
        return {"status": "inconclusive", "reason": "DNS, TLS, connection or response failure"}
    finally:
        if connection:
            connection.close()
