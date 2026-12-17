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

from .models import Category, Post, PostVersion
from .permissions import IsPortalAdmin
from .serializers import DETAIL_SERIALIZERS, PostWriteSerializer

VERSION = "1.0"
CATEGORIES = dict(zip(
    ("jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools"),
    DETAIL_SERIALIZERS,
))
MAX_BYTES = 2 * 1024 * 1024
MAX_ROWS = 500
TRANSLATION = {"type": "object", "properties": {key: {"type": "string"} for key in ("en", "mr", "hi")}, "additionalProperties": False}
RELATION = {"type": "object", "additionalProperties": False, "required": ["category", "slug", "relation_type"], "properties": {
    "category": {"enum": list(CATEGORIES)}, "slug": {"type": "string"},
    "relation_type": {"enum": ["suggested", "related", "job", "examination", "admit_card", "result", "video", "tool", "guide", "scheme"]},
    "sort_order": {"type": "integer", "minimum": 0, "maximum": 32767},
}}
JSON_SCHEMAS = {
    "meta_keywords": {"type": "array", "items": {"type": "string"}, "maxItems": 100},
    "available_languages": {"type": "array", "items": {"enum": ["en", "mr", "hi"]}},
    "month_years": {"type": "array", "items": {"type": "object", "additionalProperties": False, "required": ["month", "year"], "properties": {"month": {"type": "integer", "minimum": 1, "maximum": 12}, "year": {"type": "integer"}}}},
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
    if getattr(field, "allow_null", False):
        result = {"anyOf": [result, {"type": "null"}]}
    return result


def contract(kind):
    if kind not in CATEGORIES:
        raise ValidationError({"category": "Unsupported category."})
    schema = field_schema(PostWriteSerializer())
    schema["properties"] = {key: value for key, value in schema["properties"].items() if key not in DETAIL_SERIALIZERS or key == CATEGORIES[kind]}
    schema["required"] = ["title_en", "slug"]
    return {"$schema": "https://json-schema.org/draft/2020-12/schema", "type": "object", "additionalProperties": False,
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
    schema = contract(kind)["properties"]["post"]
    post = {}
    for key, value in schema["properties"].items():
        if key == CATEGORIES[kind]:
            post[key] = {name: example_value(spec) for name, spec in value.get("properties", {}).items()}
        else:
            post[key] = example_value(value)
    post.update(title_en="Replace with verified English title", slug="replace-with-unique-slug",
                default_language="en", country="India", is_active=True, comments_enabled=True, reactions_enabled=True)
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


def prepare(request, data=None, mode="create", batch_ids=None):
    data = request.data if data is None else data
    limit_structure(data)
    if len(json.dumps(data, ensure_ascii=False).encode("utf-8")) > MAX_BYTES:
        raise ValidationError({"file": "Maximum file size is 2 MB."})
    if not isinstance(data, dict) or not isinstance(data.get("category"), str):
        raise ValidationError({"file": "Expected a SHIVANYAMS JSON object."})
    kind = data["category"]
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
        if pending:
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
        post = writer.save(category=category, owner_auth_id=actor, author_label="Admin", status=Post.Status.DRAFT, published_at=None, published_by_auth_id="")
        snapshot = PostWriteSerializer(post).data
    elif post.status != Post.Status.PUBLISHED or not post.published_at:
        post = writer.save()
        snapshot = PostWriteSerializer(post).data
    else:
        snapshot = payload
        if not post.versions.filter(is_published=True).exists():
            latest = max(post.versions.values_list("version_number", flat=True), default=0)
            PostVersion.objects.create(post=post, version_number=latest + 1, payload=PostWriteSerializer(post).data, is_published=True, created_by_auth_id=actor, published_at=post.published_at, published_by_auth_id=post.published_by_auth_id)
    published_number = max(post.versions.filter(is_published=True).values_list("version_number", flat=True), default=0)
    pending = post.versions.filter(is_published=False, version_number__gt=published_number).order_by("-version_number").first()
    if pending:
        pending.payload = snapshot
        pending.created_by_auth_id = actor
        pending.save(update_fields=["payload", "created_by_auth_id", "updated_at"])
    else:
        latest = max(post.versions.values_list("version_number", flat=True), default=0)
        PostVersion.objects.create(post=post, version_number=latest + 1, payload=snapshot, is_published=False, created_by_auth_id=actor)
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
        schema = contract(kind)
        instructions = (
            "# SHIVANYAMS Post Import v1.0\n"
            "Use the downloaded category JSON schema as the contract and the template as a field inventory. "
            "Omit unknown optional fields and unused nested objects; do not invent facts or fill missing dates with guesses. "
            "Write accurate English, Marathi and Hindi translations. Use ISO dates, HTTP(S) URLs and plain text. "
            "Use a unique English slug. Tags are meta_keywords, focus keyword first. "
            "Related posts must reference existing published category and slug, never database IDs. "
            "Tool instructions belong in tool_details.configuration.instructions. "
            "For videos, set video_details.upload_date to the verified original publication date (YYYY-MM-DD), or null if unknown. Never use the portal post date as a substitute. "
            "Do not include status, ownership, analytics or database IDs (guide section IDs are allowed). "
            "Return one valid JSON file, maximum 2 MB. Import creates or updates draft revisions. Bulk import accepts up to 100 posts in a JSON array or ZIP of JSON files. Use existing category and slug for updates. Publish linked parents before children. "
            "The template is an inventory, not a publishable example; remove unused optional fields before upload.\n"
        )
        return Response({"schema": schema, "template": template(kind), "instructions": instructions})


def read_import_archive(upload):
    if upload.size > 20 * MAX_BYTES:
        raise ValidationError({"file": "ZIP exceeds 40 MB."})
    try:
        with ZipFile(upload) as archive:
            entries = [entry for entry in archive.infolist() if not entry.is_dir()]
            if not entries or len(entries) > 100:
                raise ValidationError({"file": "ZIP must contain 1 to 100 JSON files."})
            if sum(entry.file_size for entry in entries) > 20 * MAX_BYTES:
                raise ValidationError({"file": "Extracted ZIP exceeds 40 MB."})
            documents = []
            for entry in entries:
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
                documents.extend(parsed if isinstance(parsed, list) else [parsed])
                if len(documents) > 100:
                    raise ValidationError({"file": "Maximum 100 posts per import."})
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
    reviews = [{"category": row["category"], "slug": row["slug"], "changes": row.get("changes", [])}
               for row in results if row["action"] == "update"]
    encoded = json.dumps(reviews, cls=DjangoJSONEncoder, sort_keys=True, ensure_ascii=False).encode("utf-8")
    return sha256(encoded).hexdigest()


class PostTransferImport(APIView):
    permission_classes = [IsPortalAdmin]  # noqa: RUF012 - DRF class policy

    def post(self, request):
        mode = request.query_params.get("mode", "create")
        if mode not in ("create", "update", "upsert"):
            raise ValidationError({"mode": "Unsupported import mode."})
        validate_only = request.query_params.get("validate") == "1"
        upload = request.FILES.get("archive")
        data = read_import_archive(upload) if upload is not None else request.data
        batch = isinstance(data, list)
        documents = data if batch else [data]
        if not documents or len(documents) > 100 or any(not isinstance(row, dict) for row in documents):
            raise ValidationError({"file": "Provide one post or an array of up to 100 posts."})
        if len(json.dumps(data, ensure_ascii=False).encode("utf-8")) > 20 * MAX_BYTES:
            raise ValidationError({"file": "Batch exceeds 40 MB."})
        if request.query_params.get("target_id") and (batch or len(documents) != 1):
            raise ValidationError({"file": "Import exactly one JSON post when editing an existing post."})
        order = {"jobs": 0, "exams": 1, "admit-cards": 2, "results": 3}
        documents = sorted(documents, key=lambda row: order.get(str(row.get("category")), 4))
        seen = set()
        results = []
        batch_ids = set()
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
                    post = save_import(request, category, writer, payload)
                    batch_ids.add(post.pk)
                    row = {"id": post.pk, "slug": post.slug, "category": category.slug, "title": writer.validated_data["title_en"], "status": "draft", "action": action, "matches": matches[:10]}
                    if before is not None:
                        row["changes"] = review_changes(before, export_post_payload(post)["post"])
                    results.append(row)
                token = review_token(results)
                expected = request.query_params.get("review_token")
                if not validate_only and expected is not None and expected != token:
                    raise ValidationError({"file": "Saved data changed after validation. Validate and review again."})
                if validate_only:
                    transaction.set_rollback(True)
        except IntegrityError:
            raise ValidationError({"file": "A conflicting slug, tool key or other unique field already exists."})
        if batch:
            return Response({"valid": True, "count": len(results), "results": results, "review_token": token}, status=status.HTTP_200_OK if validate_only else status.HTTP_201_CREATED)
        result = results[0]
        if validate_only:
            result.pop("id", None)
        return Response({"valid": True, **result, "review_token": token}, status=status.HTTP_200_OK if validate_only else status.HTTP_201_CREATED)


def export_post_payload(post, *, include_pending=True):
    kind = post.category.slug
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
    return {"schema_version": VERSION, "category": kind, "post": clean}


class PostTransferExport(APIView):
    permission_classes = (IsPortalAdmin,)

    def get(self, request, kind, slug):
        contract(kind)
        post = get_object_or_404(Post.objects.select_related("category"), category__slug=kind, slug=slug)
        response = Response(export_post_payload(post))
        response["Cache-Control"] = "private, no-store"
        return response


class PostTransferBulkExport(APIView):
    permission_classes = (IsPortalAdmin,)

    def post(self, request):
        ids = request.data.get("ids")
        if not isinstance(ids, list) or not ids or len(ids) > 500 or any(
            type(pk) is not int or pk <= 0 for pk in ids
        ):
            raise ValidationError({"detail": "Select 1–500 valid post IDs."})
        ids = set(ids)
        posts = list(Post.objects.filter(pk__in=ids, category__slug__in=CATEGORIES).select_related("category").order_by("pk"))
        if len(posts) != len(ids):
            raise ValidationError({"detail": "Some selected posts no longer exist."})
        if len(posts) == 1:
            post = posts[0]
            response = Response(export_post_payload(post))
            response["Cache-Control"] = "private, no-store"
            return response
        output = BytesIO()
        with ZipFile(output, "w", compression=ZIP_DEFLATED) as archive:
            for post in posts:
                payload = export_post_payload(post)
                archive.writestr(
                    f"{post.category.slug}/{post.pk}-{post.slug}.json",
                    json.dumps(payload, cls=DjangoJSONEncoder, ensure_ascii=False, indent=2),
                )
        response = HttpResponse(output.getvalue(), content_type="application/zip")
        response["Content-Disposition"] = 'attachment; filename="shivanyams-posts.zip"'
        response["Cache-Control"] = "private, no-store"
        return response
