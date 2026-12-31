"""Read-only MCP adapter for the ShivanyaMS public plugin API."""
import json
import os
import re
from typing import Literal
from urllib.parse import urlencode
from urllib.request import urlopen, Request
from urllib.error import HTTPError, URLError

from mcp.server.fastmcp import FastMCP
from mcp.types import ToolAnnotations

Language = Literal["en", "mr", "hi"]
Category = Literal["jobs", "schemes", "exams", "admit-cards", "results", "guides", "tools", "videos"]
Status = Literal["open", "closed", "unknown", "upcoming"]
BASE = os.environ.get("SHIVANYAMS_PLUGIN_API", "http://127.0.0.1:8001/api/v1/portal/plugin/v1/").rstrip("/") + "/"
mcp = FastMCP("ShivanyaMS", host="127.0.0.1", port=8765, stateless_http=True, json_response=True)
READ_ONLY = ToolAnnotations(readOnlyHint=True, destructiveHint=False, idempotentHint=True, openWorldHint=True)


def fetch(path, **params):
    query = urlencode({k: v for k, v in params.items() if v is not None})
    request = Request(BASE + path + ("?" + query if query else ""), headers={"Accept": "application/json"})
    try:
        with urlopen(request, timeout=15) as response:
            body = response.read(2_000_001)
            if len(body) > 2_000_000:
                raise ValueError("Response too large; request fewer posts.")
            return json.loads(body)
    except HTTPError as exc:
        raise ValueError(f"Public API returned HTTP {exc.code}.") from None
    except (URLError, TimeoutError):
        raise ValueError("Public API unavailable; try again later.") from None


def paging(page, page_size):
    if not 1 <= page <= 10000 or not 1 <= page_size <= 20:
        raise ValueError("page must be 1–10000 and page_size 1–20.")
    return {"page": page, "page_size": page_size}


@mcp.tool(annotations=READ_ONLY)
def search_posts(q: str, lang: Language = "en", category: Category | None = None,
                 location: str | None = None, qualification: str | None = None,
                 application_status: Status | None = None, page: int = 1, page_size: int = 10) -> dict:
    """Search published ShivanyaMS content. Cite returned post URLs and official links."""
    if not 2 <= len(q.strip()) <= 100:
        raise ValueError("Search query must contain 2–100 characters.")
    return fetch("search/", q=q.strip(), lang=lang, category=category, location=location,
                 qualification=qualification, application_status=application_status, **paging(page, page_size))


@mcp.tool(annotations=READ_ONLY)
def latest_posts(lang: Language = "en", category: Category | None = None,
                 page: int = 1, page_size: int = 10) -> dict:
    """List recent published updates, not necessarily currently open applications."""
    return fetch("latest/", lang=lang, category=category, **paging(page, page_size))


@mcp.tool(annotations=READ_ONLY)
def get_post(category: Category, slug: str, lang: Language = "en") -> dict:
    """Read a published post with available dates, eligibility, documents and official links."""
    if not re.fullmatch(r"[a-zA-Z0-9_-]{1,280}", slug):
        raise ValueError("Invalid post slug.")
    return fetch(f"posts/{category}/{slug}/", lang=lang)


@mcp.tool(annotations=READ_ONLY)
def open_jobs(lang: Language = "en", location: str | None = None,
              qualification: str | None = None, page: int = 1, page_size: int = 10) -> dict:
    """List jobs marked open by the API using Indian local deadlines. Verify official notices before applying."""
    return fetch("jobs/open/", lang=lang, location=location, qualification=qualification, **paging(page, page_size))


@mcp.tool(annotations=READ_ONLY)
def list_categories(lang: Language = "en") -> dict:
    """List active public content categories."""
    return fetch("categories/", lang=lang)


@mcp.tool(annotations=READ_ONLY)
def important_links(lang: Language = "en", page: int = 1, page_size: int = 10) -> dict:
    """List public useful links from ShivanyaMS."""
    return fetch("important-links/", lang=lang, **paging(page, page_size))


if __name__ == "__main__":
    mcp.run(transport="streamable-http")
