"""Saved-content English SEO checklist and compact cached table metadata.

Mirrors the verified weighted advisory checks in PostEditor (not a ranking signal).
Private admin listing may use working revisions; staff/public defaults remain published.
"""
import re
import unicodedata
from hashlib import sha256
from urllib.parse import parse_qs, urlsplit

from django.core.cache import cache
from django.utils.dateparse import parse_datetime

from .content_versions import latest_pending_rows
from .models import Post

DETAILS = {
    "jobs": ("job_details", "department designation post_details educational_qualification selection_process exam_pattern syllabus posts"),
    "schemes": ("scheme_details", "scheme_name benefits eligibility application_process instructions benefit_rows"),
    "exams": ("examination_details", "exam_name conducting_authority eligibility exam_pattern syllabus instructions groups"),
    "admit-cards": ("admit_card_details", "exam_name issuing_authority required_credentials download_instructions important_instructions"),
    "results": ("result_details", "examination_name issuing_authority required_credentials download_instructions instructions"),
    "guides": ("article_guide_details", "sections"),
    "videos": ("video_details", ""),
    "tools": ("tool_details", "instructions"),
}
TOOL_TYPES = {
    "age": "calculator", "passport-photo": "generator", "signature": "generator",
    "passport-sheet": "generator", "qr-code": "generator", "document-generator": "generator",
    **dict.fromkeys(("image-compressor", "image-converter", "image-resizer", "background-remover",
                     "document-scanner", "image-to-pdf", "pdf-compressor", "pdf-resizer", "pdf-unlock",
                     "pdf-protect", "pdf-merge", "pdf-split", "pdf-rotate", "pdf-remove-pages", "pdf-organizer"), "converter"),
}
EDITORIAL = re.compile(r"^(?:title|body|text|description|name|post_name|value|note|answer|question|caption|alt|step|instructions?|educational_qualification)(?:_|$)|^(?:en|mr|hi|items|rows|columns|cells|steps|guidelines|subjects|education|qualifications)$")


def normalize(value):
    return " ".join("".join(c if unicodedata.category(c)[0] in "LMN" else " "
                            for c in unicodedata.normalize("NFKC", value).lower()).split())


def editorial(value):
    if isinstance(value, str):
        return "" if re.match(r"https?://", value.strip(), re.IGNORECASE) else value.strip()
    if isinstance(value, list):
        return " ".join(filter(None, map(editorial, value)))
    if isinstance(value, dict):
        return " ".join(filter(None, (editorial(item) for key, item in value.items() if EDITORIAL.search(key))))
    return ""


def valid_url(value):
    if not isinstance(value, str):
        return False
    try:
        url = urlsplit(value.strip())
        return url.scheme in ("http", "https") and bool(url.hostname) and not re.search(r"\s", url.hostname)
    except ValueError:
        return False


def youtube_thumbnail(value):
    if not valid_url(value):
        return False
    url = urlsplit(value.strip())
    host = (url.hostname or "").removeprefix("www.")
    parts = url.path.strip("/").split("/")
    key = ""
    if host == "youtu.be":
        key = parts[0]
    elif host in ("youtube.com", "m.youtube.com", "youtube-nocookie.com"):
        if url.path == "/watch":
            key = parse_qs(url.query).get("v", [""])[0]
        elif len(parts) > 1 and parts[0] in ("embed", "shorts", "live"):
            key = parts[1]
    return bool(re.fullmatch(r"[A-Za-z0-9_-]{11}", key))


