# File Location: shivanyams/backend/apps/portal/post_transfer.py
# Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
# Repository Commit: 1edf07f0d0991db8f098482c5e1c72851308b8a1
# Cleanup Status: Cleanup Pending
# Cleanup Info: Serializer-derived import contract; administrator-only draft creation and export; duplicate slug and saved-content checks with reviewable similarity warnings. UI/CSS: 0. Runtime pending. Removed unused slugify import; contract and validation unchanged. UI/SDK/CSS: 0. Import ordering only; application body unchanged. UI/SDK/CSS: 0. Ruff and Django verification pending. D5: preserve three administrator-only DRF permission lists with targeted RUF012 annotations. UI/SDK/custom/CSS: 0. Runtime pending. F: Use explicit regex flag and tuple suffix check; URL and markup validation unchanged. UI/SDK/custom/CSS: 0. Local verification pending.
import json
import re
from difflib import SequenceMatcher
from hashlib import sha256
from io import BytesIO
from urllib.parse import urlsplit
from zipfile import ZIP_DEFLATED, BadZipFile, ZipFile

from django.core.serializers.json import DjangoJSONEncoder
from django.db import IntegrityError, transaction
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework import serializers, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .admin_identity import verified_author_name
from .import_run_progress import import_progress_response, start_import_progress
from .content_versions import baseline, save_draft
from .models import Category, Post
from .permissions import IsPortalAdmin
from .serializers import DETAIL_SERIALIZERS, PostWriteSerializer

VERSION = "1.0"
CATEGORIES = dict(zip(
    ("jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools"),
    DETAIL_SERIALIZERS,
))
MAX_BYTES = 2 * 1024 * 1024
MAX_ADMIN_IMPORT_POSTS = 1000
MAX_STAFF_IMPORT_POSTS = 100
MAX_IMPORT_BATCH_BYTES = 20 * MAX_BYTES
MAX_ROWS = 500
# Separate export ceiling; do not relax nested import/schema validation.
MAX_BULK_EXPORT_POSTS = 2000
TRANSLATION = {"type": "object", "properties": {key: {"type": "string"} for key in ("en", "mr", "hi")}, "additionalProperties": False}
RELATION = {"type": "object", "additionalProperties": False, "required": ["category", "slug", "relation_type"], "properties": {
    "category": {"enum": list(CATEGORIES)}, "slug": {"type": "string"},
    "relation_type": {"enum": ["suggested", "related", "job", "examination", "admit_card", "result", "video", "tool", "guide", "scheme"]},
    "sort_order": {"type": "integer", "minimum": 0, "maximum": 32767},
}}
JSON_SCHEMAS = {
    "meta_keywords": {"type": "array", "items": {"type": "string"}, "maxItems": 100},
    "available_languages": {"type": "array", "items": {"enum": ["en", "mr", "hi"]}},
    "month_years": {"type": "array", "items": {"type": "object", "additionalProperties": False, "required": ["month", "year"], "properties": {"month": {"type": "integer", "minimum": 1, "maximum": 12}, "year": {"type": "integer", "minimum": 1, "maximum": 9999}}}},
    "configuration": {"type": "object", "additionalProperties": False, "properties": {
        "display_mode": {"enum": ["page", "both"]},
        "instructions": {"type": "object", "additionalProperties": False, "properties": {
            "steps": {"type": "array", "items": {"type": "object", "additionalProperties": False, "required": ["title", "description"], "properties": {"title": TRANSLATION, "description": TRANSLATION}}},
            "guidelines": {"type": "array", "items": TRANSLATION}, "note": TRANSLATION,
        }},
    }},
}


def field_schema(field, name=""):
    if name == "related_posts":
        return {"type": "array", "items": RELATION, "maxItems": MAX_ROWS}
    if isinstance(field, serializers.ListSerializer):
        result = {"type": "array", "items": field_schema(field.child), "maxItems": min(field.max_length or MAX_ROWS, MAX_ROWS)}
    elif isinstance(field, serializers.BaseSerializer):
        props = {key: field_schema(child, key) for key, child in field.fields.items() if not child.read_only}
        result = {"type": "object", "properties": props, "additionalProperties": False}
        required = [key for key, child in field.fields.items() if not child.read_only and child.required]
        if required:
            result["required"] = required
    elif isinstance(field, serializers.JSONField):
        result = JSON_SCHEMAS.get(name, {"type": "object"})
    elif isinstance(field, serializers.ListField):
        result = {"type": "array", "items": field_schema(field.child), "maxItems": min(field.max_length or MAX_ROWS, MAX_ROWS)}
    elif isinstance(field, serializers.ChoiceField):
        choices = list(field.choices)
        if field.allow_blank and "" not in choices:
            choices.append("")
        result = {"enum": choices}
    elif isinstance(field, serializers.BooleanField):
        result = {"type": "boolean"}
    elif isinstance(field, serializers.IntegerField):
        result = {"type": "integer"}
    elif isinstance(field, (serializers.FloatField, serializers.DecimalField)):
        result = {"type": ["number", "string"]} if isinstance(field, serializers.DecimalField) else {"type": "number"}
    else:
        result = {"type": "string"}
        if isinstance(field, serializers.DateField):
            result["format"] = "date"
        elif isinstance(field, serializers.TimeField):
            result["format"] = "time"
        elif isinstance(field, serializers.URLField):
            result["format"] = "uri"
    result = dict(result)
    if result.get("type") == "string":
        if getattr(field, "max_length", None) is not None:
            result["maxLength"] = field.max_length
        if getattr(field, "min_length", None) is not None:
            result["minLength"] = field.min_length
        if isinstance(field, serializers.SlugField):
            result["pattern"] = r"^[a-zA-Z0-9_-]*$" if field.allow_blank else r"^[a-zA-Z0-9_-]+$"
        if getattr(field, "allow_blank", False) and "format" in result:
            result["description"] = "Empty string is allowed; otherwise use the specified format."
    if result.get("type") in ("integer", "number"):
        for attr, keyword in (("min_value", "minimum"), ("max_value", "maximum")):
            bound = getattr(field, attr, None)
            if bound is not None:
                result[keyword] = bound
    if isinstance(field, serializers.DecimalField):
        result["description"] = f"Decimal value with at most {field.max_digits} digits and {field.decimal_places} decimal places; use a number or numeric string."
    if getattr(field, "help_text", None):
        result.setdefault("description", str(field.help_text))
    if getattr(field, "allow_null", False):
        result = {"anyOf": [result, {"type": "null"}]}
    return result


