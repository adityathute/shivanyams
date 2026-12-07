# File Location: shivanyams/backend/apps/portal/client_ip.py
# Repository Commit: a85d34dd652c184981c4da68837f69c28d6fbcad
# Cleanup Status: Cleanup Pending
# Cleanup Info: Trusted immediate proxy IP resolution; UI/CSS: 0.
from ipaddress import ip_address, ip_network
from django.conf import settings


def normalize_ip(value):
    if not isinstance(value, str) or not value.strip() or "%" in value:
        return None
    try:
        address = ip_address(value.strip())
    except ValueError:
        return None
    return str(getattr(address, "ipv4_mapped", None) or address)


def get_client_ip(request):
    """Trust only a single address overwritten by an explicitly trusted proxy."""
    peer = normalize_ip(request.META.get("REMOTE_ADDR"))
    if not peer:
        return None
    for entry in settings.PORTAL_TRUSTED_PROXY_NETWORKS:
        try:
            network = ip_network(entry, strict=True)
        except ValueError:
            continue
        if ip_address(peer) in network:
            return normalize_ip(request.META.get("HTTP_X_REAL_IP"))
    return peer