def audit_document(kind, data, language="en"):
    def first(*keys):
        return next((data[key].strip() for key in keys if isinstance(data.get(key), str) and data[key].strip()), "")

    detail_key, field_names = DETAILS.get(kind, ("", ""))
    details = data.get(detail_key) or {}
    localized = kind == "guides" and language in ("mr", "hi")
    title_keys = [f"meta_title_{language}", f"title_{language}"] if localized else []
    description_keys = [f"meta_description_{language}", f"summary_{language}"] if localized else []
    title_candidates = (*title_keys, "meta_title_en", "title_en", "title_mr", "title_hi")
    description_candidates = (*description_keys, "meta_description_en", "summary_en", "summary_mr", "summary_hi")
    title_source = next((key for key in title_candidates if first(key)), "")
    description_source = next((key for key in description_candidates if first(key)), "")
    title = re.sub(r"\s*\|\s*SHIVANYAMS\s*$", "", first(title_source), flags=re.IGNORECASE)
    description = first(description_source)
    slug = first("slug")
    tags = [tag.strip() for tag in (data.get("meta_keywords") or []) if isinstance(tag, str)]
    keyword = normalize(tags[0]) if tags else ""

    def contains(value):
        return bool(keyword and (" " + keyword + " ") in (" " + normalize(value) + " "))

    extra = []
    for key, value in details.items():
        if re.sub(r"_(en|mr|hi)$", "", key) not in field_names.split():
            continue
        if key == "sections" and isinstance(value, list):
            extra.extend(editorial({k: v for k, v in section.items() if not re.match(r"^title_(en|mr|hi)$", k)})
                         for section in value if isinstance(section, dict))
        else:
            extra.append(editorial(value))
    if kind == "tools":
        extra.append(editorial((details.get("configuration") or {}).get("instructions")))
    body = " ".join([str(data.get("body_" + lang) or "") for lang in ("en", "mr", "hi")] + extra)
    content = " ".join([str(data.get("summary_" + lang) or "") for lang in ("en", "mr", "hi")] + [body])
    video_ready = valid_url(details.get("video_url")) or valid_url(details.get("embed_url"))
    tool_key = details.get("tool_key")
    tool_ready = isinstance(tool_key, str) and tool_key in TOOL_TYPES and TOOL_TYPES[tool_key] == details.get("tool_type")
    image_ready = valid_url(data.get("featured_image_url")) or (kind == "videos" and (
        valid_url(details.get("thumbnail_url")) or youtube_thumbnail(details.get("video_url")) or youtube_thumbnail(details.get("embed_url"))
    ))
    link_ready = bool(data.get("related_posts")) or any(
        link.get("is_active", True) and str(link.get("name_en") or "").strip() and valid_url(link.get("url"))
        for link in (data.get("important_links") or [])
    ) or any(key.endswith(("_url", "_website")) and valid_url(value) for key, value in details.items())
    instructions = bool(normalize(body))
    content_ready = (video_ready and bool(normalize(content))) if kind == "videos" else (
        (tool_ready or instructions) and bool(normalize(content)) if kind == "tools" else instructions
    )
    slug_ready = bool(slug) and all(part and all(unicodedata.category(c)[0] in "LMN" for c in part) for part in slug.split("-"))
    related = bool(data.get("related_posts"))
    summary = " ".join(str(data.get("summary_" + lang) or "") for lang in ("en", "mr", "hi"))
    rows = []

    def add(group, weight, label, detail, result, advisory=False):
        status = result if isinstance(result, str) else "passed" if result else "warning" if advisory else "failed"
        rows.append({"id": str(len(rows) + 1), "group": group, "weight": weight, "label": label,
                     "status": status, "detail": "Check passed." if status == "passed" else detail})

    unknown = "not verified"
    na = "not applicable"
    reference = kind not in ("tools", "videos")
    add("Metadata", 3, "Effective title present", "Add a descriptive title.", bool(normalize(title)))
    add("Metadata", 1, "Title length guidance", f"Current length: {len(title)} characters. Review the 30–60 character guideline.", 30 <= len(title) <= 60, True)
    add("Metadata", 3, "Effective description present", "Add a useful distinct description.", bool(normalize(description)))
    add("Metadata", 1, "Description length guidance", f"Current length: {len(description)} characters. Review the 120–160 character guideline.", 120 <= len(description) <= 160, True)
    add("Metadata", 2, "Metadata uniqueness", "Compare rendered metadata with other indexed posts.", unknown)
    add("Search intent", 2, "Focus topic identified", "Add a relevant focus topic.", bool(keyword), True)
    add("Search intent", 1, "Focus topic in title", "Use the topic naturally in the title.", contains(title) if keyword else na, True)
    add("Search intent", 1, "Focus topic in description", "Describe the topic naturally.", contains(description) if keyword else na, True)
    add("Search intent", 6, "Search intent satisfaction", "Review whether the post answers the visitor's question.", unknown)
    add("Content quality", 5, "Category-specific content present", "Add useful category-specific content.", content_ready)
    add("Content quality", 3, "Summary present", "Add a useful summary.", bool(normalize(summary)))
    add("Content quality", 5, "Factual accuracy", "Verify facts and dates against official sources.", unknown)
    add("Content quality", 4, "Completeness", "Review missing category-specific facts.", unknown)
    add("Content quality", 4, "Original value", "Review useful original explanations.", unknown)
    add("Content quality", 2, "Natural topic coverage", "Review natural topic coverage.", contains(content) if keyword else na, True)
    add("Content quality", 2, "Category functionality or reference", "Check tool instructions, playable video or reference links.", instructions if kind == "tools" else video_ready if kind == "videos" else link_ready)
    add("Structure", 3, "Rendered heading hierarchy", "Inspect rendered headings.", unknown)
    add("Structure", 3, "Readability", "Review language and formatting.", unknown)
    add("Structure", 2, "Accessible tables and lists", "Inspect rendered table and list semantics.", unknown)
    add("Structure", 2, "Related topic tags", "Add relevant tags where useful.", len({tag.lower() for tag in tags if tag}) > 1, True)
    add("URL", 2, "Readable URL slug", "Use a descriptive URL slug.", slug_ready)
    add("URL", 1, "Slug availability", "Verify URL availability.", True if data.get("_saved_canonical") else unknown)
    add("URL", 2, "Rendered canonical", "Verify public canonical and HTTP status.", unknown)
    add("Links", 2, "Related post links", "Link relevant posts where useful.", related, True)
    add("Links", 3, "Reference link present", "Add relevant reference links.", link_ready if reference else na)
    add("Links", 3, "Official source credibility", "Verify source authority and relevance.", unknown if reference else na)
    add("Links", 2, "Link health", "Verify link destinations and responses.", unknown)
    add("Media", 2, "Preview image or tool configured", "Add a relevant preview or configured tool where useful.",
        (tool_ready or image_ready) if kind == "tools" else image_ready if kind == "videos" else True if image_ready else na, True)
    add("Media", 2, "Media accessibility", "Review alt text and captions.", unknown if image_ready or kind == "videos" else na)
    add("Media", 1, "Media performance", "Check media size and loading.", unknown if image_ready or kind == "videos" else na)
    add("Structured data", 4, "Applicable schema rendered", "Inspect public structured data.", unknown)
    add("Structured data", 4, "Schema validity", "Validate applicable schema and required fields.", unknown)
    add("Structured data", 2, "Rich result eligibility", "Verify eligibility and visible content consistency.", unknown)
    add("Credibility", 3, "Freshness and dates", "Verify status, deadlines and update dates.", unknown)
    add("Credibility", 3, "Editorial attribution", "Review author and publisher transparency.", unknown)
    add("Credibility", 2, "Independent publisher clarity", "Review clarity of independent publisher identity.", unknown)
    add("Credibility", 2, "Corrections and update accuracy", "Review changes against authoritative evidence.", unknown)
    add("Languages", 2, "Titles in all three languages", "Complete English, Marathi and Hindi titles.", all(bool(normalize(str(data.get("title_" + lang) or ""))) for lang in ("en", "mr", "hi")))
    add("Languages", 1, "Summaries in all three languages", "Complete English, Marathi and Hindi summaries.", all(bool(normalize(str(data.get("summary_" + lang) or ""))) for lang in ("en", "mr", "hi")))
    add("Languages", 2, "Translation accuracy", "Review translation accuracy and language consistency.", unknown)
    applicable = sum(row["weight"] for row in rows if row["status"] != na)
    possible = sum(row["weight"] for row in rows if row["status"] not in (na, unknown))
    earned = sum(row["weight"] for row in rows if row["status"] == "passed")
    return {"score": (200 * earned + possible) // (2 * possible) if possible else None,
            "coverage": (200 * possible + applicable) // (2 * applicable) if applicable else 0,
            "rows": rows, "language": language if localized else "en",
            "effective_title": title, "effective_description": description,
            "title_source": title_source, "description_source": description_source}