def contract(kind):
    if kind not in CATEGORIES:
        raise ValidationError({"category": "Unsupported category."})
    schema = field_schema(PostWriteSerializer())
    schema["properties"] = {key: value for key, value in schema["properties"].items() if key not in DETAIL_SERIALIZERS or key == CATEGORIES[kind]}
    schema["required"] = ["title_en", "slug"]
    schema["properties"]["title_en"]["minLength"] = 1
    schema["properties"]["slug"]["minLength"] = 1
    schema["properties"]["related_posts"]["description"] = "Existing published targets by category and slug; no self-links, duplicate relationships, more than eight suggested posts or multiple workflow parents."
    schema["properties"]["important_dates"]["description"] = "Structured dates: use only the fields appropriate to date_format. See AI-INSTRUCTIONS.md for the cross-field rules."
    schema["properties"][CATEGORIES[kind]]["description"] = CATEGORY_INSTRUCTIONS[kind]
    return {"$schema": "https://json-schema.org/draft/2020-12/schema", "title": f"ShivanyaMS {kind} import contract", "description": "Serializer-derived draft import contract; server semantic validation remains authoritative.", "type": "object", "additionalProperties": False,
            "required": ["schema_version", "category", "post"], "properties": {
                "schema_version": {"const": VERSION}, "category": {"const": kind}, "post": schema}}


def example_value(schema):
    if "anyOf" in schema:
        return None
    if "enum" in schema:
        return schema["enum"][0]
    kind = schema.get("type")
    if kind == "object":
        return {key: example_value(value) for key, value in schema.get("properties", {}).items() if key in schema.get("required", [])}
    if kind == "array":
        return []
    if kind == "boolean":
        return False
    if kind == "integer" or kind == "number":
        return 0
    return ""


def template(kind):
    """Minimal non-destructive starter; use the schema for the complete inventory."""
    contract(kind)  # validate category
    post = {
        "title_en": "Replace with verified English title",
        "slug": "replace-with-unique-slug",
        "title_mr": "", "title_hi": "",
        "summary_en": "", "summary_mr": "", "summary_hi": "",
        "body_en": "", "body_mr": "", "body_hi": "",
        "meta_title_en": "", "meta_title_mr": "", "meta_title_hi": "",
        "meta_description_en": "", "meta_description_mr": "", "meta_description_hi": "",
        "default_language": "en",
        CATEGORIES[kind]: {},
    }
    if kind == "videos":
        post["video_details"]["upload_date"] = None
        post["video_details"]["upload_datetime"] = ""
    return {"schema_version": VERSION, "category": kind, "post": post}


def inspect_value(value, schema, path="file"):
    """Reject unknown fields and unsafe strings before DRF semantic validation."""
    if "anyOf" in schema:
        if value is None:
            return
        return inspect_value(value, schema["anyOf"][0], path)
    if "const" in schema and value != schema["const"]:
        raise ValidationError({path: "Unsupported value."})
    if "enum" in schema and value not in schema["enum"]:
        raise ValidationError({path: "Invalid option."})
    kind = schema.get("type")
    matches = {"object": isinstance(value, dict), "array": isinstance(value, list),
               "string": isinstance(value, str), "boolean": type(value) is bool,
               "integer": type(value) is int, "number": type(value) in (int, float), "null": value is None}
    if kind and not any(matches.get(k, False) for k in (kind if isinstance(kind, list) else [kind])):
        raise ValidationError({path: "Incorrect JSON value type."})
    if isinstance(value, dict):
        props = schema.get("properties", {})
        if schema.get("additionalProperties") is False and set(value) - set(props):
            raise ValidationError({path: "Unsupported fields: " + ", ".join(sorted(set(value) - set(props)))})
        if set(schema.get("required", [])) - set(value):
            raise ValidationError({path: "Missing required fields: " + ", ".join(sorted(set(schema["required"]) - set(value)))})
        for key, item in value.items():
            if key in ("__proto__", "prototype", "constructor"):
                raise ValidationError({path: "Unsafe property."})
            inspect_value(item, props.get(key, {}), path + "." + key)
    elif isinstance(value, list):
        if len(value) > schema.get("maxItems", MAX_ROWS):
            raise ValidationError({path: "Too many items."})
        for index, item in enumerate(value):
            inspect_value(item, schema.get("items", {}), f"{path}[{index}]")
    elif isinstance(value, str):
        if re.search(r"<\s*/?\s*[a-zA-Z!]|(?:javascript|vbscript)\s*:", value, re.IGNORECASE):
            raise ValidationError({path: "Use plain text and safe web links, not executable markup."})
        if value and (schema.get("format") == "uri" or path.endswith(("_url", ".url", ".official_website"))):
            try:
                url = urlsplit(value)
                if url.scheme not in ("http", "https") or not url.hostname or url.username or url.password:
                    raise ValueError()
            except ValueError:
                raise ValidationError({path: "Use a valid HTTP(S) URL."})


