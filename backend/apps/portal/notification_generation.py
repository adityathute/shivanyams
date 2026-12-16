# File Location: shivanyams/backend/apps/portal/notification_generation.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 5c6c843d7ac6bf6625e9fa5af52289c62c06e5a4
# Cleanup Status: Cleanup Pending
# Cleanup Info: Evidence-linked multilingual draft assembly; translation provider and integration pending. UI/SDK/CSS: 0.
"""Assemble an import-shaped draft from supplied multilingual editorial input."""

import re
from urllib.parse import urlsplit

from django.utils.text import slugify

from apps.portal.data.notification_sources import MONITORED_CATEGORIES, SOURCES
from apps.portal.notification_discovery import source_document_link
from apps.portal.post_transfer import VERSION, contract, inspect_value, limit_structure

LANGUAGES = ("en", "mr", "hi")
TEXT_FIELDS = ("title", "summary", "body")


def generate_draft(data):
    """Require explicit source evidence and translations; never write or publish."""
    limit_structure(data)
    if not isinstance(data, dict):
        raise ValueError("Expected an editorial input object")
    if set(data) - {"category", "source_key", "source_url", "slug", "translations", "evidence"}:
        raise ValueError("Unsupported editorial input field")
    category = data.get("category")
    if not isinstance(category, str) or category not in MONITORED_CATEGORIES:
        raise ValueError("Select a monitored category")
    source = next((item for item in SOURCES if item.key == data.get("source_key")), None)
    url = data.get("source_url")
    if (
        source is None or category not in source.categories
        or not isinstance(url, str) or len(url) > 1000
    ):
        raise ValueError("Source/category or URL not in approved scope")
    # Accept the registered page itself or a same-host discovered link.
    normalized = source.url if url == source.url else source_document_link(source, url)
    if not normalized or urlsplit(url).scheme != "https":
        raise ValueError("Use an explicit HTTPS source URL on the registered host")
    translations = data.get("translations")
    if not isinstance(translations, dict) or set(translations) != set(LANGUAGES):
        raise ValueError("Provide English, Marathi and Hindi translations")
    post = {}
    for language in LANGUAGES:
        values = translations[language]
        if not isinstance(values, dict) or set(values) - set(TEXT_FIELDS):
            raise ValueError("Unsupported translation fields")
        for field in TEXT_FIELDS:
            if field not in values:
                if field == "title":
                    raise ValueError(f"Missing title: {language}")
                continue
            value = values[field]
            limit = 240 if field == "title" else 20000
            if not isinstance(value, str) or not value.strip() or len(value.strip()) > limit:
                raise ValueError(f"Invalid {field}: {language}")
            post[f"{field}_{language}"] = value.strip()
    # Do not imply that generated slugs are unique; the import validator checks that.
    requested = data.get("slug")
    if requested is None:
        requested = slugify(post["title_en"])[:280].rstrip("-")
    if not isinstance(requested, str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", requested) or len(requested) > 280:
        raise ValueError("Provide a valid English slug, preserving it for existing posts")
    post["slug"] = requested
    evidence = data.get("evidence")
    if not isinstance(evidence, list) or not evidence or len(evidence) > 100:
        raise ValueError("Provide source evidence")
    reviewed = set()
    for item in evidence:
        if not isinstance(item, dict) or set(item) != {"field", "quote", "page"}:
            raise ValueError("Evidence requires field, quote and page (null for HTML)")
        field, quote, page = item["field"], item["quote"], item["page"]
        if (
            not isinstance(field, str) or field not in post or field == "slug"
            or not isinstance(quote, str) or not quote.strip() or len(quote) > 4000
            or (page is not None and (type(page) is not int or not 1 <= page <= 50))
        ):
            raise ValueError("Invalid evidence entry")
        reviewed.add(field)
    if set(post) - {"slug"} - reviewed:
        raise ValueError("Every supplied text field requires source evidence")
    document = {"schema_version": VERSION, "category": category, "post": post}
    inspect_value(document, contract(category))
    # Evidence is kept outside the import document. Never pass review metadata to import.
    return {
        "document": document,
        "review": {
            "source_key": source.key,
            "source_url": normalized,
            "evidence": evidence,
            "manual_review_required": True,
            "verified": False,
            "translation_generated": False,
            "ready_to_publish": False,
        },
    }
