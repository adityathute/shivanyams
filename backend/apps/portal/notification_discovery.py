# File Location: shivanyams/backend/apps/portal/notification_discovery.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 0182bb48aea23aaaedddeb0e207992d1a624efb0
# Cleanup Status: Cleanup Pending
# Cleanup Info: Bounded pilot HTML discovery; live source verification pending. UI/SDK/CSS: 0.
"""Read-only discovery of candidate links from the configured official pages."""

import re
import socket
import ssl
import zlib
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from html.parser import HTMLParser
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin, urlsplit, urlunsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener

from apps.portal.data.notification_sources import SOURCES
from apps.portal.notification_amendments import amendment_signals

MAX_BYTES = 2 * 1024 * 1024
MAX_CANDIDATES = 100
MAX_OFFSET = 10000
TIMEOUT_SECONDS = 10
HISTORICAL_DAYS = 365
# Only dates explicitly labelled as publication/issue dates are used. Exam years,
# application deadlines and dates in filenames are not publication evidence.
PUBLICATION_DATE = re.compile(
    r"\b(?:published|issued|posted)(?:\s+on)?\s*[:\-]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{4})\b",
    re.IGNORECASE,
)
ARCHIVE_WORDS = re.compile(r"\b(?:archive|archives|archived notices|old notices)\b", re.IGNORECASE)
NOTICE_WORDS = re.compile(
    r"recruit|advertis|notification|notice|corrigend|amendment|extension|"
    r"exam(?:ination)?|admit[ -]?card|hall[ -]?ticket|call[ -]?letter|"
    r"result|merit[ -]?list|answer[ -]?key|vacanc|scholarship|scheme|"
    r"score[ -]?card|cut[ -]?off|exam[ -]?city|city[ -]?(?:intimation|slip)|e[ -]?call[ -]?letter|employment notice|\bCEN\b|"
    r"रोजगार सूचना|रोज़गार सूचना|निवड यादी|प्रतीक्षा यादी|"
    r"selection list|waiting list|shortlist|eligible candidates|document verification|walk[ -]?in interview|vacant post|interview schedule|"
    r"eligible list|rejection list|select list|skill test|physical efficiency test|physical standard test|"
    r"भरती|भर्ती|जाहिरात|विज्ञापन|सूचना|अधिसूचना|परीक्षा|निकाल|"
    r"परिणाम|प्रवेशपत्र|प्रवेश पत्र|हॉल तिकीट|योजना|शिष्यवृत्ती|"
    r"छात्रवृत्ति|शुद्धिपत्र|मुदतवाढ",
    re.IGNORECASE,
)
GENERIC_TITLES = frozenset({
    "notice", "notices", "notice board", "notifications", "recruitment", "jobs",
    "exams", "examination", "results", "schemes", "advertisements", "admit cards",
})


# Conservative source policies. A match is a candidate, not factual verification.
UTILITY_WORDS = re.compile(
    r"\b(?:user manual|user guide|privacy policy|terms and conditions|"
    r"annual report|tender|procurement|website policy|site map|sitemap|"
    r"copyright|accessibility|frequently asked questions|faq|mock test|"
    r"application reprint|fraudulent websites|certification)\b",
    re.IGNORECASE,
)
CATEGORY_WORDS = (
    ("admit-cards", re.compile(r"admit[ -]?card|hall[ -]?ticket|call[ -]?letter|exam[ -]?city|city[ -]?(?:intimation|slip)|प्रवेशपत्र|प्रवेश पत्र|हॉल तिकीट", re.IGNORECASE)),
    ("results", re.compile(r"result|merit[ -]?list|answer[ -]?key|cut[ -]?off|score[ -]?card|allotment|selection list|waiting list|shortlist|eligible candidates|eligible list|rejection list|select list|निकाल|परिणाम|निवड यादी|प्रतीक्षा यादी", re.IGNORECASE)),
    ("exams", re.compile(r"exam(?:ination)?|exam calendar|time[ -]?table|interview schedule|document verification|skill test|physical efficiency test|physical standard test|\bCBT\b|परीक्षा", re.IGNORECASE)),
    ("jobs", re.compile(r"recruit|advertis|vacanc|vacant post|walk[ -]?in interview|employment notice|common recruitment process|\bcrp\b|भरती|भर्ती|जाहिरात|रोजगार सूचना|रोज़गार सूचना", re.IGNORECASE)),
    ("schemes", re.compile(r"scholarship|scheme|benefit|योजना|शिष्यवृत्ती|छात्रवृत्ति", re.IGNORECASE)),
)