def limit_structure(value, depth=0):
    if depth > 20:
        raise ValidationError({"file": "JSON nesting is too deep."})
    if isinstance(value, dict):
        if len(value) > 500:
            raise ValidationError({"file": "Too many object fields."})
        for child in value.values():
            limit_structure(child, depth + 1)
    elif isinstance(value, list):
        if len(value) > MAX_ROWS:
            raise ValidationError({"file": "Too many rows."})
        for child in value:
            limit_structure(child, depth + 1)


def normalized(value):
    return " ".join(re.findall(r"[^\W_]+", str(value or "").casefold()))


def duplicate_matches(category, payload):
    """Compare saved content within its category; slug uniqueness is global."""
    slug = normalized(payload.get("slug"))
    title = normalized(payload.get("title_en"))
    body = normalized(payload.get("body_en"))
    summary = normalized(payload.get("summary_en"))
    job = payload.get("job_details") or {}
    advertisement = normalized(job.get("advertisement_no"))
    department = normalized(job.get("department"))
    matches = []
    for post in Post.objects.filter(category=category).select_related("job_details").only(
        "id", "slug", "title_en", "body_en", "summary_en", "status", "category_id",
        "job_details__advertisement_no", "job_details__department",
    ).iterator(chunk_size=200):
        reasons = []
        existing_title = normalized(post.title_en)
        same_title = bool(title and title == existing_title)
        same_body = len(body) >= 40 and body == normalized(post.body_en)
        same_summary = len(summary) >= 40 and summary == normalized(post.summary_en)
        exact = same_body and (same_title or same_summary)
        if exact:
            reasons.append("Matching full content")
        if same_title:
            reasons.append("Same English title")
        elif title and existing_title and SequenceMatcher(None, title, existing_title, autojunk=False).ratio() >= 0.85:
            reasons.append("Similar English title")
        if same_body and not exact:
            reasons.append("Matching full description")
        if same_summary:
            reasons.append("Matching summary")
        existing_slug = normalized(post.slug)
        if slug and existing_slug and SequenceMatcher(None, slug, existing_slug, autojunk=False).ratio() >= 0.85:
            reasons.append("Similar slug")
        details = getattr(post, "job_details", None)
        if advertisement and details and advertisement == normalized(details.advertisement_no):
            reasons.append("Same advertisement number and department" if department and department == normalized(details.department) else "Same advertisement number")
        if reasons:
            matches.append({"title": post.title_en, "slug": post.slug, "category": category.slug,
                            "status": post.status, "reasons": reasons, "blocking": exact})
    matches.sort(key=lambda row: (row["blocking"], len(row["reasons"])), reverse=True)
    return matches


def check_duplicate_slug(payload):
    existing = Post.objects.filter(slug__iexact=payload["slug"].strip()).select_related("category").first()
    if existing:
        raise ValidationError({"slug": ["This slug already exists."], "matches": [{
            "title": existing.title_en, "slug": existing.slug, "category": existing.category.slug,
            "status": existing.status, "reasons": ["Exact slug match"],
        }]})


def prepare(request, data=None, mode="create", batch_ids=None, *, include_pending=True):
    data = request.data if data is None else data
    limit_structure(data)
    if len(json.dumps(data, ensure_ascii=False).encode("utf-8")) > MAX_BYTES:
        raise ValidationError({"file": "Maximum file size is 2 MB."})
    if not isinstance(data, dict) or not isinstance(data.get("category"), str):
        raise ValidationError({"file": "Expected a SHIVANYAMS JSON object."})
    kind = data["category"]
    data = {key: value for key, value in data.items() if key != "_reports"}
    inspect_value(data, contract(kind))
    category = get_object_or_404(Category, slug=kind, is_active=True)
    payload = dict(data["post"])
    if not payload["title_en"].strip() or not payload["slug"].strip():
        raise ValidationError({"title_en": "English title and unique slug are required."})
    target_id = request.query_params.get("target_id")
    if target_id:
        if mode != "update" or not target_id.isdecimal():
            raise ValidationError({"file": "Invalid update target."})
        existing = get_object_or_404(Post.objects.select_for_update(), pk=int(target_id), category=category)
        if Post.objects.filter(slug__iexact=payload["slug"]).exclude(pk=existing.pk).exists():
            check_duplicate_slug(payload)
    else:
        existing = Post.objects.select_for_update().filter(slug__iexact=payload["slug"]).first()
    if existing and (mode == "create" or existing.category_id != category.pk):
        check_duplicate_slug(payload)
    if mode == "update" and not existing:
        raise ValidationError({"slug": "Existing post not found."})
    relations = []
    for item in payload.get("related_posts", []):
        target = Post.objects.filter(category__slug=item["category"], slug=item["slug"], is_active=True, category__is_active=True).first()
        if not target or not ((target.status == Post.Status.PUBLISHED and target.published_at) or target.pk in (batch_ids or set())):
            raise ValidationError({"related_posts": "Active published or earlier batch target not found: " + item["slug"]})
        relations.append({"target_post_id": target.pk, "relation_type": item["relation_type"], "sort_order": item.get("sort_order", 0)})
    if "related_posts" in payload:
        payload["related_posts"] = relations
    if existing:
        baseline = dict(PostWriteSerializer(existing).data)
        published_number = max(existing.versions.filter(is_published=True).values_list("version_number", flat=True), default=0)
        pending = existing.versions.filter(is_published=False, version_number__gt=published_number).order_by("-version_number").first()
        if include_pending and pending:
            baseline.update(pending.payload)
        baseline.update(payload)
        payload = baseline
    # Read snapshots include null reverse relations for unrelated categories.
    # Keep only the detail object supported by this import category.
    for detail_key in DETAIL_SERIALIZERS:
        if detail_key != CATEGORIES[kind] or payload.get(detail_key) is None:
            payload.pop(detail_key, None)
    writer = PostWriteSerializer(instance=existing, data=payload, context={"request": request, "batch_draft_ids": batch_ids or set()})
    writer.is_valid(raise_exception=True)
    return category, writer, payload