def score_document(kind, data):
    return audit_document(kind, data)["score"]


def saved_post_payload(post):
    from .serializers import PostWriteSerializer

    serializer = PostWriteSerializer(post)
    needed = {"slug", "meta_keywords", "featured_image_url", "important_links", DETAILS.get(post.category.slug, ("", ""))[0]}
    needed.update(f"{field}_{lang}" for field in ("title", "summary", "body", "meta_title", "meta_description") for lang in ("en", "mr", "hi"))
    for field in list(serializer.fields):
        if field not in needed:
            serializer.fields.pop(field)
    payload = dict(serializer.data)
    payload["related_posts"] = bool(post.outgoing_relations.all())
    payload["_saved_canonical"] = True
    return payload


def revision_seo_payload(post, pending=None):
    data = saved_post_payload(post)
    if pending:
        data.update(pending.payload)
        data["_saved_canonical"] = data.get("slug") == post.slug
    return data


def enrich_post_rows(rows, *, working=False):
    """Read cached scores in a batch; populate missing saved revisions with bounded prefetches."""
    pending_ids = [row["id"] for row in rows if row.get("has_unpublished_changes", True)] if working else []
    pending = latest_pending_rows(pending_ids) if pending_ids else {}
    def key(row):
        stamp = row["updated_at"]
        if isinstance(stamp, str):
            stamp = parse_datetime(stamp)
        revision = stamp.timestamp() if stamp else ""
        draft = pending.get(row["id"])
        draft_key = f"{draft.pk}:{draft.updated_at.isoformat()}" if draft else ""
        return "post-table-seo-v5:" + sha256(f"{row['id']}:{revision}:{draft_key}".encode()).hexdigest()

    keys = {row["id"]: key(row) for row in rows}
    if not keys:
        return
    scores = cache.get_many(keys.values())
    missing = [pk for pk, key in keys.items() if key not in scores]
    if missing:
        posts = Post.objects.filter(pk__in=missing).select_related("category", *[v[0] for v in DETAILS.values()]).prefetch_related(
            "important_links", "outgoing_relations",
            "job_details__vacancy_breakdowns", "job_details__posts__educations", "job_details__posts__fees",
            "examination_details__groups__subjects", "examination_details__fees",
        )
        # Relation existence is sufficient for the checklist; don't serialize related post details.
        new_scores = {}
        for post in posts:
            new_scores[keys[post.pk]] = score_document(post.category.slug, revision_seo_payload(post, pending.get(post.pk)))
        cache.set_many(new_scores, timeout=86400)
        scores.update(new_scores)
    for row in rows:
        row["seo_score"] = scores.get(keys[row["id"]])
        draft = pending.get(row["id"])
        if draft and "has_unpublished_changes" in row:
            row["has_unpublished_changes"] = True
            row["latest_version_updated_at"] = draft.updated_at
            row["latest_version_number"] = draft.version_number
            row["working_version"] = f"{draft.content_major}.{draft.content_minor:02d}"
            for field in ("title_en", "title_mr"):
                row[field] = draft.payload.get(field, row.get(field))
        row["author_label"] = row.get("author_label") or "Unknown"