def candidate_categories(source, title, path, is_pdf):
    """Filter known utility links and narrow categories using title evidence."""
    normalized = title.casefold()
    if UTILITY_WORDS.search(title) or normalized in GENERIC_TITLES:
        return ()
    if source.key == "mahadbt":
        if "/citizencharterpdf/" in path.casefold():
            return ()
        # A generic PDF or portal navigation link is not a scheme announcement.
        if not CATEGORY_WORDS[-1][1].search(title) or not NOTICE_WORDS.search(title):
            return ()
    elif source.strict_titles and not NOTICE_WORDS.search(title):
        return ()
    elif source.key == "ibps":
        if not NOTICE_WORDS.search(title) and not any(pattern.search(title) for _, pattern in CATEGORY_WORDS):
            return ()
    elif not is_pdf and not NOTICE_WORDS.search(title):
        return ()
    if (
        source.key in {"upsc-written", "upsc-final", "upsc-recruitment-final"}
        and not is_pdf
        and (not CATEGORY_WORDS[1][1].search(title) or ARCHIVE_WORDS.search(title))
    ):
        return ()
    for category, pattern in CATEGORY_WORDS:
        if category in source.categories and pattern.search(title):
            return (category,)
    # Preserve ambiguous official documents for editorial review.
    return source.categories if is_pdf or NOTICE_WORDS.search(title) else ()


def historical_notice(title, today):
    """Skip only explicitly dated old notices; preserve amendments and unknown dates."""
    if amendment_signals(title):
        return False
    dates = PUBLICATION_DATE.findall(title)
    if len(dates) != 1:
        return False
    try:
        value = dates[0]
        published = (date.fromisoformat(value) if len(value.split("-")[0]) == 4
                     else datetime.strptime(value.replace("/", "-"), "%d-%m-%Y").date())
    except ValueError:
        return False
    return published < today - timedelta(days=HISTORICAL_DAYS)


@dataclass(frozen=True)
class NoticeCandidate:
    source_key: str
    title: str
    url: str
    document_type: str
    possible_categories: tuple[str, ...]


