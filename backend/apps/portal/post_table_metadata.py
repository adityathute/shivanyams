"""Saved-content English SEO checklist and compact cached table metadata.

Mirrors the verified weighted advisory checks in PostEditor (not a ranking signal).
Never serializes pending admin revisions or exposes source content to table clients.
"""
import re
import unicodedata
from hashlib import sha256
from urllib.parse import parse_qs, urlsplit

from django.core.cache import cache
from django.utils.dateparse import parse_datetime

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


def score_document(kind, data):
    def first(*keys):
        return next((data[key].strip() for key in keys if isinstance(data.get(key), str) and data[key].strip()), "")

    detail_key, field_names = DETAILS.get(kind, ("", ""))
    details = data.get(detail_key) or {}
    title = re.sub(r"\s*\|\s*SHIVANYAMS\s*$", "", first("meta_title_en", "title_en", "title_mr", "title_hi"), flags=re.IGNORECASE)
    description = first("meta_description_en", "summary_en", "summary_mr", "summary_hi")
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
    # Only verified applicable checks contribute to the editor's provisional score.
    related = bool(data.get("related_posts"))
    summary = " ".join(str(data.get("summary_" + lang) or "") for lang in ("en", "mr", "hi"))
    checks = [
        (3, bool(normalize(title))),
        (1, 30 <= len(title) <= 60),
        (3, bool(normalize(description))),
        (1, 120 <= len(description) <= 160),
        (2, bool(keyword)),
        (5, content_ready),
        (3, bool(normalize(summary))),
        (2, instructions if kind == "tools" else video_ready if kind == "videos" else link_ready),
        (2, len({tag.lower() for tag in tags if tag}) > 1),
        (2, slug_ready),
        (2, related),
        (2, (tool_ready or image_ready) if kind == "tools" else image_ready),
        (2, all(bool(normalize(str(data.get("title_" + lang) or ""))) for lang in ("en", "mr", "hi"))),
        (1, all(bool(normalize(str(data.get("summary_" + lang) or ""))) for lang in ("en", "mr", "hi"))),
    ]
    # Slug availability is unverified for arbitrary submission documents.
    # A saved post's own canonical slug is known to be reserved.
    if data.get("_saved_canonical"):
        checks.append((1, True))
    if keyword:
        checks.extend(((1, contains(title)), (1, contains(description)), (2, contains(content))))
    if kind not in ("tools", "videos"):
        checks.append((3, link_ready))
    possible = sum(weight for weight, _ in checks)
    earned = sum(weight for weight, passed in checks if passed)
    return (200 * earned + possible) // (2 * possible) if possible else 0


def enrich_post_rows(rows):
    """Read cached scores in a batch; populate missing saved revisions with bounded prefetches."""
    def key(row):
        stamp = row["updated_at"]
        if isinstance(stamp, str):
            stamp = parse_datetime(stamp)
        revision = stamp.timestamp() if stamp else ""
        return "post-table-seo-v2:" + sha256(f"{row['id']}:{revision}".encode()).hexdigest()

    keys = {row["id"]: key(row) for row in rows}
    if not keys:
        return
    scores = cache.get_many(keys.values())
    missing = [pk for pk, key in keys.items() if key not in scores]
    if missing:
        from .serializers import PostWriteSerializer

        posts = Post.objects.filter(pk__in=missing).select_related("category", *[v[0] for v in DETAILS.values()]).prefetch_related(
            "important_links", "outgoing_relations",
            "job_details__vacancy_breakdowns", "job_details__posts__educations", "job_details__posts__fees",
            "examination_details__groups__subjects", "examination_details__fees",
        )
        # Relation existence is sufficient for the checklist; don't serialize related post details.
        new_scores = {}
        for post in posts:
            serializer = PostWriteSerializer(post)
            needed = {"slug", "meta_keywords", "featured_image_url", "important_links", DETAILS.get(post.category.slug, ("", ""))[0]}
            needed.update(f"{field}_{lang}" for field in ("title", "summary", "body", "meta_title", "meta_description") for lang in ("en", "mr", "hi"))
            for field in list(serializer.fields):
                if field not in needed:
                    serializer.fields.pop(field)
            payload = dict(serializer.data)
            payload["related_posts"] = bool(post.outgoing_relations.all())
            payload["_saved_canonical"] = True
            new_scores[keys[post.pk]] = score_document(post.category.slug, payload)
        cache.set_many(new_scores, timeout=86400)
        scores.update(new_scores)
    for row in rows:
        row["seo_score"] = scores.get(keys[row["id"]])
        row["author_label"] = row.get("author_label") or "Unknown"
