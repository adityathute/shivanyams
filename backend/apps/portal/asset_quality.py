"""Saved public asset inventory. No network or storage reads during the editorial audit."""
from collections import Counter
from hashlib import sha256
from urllib.parse import urlsplit

from .content_quality_checks import link_candidates

LANGUAGES = ("en", "mr", "hi")
LOCAL_HOSTS = frozenset(("localhost", "127.0.0.1", "::1"))
UPLOAD_PREFIX = "/api/v1/portal/article-images/"


def parsed_url(value):
    if not isinstance(value, str) or not value or any(c.isspace() or ord(c) < 32 for c in value):
        return None
    try:
        parts = urlsplit(value)
        if parts.scheme not in ("http", "https") or not parts.hostname or parts.username or parts.password:
            return None
        if parts.port is not None and not 0 < parts.port <= 65535:
            return None
        return parts
    except ValueError:
        return None


def image_candidates(category, data, details):
    """Only media fields understood by the current public renderer."""
    if data.get("featured_image_url"):
        yield "featured_image_url", data["featured_image_url"], any(
            str(data.get("title_" + lang) or "").strip() for lang in LANGUAGES)
    if category == "videos" and details.get("thumbnail_url"):
        yield "video_details.thumbnail_url", details["thumbnail_url"], True
    if category == "guides":
        for index, section in enumerate(details.get("sections") or [], 1):
            if not isinstance(section, dict) or section.get("is_active") is False:
                continue
            if section.get("type") not in ("image", "gallery", "steps"):
                continue
            for number, item in enumerate(section.get("items") or [], 1):
                if not isinstance(item, dict) or item.get("is_active") is False:
                    continue
                if item.get("image_url") or section.get("type") in ("image", "gallery"):
                    yield f"article_guide_details.sections[{index}].items[{number}].image_url", item.get("image_url"), any(
                        str(item.get("title_" + lang) or "").strip() for lang in LANGUAGES)


def valid_image_reference(value):
    parts = parsed_url(value)
    return bool(parts and (
        parts.scheme == "https" or (parts.hostname in LOCAL_HOSTS and parts.path.startswith(UPLOAD_PREFIX))
    ))


def is_pdf_reference(value):
    parts = parsed_url(value)
    return bool(parts and parts.path.lower().endswith(".pdf"))


def reference_kind(value):
    return "pdf" if is_pdf_reference(value) else "reference"


def asset_candidates(category, data, details):
    for field, value in link_candidates(data, details):
        yield field, value, reference_kind(value)
    for field, value, _ in image_candidates(category, data, details):
        yield field, value, "image"
    if category == "videos":
        for field in ("video_url", "embed_url"):
            if details.get(field):
                yield "video_details." + field, details[field], "video"


def asset_summary(category, data, details):
    images = list(image_candidates(category, data, details))
    invalid_images = sum(not valid_image_reference(url) for _, url, _ in images)
    missing_labels = sum(not labelled for _, _, labelled in images)
    insecure = []
    local = []
    pdfs = set()
    for field, value, kind in asset_candidates(category, data, details):
        parts = parsed_url(value)
        if not parts:
            continue
        if kind == "pdf":
            pdfs.add(value)
        if parts.hostname in LOCAL_HOSTS:
            local.append(field)
        elif parts.scheme == "http":
            insecure.append(field)
    notes = []
    if insecure:
        notes.append("Review HTTP asset or source URLs; prefer verified HTTPS where available")
    if local:
        notes.append("Review development-only asset or source URL before production publication")
    issues = []
    if invalid_images:
        issues.append("Review invalid or unsupported image URL; check the public image field")
    if missing_labels:
        issues.append("Review image accessible title; describe the actual image or step")
    evidence = [f"{field}: {'valid reference' if valid_image_reference(url) else 'invalid or unsupported URL'}; "
                f"{'title present' if labelled else 'title missing'}" for field, url, labelled in images[:12]]
    evidence.extend("HTTP: " + field for field in insecure[:6])
    evidence.extend("Local only: " + field for field in local[:6])
    return {
        "image_references": len(images),
        "invalid_image_references": invalid_images,
        "missing_image_titles": missing_labels,
        "pdf_reference_candidates": len(pdfs),
        "http_asset_references": len(insecure),
        "local_asset_references": len(local),
        "asset_evidence": " | ".join(evidence),
    }, issues, notes


def asset_inventory(records, detail_keys):
    """Deduplicate saved URLs. Raw values remain in memory only for explicit CLI probing."""
    inventory = {}
    for post_id, category, data in records:
        details = data.get(detail_keys.get(category, "")) or {}
        for field, value, kind in asset_candidates(category, data, details):
            parts = parsed_url(value)
            if parts is None:
                continue
            entry = inventory.setdefault(value, {"url_id": sha256(value.encode()).hexdigest(),
                "host": parts.hostname, "scheme": parts.scheme, "path": parts.path[:500],
                "has_query": bool(parts.query), "kinds": set(), "references": []})
            entry["kinds"].add(kind)
            entry["references"].append({"post_id": post_id, "category": category,
                                         "slug": data.get("slug", ""), "field": field})
    return inventory


def inventory_summary(inventory):
    return dict(Counter(kind for entry in inventory.values() for kind in entry["kinds"]))