class NoRedirect(HTTPRedirectHandler):
    """Do not follow redirects; changed official endpoints require review."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def official_link(base_url, href):
    """Return a same-host HTTPS URL, or None; never fetch a discovered URL."""
    if not href or len(href) > 4096 or any(ord(char) < 32 for char in href):
        return None
    if "\\" in href:
        return None
    try:
        base = urlsplit(base_url)
        target = urlsplit(urljoin(base_url, href.strip()))
        if (
            target.scheme != "https"
            or target.hostname != base.hostname
            or target.username is not None
            or target.password is not None
            or target.port not in (None, 443)
        ):
            return None
        normalized = urlunsplit(("https", base.hostname, target.path or "/", target.query, ""))
        current = urlunsplit(("https", base.hostname, base.path or "/", base.query, ""))
        return normalized if normalized != current else None
    except ValueError:
        return None


# Only explicit recruitment pages may supply external government-hosted PDF links.
ROW_SOURCES = frozenset({"maha-nhm", "amravati-recruitment", "buldhana-recruitment"})
PDF_HOSTS = frozenset({"cdnbbsr.s3waas.gov.in", "cdn.s3waas.gov.in"})


def source_document_link(source, href):
    url = official_link(source.url, href)
    if url:
        return url
    if source.key not in ROW_SOURCES or not isinstance(href, str):
        return None
    if len(href) > 1000 or any(ord(char) < 32 or ord(char) == 127 for char in href) or "\\" in href:
        return None
    try:
        parts = urlsplit(href)
        if (
            parts.scheme == "https" and parts.hostname in PDF_HOSTS
            and parts.username is None and parts.password is None
            and parts.port in (None, 443) and parts.path.lower().endswith(".pdf")
        ):
            return urlunsplit(("https", parts.hostname, parts.path, parts.query, ""))
    except ValueError:
        return None
    return None


class NoticeParser(HTMLParser):
    def __init__(self, source, today=None, offset=0):
        super().__init__(convert_charrefs=True)
        if type(offset) is not int or not 0 <= offset <= MAX_OFFSET:
            raise ValueError("Invalid candidate offset")
        self.candidate_offset = offset
        self.skipped = 0
        self.source = source
        self.today = today or date.today()
        self.filtered = 0
        self.historical = 0
        self.candidates = []
        self.seen = set()
        self.href = None
        self.text = []
        self.text_length = 0
        self.truncated = False
        self.in_row = False
        self.in_cell = False
        self.cells = []
        self.cell_text = ""
        self.row_links = []

    def handle_starttag(self, tag, attrs):
        if self.source.key in ROW_SOURCES:
            if tag == "tr":
                self.in_row = True
                self.in_cell = False
                self.cells = []
                self.row_links = []
            elif tag == "td" and self.in_row:
                self.in_cell = True
                self.cell_text = ""
        if tag == "a":
            self.href = dict(attrs).get("href")
            self.text = []
            self.text_length = 0

    def handle_data(self, data):
        if self.in_cell and len(self.cell_text) < 500:
            self.cell_text += data[:500 - len(self.cell_text)]
        if self.href is not None and self.text_length < 500:
            part = data[:500 - self.text_length]
            self.text.append(part)
            self.text_length += len(part)

    def handle_endtag(self, tag):
        if tag == "td" and self.in_cell:
            if len(self.cells) < 12:
                self.cells.append(" ".join(self.cell_text.split()))
            self.in_cell = False
        if tag == "tr" and self.in_row:
            self.in_row = False
            self.in_cell = False
            # NIC recruitment tables use an optional serial number, then the title.
            cells = self.cells
            index = 1 if cells and cells[0].isdigit() else 0
            row_title = cells[index] if len(cells) > index else ""
            for href, title in self.row_links:
                if row_title and re.fullmatch(r"(?:view|download|पहा|देखें)(?:\s*\([^)]*\))?", title, re.IGNORECASE):
                    title = row_title
                self.add_candidate(href, title)
            self.row_links = []
        if tag != "a" or self.href is None:
            return
        href, self.href = self.href, None
        title = " ".join("".join(self.text).split())
        if self.in_row:
            if len(self.row_links) < 20:
                self.row_links.append((href, title))
            return
        self.add_candidate(href, title)

    def add_candidate(self, href, title):
        url = source_document_link(self.source, href)
        if url is None or url in self.seen:
            return
        # External PDF links need descriptive recruitment evidence from the source page.
        if urlsplit(url).hostname != urlsplit(self.source.url).hostname and not NOTICE_WORDS.search(title):
            self.filtered += 1
            return
        path = urlsplit(url).path
        is_pdf = path.lower().endswith(".pdf") or (
            self.source.key == "rrb-central" and path.lower().endswith(".pdf/examsdocuments")
        )
        categories = candidate_categories(self.source, title, path, is_pdf)
        if not categories or (not is_pdf and ARCHIVE_WORDS.fullmatch(title)):
            self.filtered += 1
            return
        if historical_notice(title, self.today):
            self.historical += 1
            return
        if self.skipped < self.candidate_offset:
            self.seen.add(url)
            self.skipped += 1
            return
        if len(self.candidates) >= MAX_CANDIDATES:
            self.truncated = True
            return
        self.seen.add(url)
        self.candidates.append(NoticeCandidate(
            source_key=self.source.key,
            title=title or path.rsplit("/", 1)[-1][:500],
            url=url,
            document_type="pdf" if is_pdf else "html",
            possible_categories=categories,
        ))


def parse_source_html(source, html, today=None, offset=0):
    parser = NoticeParser(source, today=today, offset=offset)
    parser.feed(html)
    parser.close()
    return parser


def parse_notices(source, html):
    parser = parse_source_html(source, html)
    return parser.candidates, parser.truncated


def decode_html_body(raw, encoding):
    """Bound both transferred bytes and decompressed output."""
    if len(raw) > MAX_BYTES:
        raise ValueError("Response exceeds size limit")
    encoding = encoding.strip().lower()
    if encoding in ("", "identity"):
        return raw
    if encoding not in ("gzip", "deflate"):
        raise ValueError("Unsupported content encoding")
    try:
        decoder = zlib.decompressobj(31 if encoding == "gzip" else zlib.MAX_WBITS)
        decoded = decoder.decompress(raw, MAX_BYTES + 1)
    except zlib.error as exc:
        raise ValueError("Invalid compressed HTML") from exc
    if len(decoded) > MAX_BYTES or decoder.unconsumed_tail:
        raise ValueError("Response exceeds size limit")
    if not decoder.eof or decoder.unused_data:
        raise ValueError("Invalid compressed HTML")
    return decoded


def fetch_source(source):
    # Only explicitly configured registry objects can initiate requests.
    if source not in SOURCES:
        raise ValueError("Source not in configured registry")
    opener = build_opener(ProxyHandler({}), NoRedirect())
    request = Request(source.url, headers={
        "User-Agent": "ShivanyaMS/1.0 (manual notice discovery)",
        "Accept": "text/html, application/xhtml+xml",
        "Accept-Encoding": "gzip, deflate",
    })
    with opener.open(request, timeout=TIMEOUT_SECONDS) as response:
        if response.headers.get_content_type() not in {"text/html", "application/xhtml+xml"}:
            raise ValueError("Expected HTML")
        encoding = response.headers.get("Content-Encoding", "identity")
        raw = decode_html_body(response.read(MAX_BYTES + 1), encoding)
        charset = response.headers.get_content_charset() or "utf-8"
        return raw.decode(charset, errors="replace")


def failure_diagnostic(exc):
    """Report bounded, non-sensitive reasons without response bodies or raw URLs."""
    if isinstance(exc, HTTPError):
        return f"http_status_{exc.code}"
    reason = exc.reason if isinstance(exc, URLError) else exc
    if isinstance(reason, ssl.SSLCertVerificationError):
        return "tls_certificate_verification_failed"
    if isinstance(reason, ssl.SSLError):
        return "tls_handshake_failed"
    if isinstance(reason, socket.gaierror):
        return "dns_resolution_failed"
    if isinstance(reason, TimeoutError):
        return "connection_or_read_timeout"
    if isinstance(exc, ValueError):
        return {
            "Expected HTML": "unexpected_content_type",
            "Unsupported content encoding": "unsupported_content_encoding",
            "Invalid compressed HTML": "invalid_compressed_html",
            "Response exceeds size limit": "html_size_limit_exceeded",
            "Source not in configured registry": "unregistered_source",
        }.get(str(exc), "invalid_response")
    if isinstance(exc, LookupError):
        return "unsupported_character_encoding"
    return "network_or_response_failure"


def scan_source(source, fetch=fetch_source, offset=0):
    """Report candidates or an explicit failure; empty pages are inconclusive."""
    try:
        parser = parse_source_html(source, fetch(source), offset=offset)
        candidates, truncated = parser.candidates, parser.truncated
    except (URLError, OSError, ValueError, LookupError) as exc:
        return {"source": source.key, "status": "failed", "error": type(exc).__name__,
                "candidates": [], "truncated": False, "diagnostic": failure_diagnostic(exc)}
    diagnostic = ""
    if not candidates:
        diagnostic = {
            "ssc": "ssc_dynamic_source_unverified",
            "rrb-central": "rrb_dynamic_source_unverified",
        }.get(source.key, "no_matching_links_in_static_html")
    return {"source": source.key, "status": "candidates_found" if candidates else "no_candidates",
            "candidates": candidates, "truncated": truncated, "diagnostic": diagnostic,
            "filtered_irrelevant": parser.filtered, "filtered_historical": parser.historical,
            "offset": offset, "next_offset": offset + MAX_CANDIDATES if truncated and offset + MAX_CANDIDATES <= MAX_OFFSET else None}
