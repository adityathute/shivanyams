"""Read-only, sequential sitemap/HTML SEO audit (Python standard library)."""

import argparse
import time
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from urllib.error import HTTPError
from urllib.parse import urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Metadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonicals = []
        self.robots = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "link" and "canonical" in (values.get("rel") or "").lower().split():
            self.canonicals.append(values.get("href") or "")
        if tag == "meta" and (values.get("name") or "").lower() in ("robots", "googlebot"):
            self.robots.append(values.get("content") or "")


def fetch(url):
    request = Request(url, headers={"User-Agent": "ShivanyaSEOAudit/1.0"})
    with build_opener(NoRedirect()).open(request, timeout=25) as response:
        body = response.read(52_428_801)
        if len(body) > 52_428_800:
            raise ValueError("Response exceeds 50 MiB safety limit")
        return response.status, response.headers, body


def normalize(url):
    parsed = urlsplit(url)
    return parsed.scheme, parsed.netloc, parsed.path or "/", parsed.query, parsed.fragment


def validate_sitemap_urls(urls, origin):
    # A bare origin and origin + "/" identify the same homepage.
    if not urls or len(urls) > 50000 or len({normalize(url) for url in urls}) != len(urls):
        raise ValueError("Empty, oversized or duplicate sitemap")
    for url in urls:
        item = urlsplit(url)
        if (item.scheme, item.netloc) != (origin.scheme, origin.netloc) or item.query or item.fragment:
            raise ValueError("Noncanonical sitemap URL: " + url)
        path = item.path or "/"
        if path.split("/")[1] in ("admin", "ledger", "saved", "search", "tags", "unsubscribe") or path == "/jobs/related" or path.startswith("/jobs/related/"):
            raise ValueError("Unexpected private/noindex URL in sitemap: " + url)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("origin", nargs="?", default="https://www.shivanyams.com")
    parser.add_argument("--limit", type=int, default=0, help="0 checks all sitemap URLs")
    args = parser.parse_args()
    base = args.origin.rstrip("/")
    parts = urlsplit(base)
    if parts.scheme not in ("http", "https") or not parts.hostname or parts.username or parts.password or parts.path or parts.query or parts.fragment or args.limit < 0:
        parser.error("Supply a bare HTTP(S) origin and a nonnegative limit")
    sitemap_url = base + "/sitemap.xml"
    failures = 0
    try:
        _, _, robots = fetch(base + "/robots.txt")
        lines = robots.decode("utf-8").splitlines()
        if any(line.strip().lower().startswith("host:") for line in lines):
            print("FAIL robots.txt: unsupported Host directive")
            failures += 1
        if not any(line.strip() == "Sitemap: " + sitemap_url for line in lines):
            print("FAIL robots.txt: canonical sitemap reference missing")
            failures += 1
        _, _, xml = fetch(sitemap_url)
        root = ET.fromstring(xml)
        ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
        if root.tag != ns + "urlset":
            raise ValueError("Expected the current single XML sitemap, not a sitemap index")
        urls = [node.text or "" for node in root.findall(ns + "url/" + ns + "loc")]
        validate_sitemap_urls(urls, parts)
    except (OSError, ValueError, ET.ParseError) as error:
        print("FAIL sitemap/robots:", error)
        return 1

    selected = urls[:args.limit] if args.limit else urls
    for url in selected:
        try:
            status, headers, body = fetch(url)
            metadata = Metadata()
            metadata.feed(body.decode("utf-8", errors="replace"))
            canonical_ok = len(metadata.canonicals) == 1 and bool(metadata.canonicals[0].strip()) and normalize(urljoin(url, metadata.canonicals[0])) == normalize(url)
            directives = metadata.robots + headers.get_all("X-Robots-Tag", [])
            noindex = any("noindex" in value.lower() or "none" in value.lower().replace(",", " ").split() for value in directives)
            html_ok = "text/html" in headers.get("Content-Type", "").lower()
            passed = status == 200 and html_ok and canonical_ok and not noindex
            print(f"{'PASS' if passed else 'FAIL'} {status} canonical={canonical_ok} noindex={noindex} {url}")
            failures += not passed
        except (OSError, ValueError) as error:
            print("FAIL", url, error.code if isinstance(error, HTTPError) else str(error))
            failures += 1
        time.sleep(0.5)
    print(f"Checked {len(selected)} of {len(urls)} sitemap URLs; {failures} failure(s).")
    if len(selected) != len(urls):
        print("Sample only; full sitemap audit remains pending.")
    print("HTTP/HTML audit only; Google indexing and browser rendering require separate checks.")
    return int(bool(failures))


if __name__ == "__main__":
    raise SystemExit(main())
