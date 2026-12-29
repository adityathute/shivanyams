"""Saved source-reference observations, not network or credibility verification."""
from urllib.parse import urlsplit

from .content_quality_checks import government_domain_hint

GOVERNMENT_TOPICS = frozenset(("jobs", "schemes", "exams", "admit-cards", "results"))
INDIRECT_HOSTS = frozenset(("bit.ly", "tinyurl.com", "t.co", "goo.gl", "wa.me", "t.me",
                           "facebook.com", "instagram.com", "whatsapp.com"))


# Narrow, explicitly identified institutional hosts; not a URL trust list.
# Exact hostname or its subdomain only. A match does not verify a notice.
INSTITUTIONAL_SOURCE_HOSTS = {
    "ibps.in": "Institute of Banking Personnel Selection",
    "sbi.co.in": "State Bank of India",
    "rbi.org.in": "Reserve Bank of India",
    "nta.ac.in": "National Testing Agency",
}


def source_kind(link):
    host = (urlsplit(link).hostname or "").lower().rstrip(".")
    if host == "shivanyams.com" or host.endswith(".shivanyams.com"):
        return "internal"
    if any(host == name or host.endswith("." + name) for name in INDIRECT_HOSTS):
        return "indirect"
    if government_domain_hint(link):
        return "government-domain candidate"
    if any(host == name or host.endswith("." + name) for name in INSTITUTIONAL_SOURCE_HOSTS):
        return "institutional-domain candidate"
    return "external; authority unverified"


def source_observations(category, links):
    """Accept syntax-validated URLs only. Return bounded, non-scoring advice."""
    notes = []
    sources = []
    for link in sorted(set(links)):
        url = urlsplit(link)
        host = (url.hostname or "").lower().rstrip(".")
        kind = source_kind(link)
        sources.append((kind, host, url.path in ("", "/") and not url.query, url.scheme))
    direct = [source for source in sources if source[0] in ("government-domain candidate", "institutional-domain candidate", "external; authority unverified")]
    if category in GOVERNMENT_TOPICS or category == "guides":
        if not direct:
            notes.append("Review primary source evidence: no direct external reference candidate")
        elif all(source[2] for source in direct):
            notes.append("Review primary source evidence: only homepage references; add the relevant notice or service page if available")
        if category in GOVERNMENT_TOPICS and direct and not any(source[0] in ("government-domain candidate", "institutional-domain candidate") for source in direct):
            notes.append("Review issuing authority: no government-domain candidate; non-government institutional domains may be legitimate")
    if any(source[0] == "indirect" for source in sources):
        notes.append("Review indirect source links: verify original destination or issuing authority")
    if any(source[3] == "http" for source in sources):
        notes.append("Review HTTP source links: use HTTPS if the authority supports it")
    return notes