def save_import(request, category, writer, payload):
    actor = str(request.user.id)
    post = writer.instance
    if post is None:
        post = writer.save(category=category, owner_auth_id=actor, author_label=verified_author_name(request.user, "Admin"), status=Post.Status.DRAFT, published_at=None, published_by_auth_id="")
        snapshot = PostWriteSerializer(post).data
    elif post.status != Post.Status.PUBLISHED or not post.published_at:
        post = writer.save()
        snapshot = PostWriteSerializer(post).data
    else:
        snapshot = payload
        baseline(post, PostWriteSerializer(post).data, actor)
    save_draft(post, snapshot, actor)
    return post


def project(value, schema):
    """Export only importable fields, preserving nested content and guide section IDs."""
    if "anyOf" in schema:
        return None if value is None else project(value, schema["anyOf"][0])
    if isinstance(value, dict) and "properties" in schema:
        return {key: project(value[key], spec) for key, spec in schema["properties"].items() if key in value}
    if isinstance(value, list) and "items" in schema:
        return [project(item, schema["items"]) for item in value]
    return value


class PostTransferContract(APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def get(self, request, kind):
        return import_contract_response(request, kind)


CATEGORY_INSTRUCTIONS = {
    "jobs": """Use job_details. Verify advertisement number, department, vacancies, qualifications, fees, selection process, application mode and deadline from the official notification.
Use unique post_number values. Keep unknown vacancies null; do not substitute zero. Supply a total only when confirmed. Avoid duplicate fee categories inside a post.
For post-specific age data, select age_criteria_type explicitly: age_range requires both ages; minimum_only requires minimum and no maximum; maximum_only requires maximum and no minimum; dob_range requires actual DOB bounds instead of numeric ages; text_only requires a translated age note and no numeric ages. When age is shared, omit unused post-specific age fields instead of repeating them. Use the exact enum values in the schema. Do not invent age reference dates or relaxations.""",
    "schemes": """Use scheme_details. Verify government level, scheme category, beneficiaries, eligibility, benefit amount and frequency, application mode, required documents and official application channel. Use scheme_status only when confirmed; omit unknown application dates. Each benefit_rows item needs a name and value in at least one language. Do not duplicate the structured document list in narrative fields.""",
    "exams": """Use examination_details. Verify exam name, authority, academic year, stage, mode, status, eligibility, dates, syllabus, groups, subjects, marks and fees. Every group, subject and fee row needs a name in at least one language. Marks and fee amounts are numeric or decimal strings; unknown values are null, not descriptive text. Use confirmed exam dates separately from application deadlines.""",
    "admit-cards": """Use admit_card_details. Verify issuing authority, examination name, stage, release date, examination date, official download/login link, required credentials and download instructions. Do not claim release without official evidence. Include revised exam schedules as structured important_dates. Link the correct existing parent examination or recruitment where applicable.""",
    "results": """Use result_details. Select the exact result_type for written result, final result, merit list, cut-off, answer key or scorecard. Verify issuing authority, stage, result date, exam date, direct official links and required credentials. Do not label an anticipated result as declared. Link only the appropriate verified existing parent.""",
    "guides": """Use article_guide_details. Include official source name and URL, accurate application steps, fees, eligibility and documents where applicable. Sections: unique id (letters, digits, underscore or hyphen; 1–64 characters), exact type, maximum 40 sections. Text/info/tips/warning require body text in at least one language. Steps/bullets/checklist need a nonempty items array with a title or body per item. Troubleshooting needs both problem title and solution body per item. Image requires exactly one item; gallery requires one or more. Each image needs an HTTPS image_url and accessible title. Table/comparison require columns and rows with matching cell counts, at least one body value, maximum 8 columns and 50 rows. Maximum 50 items per section. Titles up to 240 characters; bodies up to 12000 characters. Do not create empty sections or duplicate required_documents.""",
    "videos": """Use video_details. Verify provider, playable video URL, optional embed and thumbnail URLs, duration in integer seconds, available_languages using en/mr/hi, and original upload_date. Never substitute today's date or portal publication date for the original upload date. Unknown dates are null or omitted; future upload dates are invalid. Use upload_datetime only when the provider's original ISO 8601 timestamp and timezone are verified; otherwise leave it blank. Never fabricate a time.""",
    "tools": """Use tool_details. Only registered tool_key implementations are accepted: age, passport-photo, signature, image-compressor, image-converter, image-resizer, passport-sheet, background-remover, document-scanner, image-to-pdf, qr-code, pdf-compressor, pdf-resizer, pdf-unlock, pdf-protect, pdf-merge, pdf-split, pdf-rotate, pdf-remove-pages, pdf-organizer, document-generator. Age requires calculator; passport-photo, signature, passport-sheet, qr-code and document-generator require generator; remaining listed keys require converter. configuration.display_mode is page or both. configuration.instructions contains steps (each with title and description translation objects), guidelines (translation objects), and note (translation object). Translation keys are en, mr, hi. Do not use instructions_en inside configuration or add unregistered implementations.""",
}


def import_instructions(kind):
    from .ai_content_instructions import QUALITY_INSTRUCTIONS
    return (
        f"# SHIVANYAMS import kit — {kind}\n\n"
        "Read AdSense readiness and combined and individual SEO/content audit reports when supplied. Verify issues independently and remove _reports from corrected import JSON. Never invent scores.\n\n"
        "## Compatibility\n"
        "Keep schema_version as 1.0. This kit is generated from the current server serializers. "
        "The template is a minimal starter, not verified content. Replace all placeholders; add relevant fields from the schema. For updates, start with the actual exported post rather than the starter. "
        "Use the schema to discover all optional fields and exact enums. Server validation also enforces cross-field rules.\n\n"
        "## Research and content\n"
        "Verify every fact against official sources. Check the existing website for duplicates and corrections. "
        "Write complete English, Marathi and Hindi titles, summaries, bodies and relevant nested translations. "
        "Use natural language, plain text, verified HTTP(S) links and no executable markup. "
        "Do not invent dates, vacancies, fees, eligibility, documents or links. Keep unknown values omitted or null only where allowed.\n\n"
        "## Common validation\n"
        "- Follow every maxLength, numeric bound and enum in json-schema.json. Meta descriptions must not exceed 320 characters per language.\n"
        "- Use a unique slug; retain the original category and slug for updates. Do not include database IDs (except guide section IDs), status, ownership or analytics.\n"
        "- Dates: YYYY-MM-DD; times: HH:MM or HH:MM:SS. End dates cannot precede start dates. Use the matching date_format fields; revised_with_time needs old/new dates and times. Do not invent exact dates from month-only announcements.\n"
        "- Use meta_keywords as an array of strings, focus keyword first; avoid duplicate keywords, document rows, fee categories and links.\n"
        "- Related posts use category, slug, relation_type and sort_order. Use verified active published targets, no self-links or duplicate relationships, at most eight suggested posts and one workflow parent.\n"
        "- Omitted fields retain existing values on an update where supported; explicit empty lists can remove saved rows. Review removals before confirming.\n"
        "- Inside the editor upload one JSON object (2 MB maximum); outside the editor administrators can import up to 1,000 JSON posts in JSON files or one ZIP (40 MiB total maximum); staff can import up to 100 posts under the same size limit. The resource kit itself is not an uploadable post archive.\n"
        "- Import saves drafts only. Staff must have assigned category access and appropriate permissions; administrator approval is required for staff publication.\n\n"
        f"## Category-specific rules\n{CATEGORY_INSTRUCTIONS[kind]}\n\n"
        "## AI handoff: read all supplied files before generating content\n\nThe operator may attach this kit, a full-project CSV or publishing tracker, a ZIP of existing post JSON exports, official notices/PDFs, and correction requests. Read the entire relevant set before selecting a post. Do not assume files exist when they are not attached. If an archive cannot be opened, report that limitation and do not claim duplicate checking is complete.\n\n| Input | How to use |\n| --- | --- |\n| AI-INSTRUCTIONS.md | Workflow, editorial standards and cross-field rules |\n| category-template.json | Minimal new-post starter, never factual evidence |\n| json-schema.json | Exact category, permitted fields, types and limits |\n| CSV / tracker | Inventory of existing posts, statuses, deadlines, URLs and review state when present |\n| Existing posts ZIP | Full saved content and related-post references; use the exact existing document for updates |\n| Official notifications / official website | Factual authority; verify issue date, corrigenda and current status |\n\nCSV and JSON exports are snapshots, not proof that an item is currently live or accurate. Reconcile rows by exact category + slug and, when available, ID. Check every category for the same event; an exam, admit card and result may be separate legitimate linked posts. Never include CSV-only IDs, status, analytics, account details or private workflow fields in import JSON. Do not expose private drafts or personal information to another operator. If a staff export is scoped or incomplete, acknowledge that duplicate checking is limited. Never request administrator access to bypass it.\n\n## Editorial decision workflow\n\n1. Inventory existing records across all supplied categories; compare category, slug, normalized titles in all languages, advertisement/notice number, authority, event/stage, academic year and official URLs. Check prior generated output in this batch too.\n2. Verify official sources first, including amendments, extensions, cancellations, revised dates and result notices. Distinguish publication date from event date. Prefer official PDFs and official application portals over aggregators. If an official source is unavailable, mark the item for review; do not fabricate a ready-to-publish document.\n3. Classify as NEW, UPDATE, UNCHANGED, or NEEDS REVIEW. For UPDATE, use the existing category and exact slug and preserve unaffected content and relationships. Do not create a second post just because dates changed. For UNCHANGED, produce no import document. For NEEDS REVIEW, explain the missing evidence separately.\n4. Prepare one complete post at a time unless a batch is explicitly requested. Work only in requested/assigned categories. Do not generate Tools or Videos unless explicitly requested. For multiple posts, provide a separate JSON per post inside one upload ZIP, not a ZIP of schema or instruction files. Preserve stable guide section IDs on updates.\n5. Validate the complete output against the downloaded category schema and semantic rules. Never hide validation errors by dropping required factual data, making up values, or changing permissions. If the user shares errors, fix the named paths, retain correct existing information, and revalidate the entire document.\n\n## Existing post updates and versions\n\nUse the exported existing post as the base, not a blank template. Preserve slug, category, translated fields, official links, dates, documents, related posts, and nested rows that are still correct. Explicitly replace changed lists in full: a list is not a patch to individual items. Do not use empty arrays or empty strings as placeholders in an update. Preserve values not contradicted by current evidence. When merging, ensure no obsolete deadline survives in a summary, body, SEO description, date row or link label in any language. Do not assign version numbers, workflow status, publication dates or authorship. The application handles drafts, revisions and approvals. Staff may only work within their grants; approval and publication remain administrator operations.\n\n## Structured dates: exact payload rules\n\n- single / tentative: date required; optional time; omit range, month and revised fields.\n- range: start_date and end_date required, chronological order; omit unrelated date fields.\n- month_year: use month_years as nonempty array of objects with integer month 1–12 and year 1–9999 (legacy month + year also supported). Never invent an exact day.\n- revised: old_date and new_date required, no old_time/new_time.\n- revised_with_time: old_date and new_date required; include old_time and new_time only when officially confirmed. Never invent times.\n- announced_later: no dates, times, month/year or month_years values. Describe unknown schedule in translated descriptions.\n- Each row requires label_en; translate label_mr, label_hi and descriptions. Use a valid date_type. Keep sort_order integer. Use null only for nullable fields, and omit unused optional fields.\n\n## Content and SEO quality\n\nTranslate facts faithfully into English, Marathi and Hindi, without changing numbers, dates or eligibility. Preserve official names and acronyms when translation would be misleading. Use concise distinct meta titles and descriptions within the schema limits, relevant keywords with the main topic first, and a stable readable slug. Avoid clickbait, unsupported claims, keyword stuffing, duplicate text, excessive emojis and copied notification prose. Separate required documents, application steps, dates, fees and official links into their intended structured fields. Do not repeat the same document in narrative and structured lists unless needed for explanation. Verify that every related-post slug exists in the supplied inventory and is an active published target; if status is unknown, leave the relation out pending confirmation.\n\n## Final response to the operator\n\nIf requested to deliver a JSON post, provide valid JSON only in the file, without Markdown fences or report fields. Keep any separate review summary outside the import document: category, NEW/UPDATE/UNCHANGED/NEEDS REVIEW, existing slug if applicable, verified official sources, changes made, and checks actually performed. Never claim server validation passed unless the application's Validate File action actually succeeded. The resource ZIP is not the import ZIP. Do not include AI-INSTRUCTIONS.md, schema or template in a post-upload archive.\n\n"
        "## Final checklist\n"
        "Check official sources, duplicates, translations, length limits, numeric types, dates, nested rows and relationships. "
        "Return valid JSON only, without Markdown fences or explanatory text. Run Validate File before importing.\n"
    ) + "\n\n" + QUALITY_INSTRUCTIONS


def universal_instructions():
    from .ai_content_instructions import QUALITY_INSTRUCTIONS
    return """# ShivanyaMS universal AI content kit

Read AdSense readiness and combined and individual SEO/content audit reports first when supplied. Prioritize factual errors, low-value content, missing sources and translations. Reports are advisory; verify facts independently. Never modify scores. Remove _reports and report files from corrected import JSON.

Upload this entire resource ZIP and the latest authorized export ZIP of all active published posts across all eight categories to your AI assistant. Include official notices, PDFs, corrigenda and any publishing tracker. If the full published export is missing, ask the operator to supply it before claiming comprehensive duplicate or relationship checks. Staff must use only authorized exports; never share private drafts, account data or audit records.

Read the category-specific AI-INSTRUCTIONS.md, json-schema.json and category-template.json in the appropriate category folder. The schema is generated from the current writable serializers; templates are minimal starters, not factual examples. FIELD-REFERENCE.json enumerates the category contracts including optional nested fields. Review every relevant field, including types, nullability, enum choices, limits, translations, SEO, dates, documents, links and category details. Do not populate irrelevant fields or fabricate values merely to fill a template. Server semantic validation remains authoritative.

## Research and relationships
Inventory all supplied published posts by category and exact slug, authority, advertisement number, examination name, year and stage. Verify official sources and amendments. Decide NEW, UPDATE, UNCHANGED or NEEDS REVIEW. For updates start with the exported original and preserve unaffected fields and relationships. Never create duplicates across batches.
For an examination, find its matching existing recruitment or examination notice; for an admit card or result, find the matching recruitment/examination and other relevant stages. Match the authority, advertisement number, year and stage, not just similar titles. Use only verified active published targets with exact category and slug, the schema's relation_type and integer sort_order. Preserve valid existing relationships, allow at most eight suggested posts and one workflow parent. Do not invent targets or link unrelated jobs. If the parent is missing or ambiguous, report it separately and omit the unverified relation.
Write complete English, Marathi and Hindi content. Keep facts consistent, use structured fields rather than duplicated prose, and verify all dates, fees, eligibility and URLs. Generate one JSON document per post, or an upload ZIP of JSON documents only when requested. Do not include the resource kit in the import archive. Run Validate File before import; never claim server validation succeeded without its result. Category permissions and review workflow remain unchanged.
""" + "\n\n" + QUALITY_INSTRUCTIONS


def import_contract_response(request, kind):
    if request.query_params.get("download") != "zip":
        return Response({"schema": contract(kind), "template": template(kind), "instructions": import_instructions(kind)})
    if kind != "all" and kind not in CATEGORIES:
        raise ValidationError({"category": "Unsupported category."})
    schemas = {category: contract(category) for category in CATEGORIES}
    output = BytesIO()
    with ZipFile(output, "w", compression=ZIP_DEFLATED) as archive:
        archive.writestr("AI-INSTRUCTIONS.md", universal_instructions())
        archive.writestr("FIELD-REFERENCE.json", json.dumps(schemas, cls=DjangoJSONEncoder, ensure_ascii=False, indent=2))
        for category, schema in schemas.items():
            archive.writestr(f"{category}/category-template.json", json.dumps(template(category), cls=DjangoJSONEncoder, ensure_ascii=False, indent=2))
            archive.writestr(f"{category}/json-schema.json", json.dumps(schema, cls=DjangoJSONEncoder, ensure_ascii=False, indent=2))
            archive.writestr(f"{category}/AI-INSTRUCTIONS.md", import_instructions(category))
    response = HttpResponse(output.getvalue(), content_type="application/zip")
    response["Content-Disposition"] = 'attachment; filename="shivanyams-universal-import-kit.zip"'
    response["Cache-Control"] = "private, no-store"
    return response


def read_import_archive(upload, *, max_posts=MAX_ADMIN_IMPORT_POSTS, progress=None):
    if upload.size > MAX_IMPORT_BATCH_BYTES:
        raise ValidationError({"file": "ZIP exceeds 40 MB."})
    try:
        with ZipFile(upload) as archive:
            entries = [entry for entry in archive.infolist() if not entry.is_dir() and not entry.filename.startswith(("reports/", "schemas/")) and entry.filename != "AI-INSTRUCTIONS.md"]
            if not entries or len(entries) > max_posts:
                raise ValidationError({"file": f"ZIP must contain 1 to {max_posts:,} JSON files."})
            if sum(entry.file_size for entry in entries) > MAX_IMPORT_BATCH_BYTES:
                raise ValidationError({"file": "Extracted ZIP exceeds 40 MB."})
            documents = []
            if progress:
                progress.update(0, len(entries), "reading")
            for index, entry in enumerate(entries, 1):
                if not entry.filename.lower().endswith(".json") or entry.file_size > MAX_BYTES or entry.flag_bits & 1:
                    raise ValidationError({"file": "Only unencrypted JSON files up to 2 MB are allowed in ZIP."})
                with archive.open(entry) as stream:
                    content = stream.read(MAX_BYTES + 1)
                if len(content) > MAX_BYTES:
                    raise ValidationError({"file": "JSON entry exceeds 2 MB."})
                try:
                    parsed = json.loads(content.decode("utf-8-sig"))
                except (UnicodeError, ValueError) as exc:
                    raise ValidationError({"file": "Invalid JSON in " + entry.filename}) from exc
                documents.extend({key: value for key, value in doc.items() if key != "_reports"} if isinstance(doc, dict) else doc for doc in (parsed if isinstance(parsed, list) else [parsed]))
                if len(documents) > max_posts:
                    raise ValidationError({"file": f"Maximum {max_posts:,} posts per import."})
                if progress:
                    progress.update(index, len(entries), "reading")
            return documents
    except (BadZipFile, OSError, RuntimeError, NotImplementedError) as exc:
        raise ValidationError({"file": "Invalid or unsupported ZIP archive."}) from exc


def review_changes(before, after):
    """Compare exportable draft values, including nested rows and translations."""
    changes = []

    def add(path, old, new, kind):
        changes.append({"path": path, "before": old, "after": new, "kind": kind})

    def empty(value):
        return value is None or value == "" or value == [] or value == {}

    def walk(old, new, path):
        if old == new:
            return
        if isinstance(old, dict) and isinstance(new, dict):
            for key in sorted(old.keys() | new.keys()):
                walk(old.get(key), new.get(key), [*path, key])
        elif isinstance(old, list) and isinstance(new, list):
            for index in range(max(len(old), len(new))):
                walk(old[index] if index < len(old) else None,
                     new[index] if index < len(new) else None, [*path, index])
        else:
            kind = "added" if empty(old) and not empty(new) else "removed" if empty(new) and not empty(old) else "modified"
            add(path, old, new, kind)

    walk(before, after, [])
    return changes


def review_token(results):
    reviews = [{"category": row["category"], "slug": row["slug"], "action": row["action"], "changes": row.get("changes", [])}
               for row in results]
    encoded = json.dumps(reviews, cls=DjangoJSONEncoder, sort_keys=True, ensure_ascii=False).encode("utf-8")
    return sha256(encoded).hexdigest()


class PostTransferImport(APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def get(self, request):
        return import_progress_response(request, "admin")

    def post(self, request):
        progress = start_import_progress(request, "admin")
        try:
            return self.transfer(request, progress)
        except Exception:
            if progress:
                progress.fail()
            raise

    def transfer(self, request, progress):
        mode = request.query_params.get("mode", "create")
        if mode not in ("create", "update", "upsert"):
            raise ValidationError({"mode": "Unsupported import mode."})
        validate_only = request.query_params.get("validate") == "1"
        upload = request.FILES.get("archive")
        data = read_import_archive(upload, progress=progress) if upload is not None else request.data
        batch = isinstance(data, list)
        documents = data if batch else [data]
        if not documents or len(documents) > MAX_ADMIN_IMPORT_POSTS or any(not isinstance(row, dict) for row in documents):
            raise ValidationError({"file": f"Provide one post or an array of up to {MAX_ADMIN_IMPORT_POSTS:,} posts."})
        if len(json.dumps(data, ensure_ascii=False).encode("utf-8")) > MAX_IMPORT_BATCH_BYTES:
            raise ValidationError({"file": "Batch exceeds 40 MB."})
        if request.query_params.get("target_id") and (batch or len(documents) != 1):
            raise ValidationError({"file": "Import exactly one JSON post when editing an existing post."})
        order = {"jobs": 0, "exams": 1, "admit-cards": 2, "results": 3}
        documents = sorted(documents, key=lambda row: order.get(str(row.get("category")), 4))
        seen = set()
        results = []
        batch_ids = set()
        if progress:
            progress.update(0, len(documents), "processing")
        try:
            with transaction.atomic():
                for document in documents:
                    category, writer, payload = prepare(request, document, mode, batch_ids)
                    slug = writer.validated_data["slug"]
                    if slug.casefold() in seen:
                        raise ValidationError({"slug": "Duplicate slug in batch: " + slug})
                    seen.add(slug.casefold())
                    matches = [] if writer.instance else duplicate_matches(category, writer.validated_data)
                    if any(row["blocking"] for row in matches):
                        raise ValidationError({"file": ["Matching post content already exists."], "matches": matches[:10]})
                    if matches and not validate_only and request.query_params.get("confirm_duplicates") != "1":
                        raise ValidationError({"file": ["Review possible duplicate posts before importing."], "matches": matches[:10]})
                    action = "update" if writer.instance else "create"
                    before = export_post_payload(writer.instance)["post"] if writer.instance else None
                    # Compare the effective saved draft with the normalized result.
                    # Roll back an identical update, including version/related-row writes
                    # and on-commit callbacks; do not change saved timestamps or revisions.
                    with transaction.atomic():
                        post = save_import(request, category, writer, payload)
                        changes = review_changes(before, export_post_payload(post)["post"]) if before is not None else None
                        if changes == []:
                            action = "unchanged"
                            transaction.set_rollback(True)
                    if action == "unchanged":
                        post.refresh_from_db()
                    batch_ids.add(post.pk)
                    row = {"id": post.pk, "slug": post.slug, "category": category.slug, "title": writer.validated_data["title_en"], "status": post.status if action == "unchanged" else "draft", "action": action, "matches": matches[:10]}
                    if changes is not None:
                        row["changes"] = changes
                    results.append(row)
                    if progress:
                        progress.update(len(results), len(documents), "processing")
                if progress:
                    progress.update(len(results), len(documents), "finalizing")
                token = review_token(results)
                expected = request.query_params.get("review_token")
                if not validate_only and expected is not None and expected != token:
                    raise ValidationError({"file": "Saved data changed after validation. Validate and review again."})
                if validate_only:
                    transaction.set_rollback(True)
        except IntegrityError:
            raise ValidationError({"file": "A conflicting slug, tool key or other unique field already exists."})
        response_status = status.HTTP_200_OK if validate_only or all(row["action"] == "unchanged" for row in results) else status.HTTP_201_CREATED
        if batch:
            return Response({"valid": True, "count": len(results), "results": results, "review_token": token}, status=response_status)
        result = results[0]
        if validate_only:
            result.pop("id", None)
        return Response({"valid": True, **result, "review_token": token}, status=response_status)


def export_post_payload(post, *, include_pending=True, schema=None, reports=None):
    kind = post.category.slug
    if schema is None:
        schema = contract(kind)
    data = dict(PostWriteSerializer(post).data)
    published_number = max(post.versions.filter(is_published=True).values_list("version_number", flat=True), default=0)
    pending = post.versions.filter(is_published=False, version_number__gt=published_number).order_by("-version_number").first()
    if include_pending and pending:
        data.update(pending.payload)
    relations = []
    for row in data.get("related_posts", []):
        target = Post.objects.filter(pk=row.get("target_post_id") or (row.get("target_post") or row.get("post") or {}).get("id")).select_related("category").first()
        if target:
            relations.append({"category": target.category.slug, "slug": target.slug, "relation_type": row["relation_type"], "sort_order": row.get("sort_order", 0)})
    data["related_posts"] = relations
    clean = project(data, schema["properties"]["post"])
    clean = {key: value for key, value in clean.items() if key not in DETAIL_SERIALIZERS or value is not None}
    payload = {"schema_version": VERSION, "category": kind, "post": clean}
    return reports.attach(post, payload, pending=bool(include_pending and pending)) if reports else payload


class PostTransferExport(APIView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request, kind, slug):
        contract(kind)
        post = get_object_or_404(Post.objects.select_related("category"), category__slug=kind, slug=slug)
        from .export_reports import ExportReports
        response = Response(export_post_payload(post, reports=ExportReports(fresh_document=True)))
        response["Cache-Control"] = "private, no-store"
        return response


class PostTransferBulkExport(APIView):
    permission_classes = (IsPortalAdmin,)

    def post(self, request):
        ids = request.data.get("ids")
        if not isinstance(ids, list) or not ids or len(ids) > MAX_BULK_EXPORT_POSTS or any(
            type(pk) is not int or pk <= 0 for pk in ids
        ):
            raise ValidationError({"detail": f"Select 1–{MAX_BULK_EXPORT_POSTS:,} valid post IDs."})
        ids = set(ids)
        posts = list(Post.objects.filter(pk__in=ids, category__slug__in=CATEGORIES).select_related("category").order_by("pk"))
        if len(posts) != len(ids):
            raise ValidationError({"detail": "Some selected posts no longer exist."})
        from .export_reports import REPORT_INSTRUCTIONS, ExportReports, report_entries
        if len(posts) == 1:
            post = posts[0]
            response = Response(export_post_payload(post, reports=ExportReports(fresh_document=True)))
            response["Cache-Control"] = "private, no-store"
            return response
        reports = ExportReports()
        documents = []
        output = BytesIO()
        schemas = {}
        with ZipFile(output, "w", compression=ZIP_DEFLATED) as archive:
            for post in posts:
                kind = post.category.slug
                if kind not in schemas:
                    schemas[kind] = contract(kind)
                payload = export_post_payload(post, schema=schemas[kind], reports=reports)
                documents.append(payload)
                archive.writestr(
                    f"{post.category.slug}/{post.pk}-{post.slug}.json",
                    json.dumps(payload, cls=DjangoJSONEncoder, ensure_ascii=False, indent=2),
                )
            for name, document in report_entries(documents):
                archive.writestr(name, json.dumps(document, cls=DjangoJSONEncoder, ensure_ascii=False))
            archive.writestr("AI-INSTRUCTIONS.md", universal_instructions() + "\n" + REPORT_INSTRUCTIONS)
        response = HttpResponse(output.getvalue(), content_type="application/zip")
        response["Content-Disposition"] = 'attachment; filename="shivanyams-posts.zip"'
        response["Cache-Control"] = "private, no-store"
        return response
