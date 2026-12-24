"""Saved source-reference observations, not network or credibility verification."""
from urllib.parse import urlsplit

from .content_quality_checks import government_domain_hint

GOVERNMENT_TOPICS = frozenset(("jobs", "schemes", "exams", "admit-cards", "results"))
INDIRECT_HOSTS = frozenset(("bit.ly", "tinyurl.com", "t.co", "goo.gl", "wa.me", "t.me",
                           "facebook.com", "instagram.com", "whatsapp.com"))


def source_observations(category, links):
    """Accept syntax-validated URLs only. Return bounded, non-scoring advice."""
    notes = []
    sources = []
    for link in sorted(set(links)):
        url = urlsplit(link)
        host = (url.hostname or "").lower().rstrip(".")
        if host == "shivanyams.com" or host.endswith(".shivanyams.com"):
            kind = "internal"
        elif any(host == name or host.endswith("." + name) for name in INDIRECT_HOSTS):
            kind = "indirect"
        elif government_domain_hint(link):
            kind = "government-domain candidate"
        else:
            kind = "external; authority unverified"
        sources.append((kind, host, url.path in ("", "/") and not url.query, url.scheme))
    direct = [source for source in sources if source[0] in ("government-domain candidate", "external; authority unverified")]
    if category in GOVERNMENT_TOPICS or category == "guides":
        if not direct:
            notes.append("Review primary source evidence: no direct external reference candidate")
        elif all(source[2] for source in direct):
            notes.append("Review primary source evidence: only homepage references; add the relevant notice or service page if available")
        if category in GOVERNMENT_TOPICS and direct and not any(source[0] == "government-domain candidate" for source in direct):
            notes.append("Review issuing authority: no government-domain candidate; non-government institutional domains may be legitimate")
    if any(source[0] == "indirect" for source in sources):
        notes.append("Review indirect source links: verify original destination or issuing authority")
    if any(source[3] == "http" for source in sources):
        notes.append("Review HTTP source links: use HTTPS if the authority supports it")
    return notes
