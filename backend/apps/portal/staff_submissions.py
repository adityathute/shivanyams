"""Staff proposals are isolated from the live Post table until admin publication."""
import json
from hashlib import sha256

from django.core.serializers.json import DjangoJSONEncoder
from django.db import IntegrityError, transaction
from django.db.models import Count, Exists, OuterRef, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .admin_identity import author_names, verified_author_name
from .content_versions import (
    baseline,
    label,
    live_label,
    next_pair,
    pending_version,
    post_pair,
    publish_snapshot,
)
from .google_indexing import queue_google_indexing
from .google_indexing import snapshot as google_indexing_snapshot
from .import_run_progress import import_progress_response, start_import_progress
from .indexnow import public_post_path, queue_indexnow
from .models import (
    Category,
    PortalStaff,
    Post,
    PostOrganizationType,
    PostStatusHistory,
    PostView,
    StaffSubmission,
    StaffSubmissionEvent,
)
from .post_transfer import (
    MAX_IMPORT_BATCH_BYTES,
    MAX_STAFF_IMPORT_POSTS,
    contract,
    duplicate_matches,
    export_post_payload,
    import_contract_response,
    prepare,
    project,
    read_import_archive,
)
from .public_content import public_post_filter
from .revision_merge import compare_fields
from .serializers import (
    CategorySerializer,
    PostSerializer,
    PostWriteSerializer,
    RelatedPostSerializer,
)
from .staff_dashboard import PrivateStaffView, current_staff
from .staff_management import PrivateAdminView, page_number, management_page_size
from .workflow import (
    is_public_workflow_post,
    propagate_parent_publication,
    published_workflow_parent_ids,
)

EDITABLE = ("draft", "changes_requested")
STATUSES = ("draft", "pending_review", "changes_requested", "approved", "rejected", "published")


def access(request, permission=None):
    result = current_staff(request)
    if result is None or (permission and permission not in result[1]):
        raise PermissionDenied("Staff permission is required.")
    # Serialize staff writes against local grant revocation.
    if request.method not in ("GET", "HEAD", "OPTIONS"):
        if PortalStaff.objects.select_for_update().filter(pk=result[0].pk).first() is None:
            raise PermissionDenied("Staff permission is required.")
        result = current_staff(request)
        if result is None or (permission and permission not in result[1]):
            raise PermissionDenied("Staff permission is required.")
    return result


def permitted_target(target, staff, grants, categories):
    if target.category.slug not in categories or not target.category.is_active:
        raise PermissionDenied("Category access is required.")
    if target.owner_auth_id == staff.auth_user_id:
        if target.status in (Post.Status.APPROVED, Post.Status.REJECTED):
            raise PermissionDenied("Approved or rejected posts are locked.")
        if "posts.edit_own" not in grants:
            raise PermissionDenied("Edit own posts permission is required.")
    elif ("posts.edit_others" not in grants or target.status != Post.Status.PUBLISHED
          or not target.published_at or not target.is_active):
        raise PermissionDenied("Post access is required.")


def target_state(post):
    # Private administrator drafts must not enter the canonical source fingerprint.
    published = max(post.versions.filter(is_published=True).values_list("version_number", flat=True), default=0)
    payload = [post.pk, post.owner_auth_id, post.status, post.published_at, post.updated_at,
               list(post.versions.filter(version_number__lte=published).order_by("pk").values_list("pk", "updated_at", "is_published")),
               PostWriteSerializer(post).data]
    return sha256(json.dumps(payload, cls=DjangoJSONEncoder, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def base_matches(item, target):
    if target_state(target) == item.base_token:
        return True
    # Legacy proposals without a stored base require manual comparison.
    if not item.base_document or not target.is_active or not target.category.is_active:
        return False
    if post_pair(target) >= (item.content_major, item.content_minor):
        return False
    return export_post_payload(target, include_pending=False) == item.base_document


def revision_conflict(item, target):
    """Compare explicitly supplied draft fields against the current canonical post."""
    if not item.target_post_id or item.status not in (*EDITABLE, "pending_review", "approved"):
        return None
    if target is None:
        return {"blocked": True, "message": "Original post is no longer available."}
    token = target_state(target)
    if base_matches(item, target):
        return None
    live = export_post_payload(target, include_pending=False)
    base = item.base_document.get("post") if item.base_document else None
    fields, automatic = compare_fields(base, live["post"], item.document.get("post", {}))
    return {"blocked": False, "token": token, "fields": fields, "automatic_fields": sorted(automatic),
            "base_known": base is not None,
            "message": "The original post changed. Compare the saved draft with the current content before continuing."}


def rebase_submission(request, item, target, categories):
    conflict = revision_conflict(item, target)
    if not conflict or conflict["blocked"] or request.data.get("base_token") != conflict["token"]:
        raise ValidationError({"detail": "The comparison is outdated. Reload the preview and compare again."})
    choices = request.data.get("choices")
    fields = conflict["fields"]
    if (not isinstance(choices, dict) or set(choices) != {field["key"] for field in fields}
            or any(value not in ("live", "draft") for value in choices.values())):
        raise ValidationError({"choices": "Choose the live or draft value for every differing field."})
    document = export_post_payload(target, include_pending=False)
    base = item.base_document.get("post") if item.base_document else None
    _, automatic = compare_fields(base, document["post"], item.document.get("post", {}))
    document["post"].update(automatic)
    for field in fields:
        if choices[field["key"]] == "draft":
            document["post"][field["key"]] = field["draft"]
    category, writer = validate_document(request, document, categories, target)
    item.document = document
    item.category_slug = category.slug
    item.title = writer.validated_data["title_en"]
    item.slug = writer.validated_data["slug"]
    item.base_token = conflict["token"]
    item.base_document = export_post_payload(target, include_pending=False)
    item.content_major, item.content_minor = next_pair(target)
    item.status = "draft"
    item.reviewed_by_auth_id = ""
    item.review_note = ""


def validate_document(request, document, categories, target=None):
    if request.query_params:
        raise ValidationError({"detail": "Unexpected query parameters."})
    if not isinstance(document, dict) or not isinstance(document.get("category"), str):
        raise ValidationError({"document": "Provide a SHIVANYAMS JSON object."})
    if document["category"] not in categories:
        raise PermissionDenied("Category access is required.")
    content = document.get("post")
    if not isinstance(content, dict) or not isinstance(content.get("slug"), str):
        raise ValidationError({"document": "Post slug is required."})
    if target and (document["category"] != target.category.slug or content["slug"] != target.slug):
        raise ValidationError({"document": "A revision must retain its original category and slug."})
    if not target and Post.objects.filter(slug__iexact=content["slug"]).exists():
        raise ValidationError({"slug": "This slug is already in use."})
    # The existing import contract validates nested multilingual fields and relation targets.
    try:
        category, writer, _ = prepare(request, document, "update" if target else "create", include_pending=False)
    except ValidationError as exc:
        if isinstance(exc.detail, dict) and "matches" in exc.detail:
            raise ValidationError({"slug": "This slug is already in use."}) from exc
        raise
    if target and (writer.instance is None or writer.instance.pk != target.pk):
        raise ValidationError({"detail": "Revision target changed."})
    if not target and any(row["blocking"] for row in duplicate_matches(category, writer.validated_data)):
        raise ValidationError({"document": "Matching content already exists."})
    return category, writer


def record(submission, request, action, note=""):
    StaffSubmissionEvent.objects.create(submission=submission, actor_auth_id=str(request.user.id),
                                        action=action, revision=submission.revision, note=note,
                                        document=submission.document, base_document=submission.base_document, content_major=submission.content_major,
                                        content_minor=submission.content_minor)


def row(item, detail=False, names=None, targets=None, allow_comparison=False):
    names = names if names is not None else author_names({item.author_auth_id: item.author_label})
    target_id = item.published_post_id or item.target_post_id
    target = (targets.get(target_id) if targets is not None else Post.objects.filter(pk=target_id).first()) if target_id else None
    result = {
        "live_version": live_label(target),
        "outdated": bool(target and item.status in (*EDITABLE, "pending_review", "approved") and (target.content_major, target.content_minor) >= (item.content_major, item.content_minor)),
        "id": item.pk, "author_auth_id": item.author_auth_id, "author_label": names.get(item.author_auth_id, item.author_label or "Unknown staff"), "category": item.category_slug,
        "title": item.title, "slug": item.slug, "status": item.status, "revision": item.revision, "source": item.source,
        "content_version": label(item.content_major, item.content_minor),
        "target_post_id": item.target_post_id, "published_post_id": item.published_post_id,
        "review_note": item.review_note, "reviewed_by_auth_id": item.reviewed_by_auth_id,
        "updated_at": item.updated_at,
    }
    if detail:
        result["document"] = item.document
        result["revision_conflict"] = revision_conflict(item, target) if item.target_post_id and allow_comparison else None
        if allow_comparison:
            result["outdated"] = bool(result["revision_conflict"])
        result["events"] = list(item.events.order_by("-pk").values("id", "actor_auth_id", "action", "revision", "note", "created_at", "content_major", "content_minor")[:50])
        event_names = author_names({event["actor_auth_id"]: "" for event in result["events"]})
        for event in result["events"]:
            event["actor_label"] = event_names.get(event["actor_auth_id"], "Unknown")
            event["content_version"] = label(event.pop("content_major"), event.pop("content_minor"))
        result["discarded"] = any(event["action"] == "discard" for event in result["events"])
    return result


def listing(request, queryset, *, admin=False):
    queryset = queryset.exclude(events__action="discard")
    page = page_number(request.query_params.get("page", "1"))
    size = management_page_size(request)
    state = request.query_params.get("status", "all")
    if state not in ("all", "outdated", *STATUSES):
        raise ValidationError({"status": "Invalid submission status."})
    if admin:
        author = request.query_params.get("author", "").strip()
        query = request.query_params.get("q", "").strip()
        category = request.query_params.get("category", "").strip()
        if len(author) > 128 or len(query) > 200 or len(category) > 160:
            raise ValidationError({"detail": "Review filter is too long."})
        if author:
            queryset = queryset.filter(author_auth_id=author)
        if query:
            queryset = queryset.filter(Q(title__icontains=query) | Q(slug__icontains=query))
        if category:
            queryset = queryset.filter(category_slug=category)
    counts = dict(queryset.order_by().values("status").annotate(total=Count("pk")).values_list("status", "total"))
    # A newer public label is a cheap, conservative stale indicator; exact checks remain in preview.
    newer = Post.objects.filter(pk=OuterRef("target_post_id"), status=Post.Status.PUBLISHED).filter(
        Q(content_major__gt=OuterRef("content_major")) | Q(content_major=OuterRef("content_major"), content_minor__gte=OuterRef("content_minor")))
    outdated = queryset.filter(status__in=(*EDITABLE, "pending_review", "approved"), target_post_id__isnull=False).filter(Exists(newer))
    counts["outdated"] = outdated.count()
    if state == "outdated":
        queryset = outdated
    elif state != "all":
        queryset = queryset.filter(status=state)
    rows = list(queryset.defer("document").order_by("-updated_at", "-pk")[(page - 1) * size:page * size])
    names = author_names({item.author_auth_id: item.author_label for item in rows})
    targets = Post.objects.in_bulk([item.published_post_id or item.target_post_id for item in rows if item.published_post_id or item.target_post_id])
    return Response({"page": page, "page_size": size, "total": queryset.count(), "counts": counts,
                     "rows": [row(item, names=names, targets=targets) for item in rows]})


def create_submission(request, document, staff, categories, target=None, source="manual"):
    category, writer = validate_document(request, document, categories, target)
    major, minor = next_pair(target) if target else (0, 1)
    submission = StaffSubmission.objects.create(
        author_auth_id=staff.auth_user_id, author_label=verified_author_name(request.user, staff.display_name or "Unknown staff"),
        target_post_id=target.pk if target else None,
        category_slug=category.slug, title=writer.validated_data["title_en"], slug=writer.validated_data["slug"],
        document=document, base_token=target_state(target) if target else "", source=source,
        base_document=export_post_payload(target, include_pending=False) if target else None,
        content_major=major, content_minor=minor,
    )
    record(submission, request, "created")
    return submission


class StaffSubmissions(PrivateStaffView):
    def get(self, request):
        staff, _, categories = access(request)
        return listing(request, StaffSubmission.objects.filter(author_auth_id=staff.auth_user_id, category_slug__in=categories))

    @transaction.atomic
    def post(self, request):
        staff, grants, categories = access(request)
        data = request.data
        if not isinstance(data, dict) or set(data) - {"document", "editor_post", "category", "target_post_id", "base_token"} or ("document" in data) == ("editor_post" in data):
            raise ValidationError({"detail": "Provide a document and optional revision target."})
        target = None
        if "target_post_id" in data:
            pk = data["target_post_id"]
            if type(pk) is not int or pk <= 0:
                raise ValidationError({"target_post_id": "Invalid post."})
            target = get_object_or_404(Post.objects.select_for_update().select_related("category"), pk=pk)
            permitted_target(target, staff, grants, categories)
            if data.get("base_token") != target_state(target):
                raise ValidationError({"detail": "Original post changed. Reload the source before saving."})
        elif "base_token" in data:
            raise ValidationError({"base_token": "Only revisions require a source fingerprint."})
        elif "posts.create" not in grants:
            raise PermissionDenied("Create posts permission is required.")
        if "editor_post" in data:
            if data.get("category") not in categories:
                raise PermissionDenied("Category access is required.")
            document = editor_document(data["category"], data["editor_post"])
        else:
            if "category" in data:
                raise ValidationError({"category": "Use the document category."})
            document = data["document"]
        item = create_submission(request, document, staff, categories, target)
        return Response(row(item, True), status=201)


class StaffSubmissionImport(PrivateStaffView):
    def get(self, request):
        access(request, "posts.import")
        return import_progress_response(request, "staff")

    @transaction.atomic
    def post(self, request):
        staff, _, categories = access(request, "posts.import")
        progress = start_import_progress(request, "staff")
        try:
            return self.transfer(request, staff, categories, progress)
        except Exception:
            if progress:
                progress.fail()
            raise

    def transfer(self, request, staff, categories, progress):
        upload = request.FILES.get("archive")
        validate_only = request.headers.get("X-Validate-Import") == "1"
        data = read_import_archive(upload, max_posts=MAX_STAFF_IMPORT_POSTS, progress=progress) if upload is not None else request.data
        documents = data if isinstance(data, list) else [data]
        if (not documents or len(documents) > MAX_STAFF_IMPORT_POSTS
                or len(json.dumps(documents, ensure_ascii=False).encode()) > MAX_IMPORT_BATCH_BYTES):
            raise ValidationError({"file": "Provide 1–100 posts, up to 40 MB."})
        rows = []
        seen = set()
        if progress:
            progress.update(0, len(documents), "processing")
        for document in documents:
            item = create_submission(request, document, staff, categories, source="zip" if upload is not None else "json")
            key = item.slug.casefold()
            if key in seen:
                raise ValidationError({"slug": "Duplicate slug in batch."})
            seen.add(key)
            rows.append(row(item))
            if progress:
                progress.update(len(rows), len(documents), "processing")
        if progress:
            progress.update(len(rows), len(documents), "finalizing")
        if validate_only:
            transaction.set_rollback(True)
        return Response({"count": len(rows), "rows": rows}, status=200 if validate_only else 201)



def editor_access(request):
    staff, grants, categories = access(request)
    if not any(grant in grants for grant in (
        "posts.create", "posts.import", "posts.edit_own", "posts.edit_others",
    )):
        raise PermissionDenied("Editor permission is required.")
    return staff, grants, categories


def editor_document(kind, payload):
    """Adapt shared editor fields to the existing private submission contract."""
    if not isinstance(kind, str) or not isinstance(payload, dict):
        raise ValidationError({"document": "Invalid editor payload."})
    schema = contract(kind)
    relations = payload.get("related_posts", [])
    if not isinstance(relations, list) or len(relations) > 500:
        raise ValidationError({"related_posts": "Invalid relation list."})
    ids = []
    for relation in relations:
        if not isinstance(relation, dict) or type(relation.get("target_post_id")) is not int or relation["target_post_id"] <= 0:
            raise ValidationError({"related_posts": "Invalid relation target."})
        ids.append(relation["target_post_id"])
    targets = Post.objects.filter(public_post_filter(), category__is_active=True, pk__in=ids).select_related("category").in_bulk()
    if len(targets) != len(set(ids)):
        raise ValidationError({"related_posts": "Only active published relation targets are allowed."})
    post = dict(payload)
    post["related_posts"] = [
        {"category": targets[item["target_post_id"]].category.slug, "slug": targets[item["target_post_id"]].slug,
         "relation_type": item.get("relation_type"), "sort_order": item.get("sort_order", 0)}
        for item in relations
    ]
    post = project(post, schema["properties"]["post"])
    return {"schema_version": schema["properties"]["schema_version"]["const"], "category": kind, "post": post}


def editor_payload(document):
    """Return an ID-based working copy without accessing administrator drafts."""
    payload = dict(document["post"])
    relations = payload.get("related_posts", [])
    slugs = [item["slug"] for item in relations]
    targets = {(post.category.slug, post.slug): post.pk for post in Post.objects.filter(
        public_post_filter(), category__is_active=True, slug__in=slugs,
    ).select_related("category")}
    missing = [item for item in relations if (item["category"], item["slug"]) not in targets]
    if missing:
        raise ValidationError({"related_posts": "A saved relation is no longer publicly available. Correct it in the JSON editor before continuing."})
    payload["related_posts"] = [
        {"target_post_id": targets[(item["category"], item["slug"])],
         "relation_type": item["relation_type"], "sort_order": item.get("sort_order", 0)}
        for item in relations
    ]
    return payload


class StaffEditorLibrary(PrivateStaffView):
    def get(self, request):
        editor_access(request)
        rows = Post.objects.filter(public_post_filter(), category__is_active=True).values(
            "id", "slug", "title_en", "category__slug", "status", "is_active",
            "published_at", "featured_image_url", "tool_details__tool_key",
        ).order_by("pk")
        return Response(list(rows))


class StaffEditorOrganizationTypes(PrivateStaffView):
    def get(self, request):
        editor_access(request)
        return Response([{"value": value, "label": label_text} for value, label_text in PostOrganizationType.choices])


class StaffEditorSlugAvailability(PrivateStaffView):
    def get(self, request):
        staff, grants, categories = editor_access(request)
        if set(request.query_params) - {"slug", "target_id"}:
            raise ValidationError({"detail": "Unsupported slug parameters."})
        slug = request.query_params.get("slug", "").strip()
        if not slug or len(slug) > 280:
            raise ValidationError({"slug": "Enter a slug up to 280 characters."})
        posts = Post.objects.filter(slug__iexact=slug)
        target_id = request.query_params.get("target_id")
        if target_id:
            if not target_id.isdecimal():
                raise ValidationError({"target_id": "Invalid revision target."})
            target = get_object_or_404(Post.objects.select_related("category"), pk=int(target_id))
            permitted_target(target, staff, grants, categories)
            return Response({"available": slug == target.slug, "suggested_slug": target.slug})
        return Response({"available": not posts.exists()})


class StaffPostContract(PrivateStaffView):
    def get(self, request, kind):
        _, grants, categories = access(request)
        if (kind not in categories and not (kind == "all" and categories and request.query_params.get("download") == "zip")) or not any(value in grants for value in (
            "posts.create", "posts.import", "posts.edit_own", "posts.edit_others",
        )):
            raise PermissionDenied("Editor permission is required.")
        return import_contract_response(request, kind)


class StaffRevisionTargets(PrivateStaffView):
    def get(self, request):
        staff, grants, categories = access(request)
        if not any(value in grants for value in ("posts.edit_own", "posts.edit_others")):
            raise PermissionDenied("Edit permission is required.")
        if set(request.query_params) - {"q", "page", "page_size"}:
            raise ValidationError({"filters": "Unsupported revision target filter."})
        term = request.query_params.get("q", "").strip()
        if len(term) > 200:
            raise ValidationError({"q": "Search is too long."})
        page = page_number(request.query_params.get("page", "1"))
        size = management_page_size(request)
        scope = Q(pk__in=[])
        if "posts.edit_own" in grants:
            scope |= Q(owner_auth_id=staff.auth_user_id)
        if "posts.edit_others" in grants:
            scope |= Q(status=Post.Status.PUBLISHED, published_at__isnull=False, is_active=True) & ~Q(owner_auth_id=staff.auth_user_id)
        posts = Post.objects.filter(scope, category__slug__in=categories, category__is_active=True)
        if term:
            posts = posts.filter(Q(title_en__icontains=term) | Q(slug__icontains=term))
        rows = list(posts.order_by("-updated_at", "-pk").values(
            "id", "title_en", "slug", "category__slug",
        )[(page - 1) * size:page * size])
        return Response({"rows": rows, "page": page, "page_size": size, "total": posts.count()})


def visible_staff_post(staff, categories, pk):
    return get_object_or_404(Post.objects.filter(
        category__slug__in=categories, category__is_active=True,
    ).filter(Q(owner_auth_id=staff.auth_user_id) | public_post_filter()).select_related("category"), pk=pk)


class StaffPostPreview(PrivateStaffView):
    def get(self, request, pk):
        staff, grants, categories = access(request)
        post = visible_staff_post(staff, categories, pk)
        can_edit = ("posts.edit_own" if post.owner_auth_id == staff.auth_user_id else "posts.edit_others") in grants
        can_edit = can_edit and post.status not in (Post.Status.APPROVED, Post.Status.REJECTED)
        can_export = (
            ("posts.export" in grants and post.owner_auth_id == staff.auth_user_id)
            or ("posts.export_others" in grants and post.status == Post.Status.PUBLISHED
                and post.is_active and post.published_at is not None)
        )
        return Response({**PostSerializer(post).data, "preview_actions": {"can_edit": can_edit, "can_submit": False, "can_export": can_export}})


def submission_preview_payload(item, category, request):
    event_id = request.query_params.get("event")
    event = get_object_or_404(item.events, pk=event_id) if event_id and event_id.isdigit() else None
    if event_id is not None and event is None:
        raise ValidationError({"event": "Invalid saved revision."})
    source = event or item
    payload = dict(source.document.get("post", {}))
    # Apply partial revisions to their retained base, never to newer live content.
    if source.base_document and isinstance(source.base_document.get("post"), dict):
        payload = {**source.base_document["post"], **payload}
    # Resolve only currently public targets; never expose private related content.
    related = []
    for relation in payload.get("related_posts", []):
        target = Post.objects.filter(public_post_filter(), category__is_active=True,
                                     category__slug=relation.get("category"), slug=relation.get("slug")).select_related("category", "video_details", "tool_details").first()
        if target:
            related.append({**relation, "post": RelatedPostSerializer(target, context={"request": request}).data})
    payload.update(id="submission-" + str(item.pk), category=CategorySerializer(category).data,
                   status=item.status, published_at=None, created_at=item.created_at, updated_at=event.created_at if event else item.updated_at,
                   views_count=0, related_posts=related, content_version=label(source.content_major, source.content_minor))
    payload["author_label"] = author_names({item.author_auth_id: item.author_label}).get(item.author_auth_id, "Unknown staff")
    target_id = item.published_post_id or item.target_post_id
    target = Post.objects.filter(pk=target_id).first() if target_id else None
    payload["live_version"] = live_label(target)
    if event:
        payload.update(historical=True, status={"created": "draft", "save": "draft", "submit": "pending_review", "approve": "approved", "request_changes": "changes_requested", "publish": "published", "reject": "rejected", "discard": "rejected", "withdraw": "draft", "rebase": "draft", "reopen": "pending_review"}.get(event.action, "draft"))
    return payload


class AdminStaffSubmissionPreview(PrivateAdminView):
    def get(self, request, pk):
        item = get_object_or_404(StaffSubmission.objects.exclude(events__action="discard"), pk=pk)
        category = get_object_or_404(Category, slug=item.category_slug)
        payload = submission_preview_payload(item, category, request)
        if payload.get("historical"):
            payload["preview_actions"] = {}
            return Response(payload)
        target = Post.objects.filter(pk=item.target_post_id).select_related("category").first() if item.target_post_id else None
        conflict = revision_conflict(item, target)
        payload["revision_conflict"] = conflict
        admin_pending = bool(target and target.status == Post.Status.PUBLISHED and pending_version(target))
        payload["admin_revision_pending"] = admin_pending
        pending = pending_version(target) if admin_pending else None
        payload["pending_admin_version_id"] = pending.pk if pending else None
        payload["preview_actions"] = {
            "can_edit": False, "can_submit": False, "revision": item.revision,
            "can_approve": not conflict and item.status == "pending_review",
            "can_approve_publish": not conflict and item.status == "pending_review",
            "can_publish": not conflict and item.status == "approved",
        }
        return Response(payload)


class StaffSubmissionPreview(PrivateStaffView):
    def get(self, request, pk):
        staff, grants, categories = access(request)
        item = get_object_or_404(StaffSubmission.objects.exclude(events__action="discard"),
                                 pk=pk, author_auth_id=staff.auth_user_id, category_slug__in=categories)
        category = get_object_or_404(Category, slug=item.category_slug, is_active=True)
        payload = submission_preview_payload(item, category, request)
        if payload.get("historical"):
            payload["preview_actions"] = {}
            return Response(payload)
        allowed = can_prepare(item, grants)
        if item.target_post_id:
            target = Post.objects.select_related("category").filter(pk=item.target_post_id).first()
            allowed = False
            if target is not None:
                try:
                    permitted_target(target, staff, grants, categories)
                    allowed = True
                except PermissionDenied:
                    pass
        conflict = revision_conflict(item, target) if item.target_post_id and allowed else (
            {"blocked": True, "message": "Original post is unavailable or access has changed."} if item.target_post_id and item.status in (*EDITABLE, "pending_review", "approved") else None)
        payload["revision_conflict"] = conflict
        payload["preview_actions"] = {
            "can_edit": allowed and not conflict and item.status in (*EDITABLE, "pending_review"),
            "can_submit": allowed and not conflict and item.status in EDITABLE and "posts.submit" in grants,
            "can_rebase": allowed and bool(conflict) and not conflict["blocked"] and item.status in (*EDITABLE, "pending_review", "approved"),
            "revision": item.revision,
        }
        return Response(payload)


class StaffPostStatistics(PrivateStaffView):
    def get(self, request, pk):
        staff, _, categories = access(request, "posts.statistics")
        post = visible_staff_post(staff, categories, pk)
        if post.status != Post.Status.PUBLISHED or not post.published_at or not post.is_active:
            raise PermissionDenied("Published active post required.")
        events = PostView.objects.filter(post=post)
        return Response({"title": post.title_en, "views": post.views_count,
                         "recorded_views": events.count(), "visitor_identities": events.values("visitor_id").distinct().count(),
                         "likes": post.likes_count, "dislikes": post.dislikes_count, "comments": post.comments_count,
                         "shares": post.shares_count, "saves": post.saves_count})


class StaffOwnPostExport(PrivateStaffView):
    """Export one permitted post, never unpublished administrator versions."""

    @transaction.atomic
    def post(self, request):
        staff, grants, categories = access(request)
        if not {"posts.export", "posts.export_others"}.intersection(grants):
            raise PermissionDenied("Post export permission is required.")
        data = request.data
        if not isinstance(data, dict) or set(data) != {"ids"}:
            raise ValidationError({"ids": "Select valid post IDs."})
        ids = data["ids"]
        if not isinstance(ids, list) or len(ids) != 1 or any(type(pk) is not int or pk <= 0 for pk in ids):
            raise ValidationError({"ids": "Select exactly one post."})
        permitted = Q(pk__in=[])
        if "posts.export" in grants:
            permitted |= Q(owner_auth_id=staff.auth_user_id)
        if "posts.export_others" in grants:
            permitted |= public_post_filter()
        posts = list(Post.objects.filter(
            pk__in=ids, category__slug__in=categories, category__is_active=True,
        ).filter(permitted).select_related("category").order_by("pk"))
        if len(posts) != len(set(ids)):
            raise PermissionDenied("One or more selected posts are not accessible.")
        from .export_reports import ExportReports
        reports = ExportReports(staff=True)
        return Response({"documents": [export_post_payload(post, include_pending=False, reports=reports) for post in posts]})


class StaffSubmissionExport(PrivateStaffView):
    def get(self, request, pk):
        staff, _, categories = access(request, "posts.export")
        item = get_object_or_404(StaffSubmission, pk=pk, author_auth_id=staff.auth_user_id, category_slug__in=categories)
        from .export_reports import fresh_document_reports
        document = dict(item.document)
        document["_reports"] = {
            "submission_id": item.pk,
            "category": item.category_slug,
            **fresh_document_reports(item.category_slug, document["post"]),
        }
        response = Response(document)
        response["Cache-Control"] = "private, no-store"
        return response


class StaffRevisionSource(PrivateStaffView):
    @transaction.atomic
    def get(self, request, post_id):
        staff, grants, categories = access(request)
        target = get_object_or_404(Post.objects.select_for_update().select_related("category"), pk=post_id)
        permitted_target(target, staff, grants, categories)
        token = target_state(target)
        document = export_post_payload(target, include_pending=False)
        result = {"document": document, "base_token": token, "admin_revision_pending": bool(pending_version(target))}
        if request.query_params.get("editor") == "1":
            result["editor_post"] = editor_payload(document)
        return Response(result)


def can_prepare(item, grants):
    """New drafts retain their original creation/import permission."""
    required = {"manual": "posts.create", "json": "posts.import", "zip": "posts.import"}
    if item.source in required:
        return required[item.source] in grants
    # Historical drafts have no source attribution. Require both grants rather than guess.
    return "posts.create" in grants and "posts.import" in grants


def checked_revision(request, item):
    if (not isinstance(request.data, dict) or type(request.data.get("revision")) is not int
            or request.data["revision"] != item.revision):
        raise ValidationError({"revision": "Submission changed. Refresh before continuing."})


class StaffSubmissionDetail(PrivateStaffView):
    def get(self, request, pk):
        staff, grants, categories = access(request)
        item = get_object_or_404(StaffSubmission, pk=pk, author_auth_id=staff.auth_user_id, category_slug__in=categories)
        allowed = False
        if item.target_post_id:
            target = Post.objects.filter(pk=item.target_post_id).select_related("category").first()
            if target:
                try:
                    permitted_target(target, staff, grants, categories)
                    allowed = True
                except PermissionDenied:
                    pass
        result = row(item, True, allow_comparison=allowed)
        if item.target_post_id and not allowed and item.status in (*EDITABLE, "pending_review", "approved"):
            result["revision_conflict"] = {"blocked": True, "message": "Original post access changed."}
            result["outdated"] = True
        result["editor_actions"] = {"can_edit": bool(item.status in EDITABLE and not result.get("revision_conflict") and not result.get("discarded") and (allowed if item.target_post_id else can_prepare(item, grants))), "can_submit": "posts.submit" in grants, "can_export": "posts.export" in grants}
        if request.query_params.get("editor") == "1":
            if not result["editor_actions"]["can_edit"]:
                raise PermissionDenied("Editor permission is required for this submission.")
            result["editor_post"] = editor_payload(item.document)
        return Response(result)

    @transaction.atomic
    def patch(self, request, pk):
        staff, grants, categories = access(request)
        item = get_object_or_404(StaffSubmission.objects.select_for_update(), pk=pk,
                                 author_auth_id=staff.auth_user_id, category_slug__in=categories)
        checked_revision(request, item)
        action = request.data.get("action")
        validate_import = action == "validate_import"
        importing = action == "import"
        if action in ("import", "validate_import"):
            if "posts.import" not in grants:
                raise PermissionDenied("Import permission is required.")
            if set(request.data) != {"revision", "action", "document"}:
                raise ValidationError({"detail": "Provide one JSON document."})
            action = "save"
        if item.status in ("published", "rejected") or (item.status == "approved" and action != "rebase") or item.events.filter(action="discard").exists():
            raise ValidationError({"status": "This submission cannot be changed."})
        if action == "rebase":
            if item.status not in (*EDITABLE, "pending_review", "approved") or not item.target_post_id:
                raise ValidationError({"status": "Only editable or under-review revisions can be updated."})
            if set(request.data) != {"revision", "action", "base_token", "choices"}:
                raise ValidationError({"detail": "Invalid comparison fields."})
            target = get_object_or_404(Post.objects.select_for_update().select_related("category"), pk=item.target_post_id)
            permitted_target(target, staff, grants, categories)
            rebase_submission(request, item, target, categories)
            item.revision += 1
            item.save()
            record(item, request, "rebase")
            return Response(row(item, True))
        if action == "withdraw":
            if item.status != "pending_review":
                raise ValidationError({"status": "Only submissions awaiting review can be withdrawn."})
        elif action != "discard" and item.status not in EDITABLE:
            raise ValidationError({"status": "Withdraw the submission before editing."})
        allowed_fields = ({"revision", "action", "editor_post"} if "editor_post" in request.data else {"revision", "action", "document"}) if action == "save" else {"revision", "action"}
        if set(request.data) != allowed_fields:
            raise ValidationError({"detail": "Invalid submission action fields."})
        if action == "discard":
            if "posts.delete_own_drafts" not in grants:
                raise PermissionDenied("Discard drafts permission is required.")
            # Keep attribution and audit, even when staff discards a draft.
            item.status = "rejected"
        else:
            target = None
            if item.target_post_id:
                target = get_object_or_404(Post.objects.select_for_update().select_related("category"), pk=item.target_post_id)
                permitted_target(target, staff, grants, categories)
                if not base_matches(item, target):
                    raise ValidationError({"detail": "Original post changed. Start a fresh revision."})
            elif not can_prepare(item, grants):
                raise PermissionDenied("Content preparation permission is required.")
            if action == "withdraw":
                item.status = "draft"
                item.reviewed_by_auth_id = ""
            elif action == "save":
                document = editor_document(item.category_slug, request.data["editor_post"]) if "editor_post" in request.data else request.data["document"]
                category, writer = validate_document(request, document, categories, target)
                if category.slug != item.category_slug:
                    raise ValidationError({"category": "Create a new submission to change category."})
                if validate_import:
                    return Response({"id": item.pk, "title": writer.validated_data["title_en"], "slug": writer.validated_data["slug"], "category": category.slug, "revision": item.revision, "action": "unchanged" if item.document == document else "replace"})
                # Identical saves are not content revisions or workflow events.
                if item.document == document:
                    result = row(item, True)
                    if importing:
                        result["action"] = "unchanged"
                    return Response(result)
                # Autosave changes the working document and workflow revision, not its content label.
                item.document = document
                item.title = writer.validated_data["title_en"]
                item.slug = writer.validated_data["slug"]
            elif action == "submit":
                if "posts.submit" not in grants:
                    raise PermissionDenied("Submit for review permission is required.")
                validate_document(request, item.document, categories, target)
                item.status = "pending_review"
            else:
                raise ValidationError({"action": "Unsupported action."})
        item.revision += 1
        item.save()
        record(item, request, action)
        return Response(row(item, True))


class AdminStaffSubmissions(PrivateAdminView):
    def get(self, request):
        return listing(request, StaffSubmission.objects.all(), admin=True)


def publish(request, item):
    approved = item.events.filter(action="approve", revision=item.revision).first()
    if approved is None or approved.document != item.document or approved.actor_auth_id != item.reviewed_by_auth_id:
        raise ValidationError({"detail": "Approved snapshot no longer matches. Request a new review."})
    target = None
    if item.target_post_id:
        target = get_object_or_404(Post.objects.select_for_update().select_related("category"), pk=item.target_post_id)
        if not base_matches(item, target):
            raise ValidationError({"detail": "Original post changed after submission. Request a fresh revision."})
        if not target.category.is_active or not target.is_active or target.status in (Post.Status.ARCHIVED, Post.Status.REJECTED):
            raise ValidationError({"detail": "The original post is inactive, archived, rejected, or its category is unavailable."})
        pending = pending_version(target) if target.status == Post.Status.PUBLISHED else None
        if request.data.get("preserve_admin_draft") != (pending.pk if pending else None):
            raise ValidationError({"detail": "An administrator draft is pending. Confirm the exact draft to preserve before publication.", "pending_admin_version_id": pending.pk if pending else None})
    category, writer = validate_document(request, item.document, [item.category_slug], target)
    previous_status = target.status if target else ""
    previous_path = public_post_path(target) if target else None
    previous_google = google_indexing_snapshot(target) if target else None
    parents = published_workflow_parent_ids(target) if target and is_public_workflow_post(target) else set()
    now = timezone.now()
    actor = str(request.user.id)
    previous_major = post_pair(target)[0] if target else 0
    if target:
        baseline(target, PostWriteSerializer(target).data, actor)
        post = writer.save()
    else:
        post = writer.save(category=category, owner_auth_id=item.author_auth_id,
                           author_label=item.author_label or "Unknown staff")
    post.status = Post.Status.PUBLISHED
    post.published_at = now
    post.published_by_auth_id = actor
    post.reviewed_at = now
    post.reviewed_by_auth_id = item.reviewed_by_auth_id
    post.approved_at = now
    post.approved_by_auth_id = item.reviewed_by_auth_id
    post.review_note = item.review_note
    post.save(update_fields=["status", "published_at", "published_by_auth_id", "reviewed_at", "reviewed_by_auth_id",
                             "approved_at", "approved_by_auth_id", "review_note", "updated_at"])
    version = publish_snapshot(post, PostWriteSerializer(post).data, actor, now,
                               author=item.author_auth_id, previous_major=previous_major,
                               pair=(item.content_major, item.content_minor))
    item.content_major, item.content_minor = version.content_major, version.content_minor
    PostStatusHistory.objects.create(post=post, previous_status=previous_status, new_status=Post.Status.PUBLISHED,
                                     changed_by_auth_id=actor, note=f"Published approved staff submission {item.pk}.")
    current = published_workflow_parent_ids(post) if is_public_workflow_post(post) else set()
    propagate_parent_publication(parents | current, now)
    queue_indexnow(post, previous_path, parents | current)
    queue_google_indexing(post, previous_google)
    return post


class AdminStaffSubmissionDetail(PrivateAdminView):
    def get(self, request, pk):
        item = get_object_or_404(StaffSubmission, pk=pk)
        result = row(item, True, allow_comparison=True)
        target = Post.objects.filter(pk=item.target_post_id).first() if item.target_post_id else None
        pending = pending_version(target) if target and target.status == Post.Status.PUBLISHED else None
        result["pending_admin_version_id"] = pending.pk if pending else None
        return Response(result)

    def patch(self, request, pk):
        try:
            with transaction.atomic():
                item = get_object_or_404(StaffSubmission.objects.select_for_update(), pk=pk)
                checked_revision(request, item)
                if set(request.data) - {"revision", "action", "note", "preserve_admin_draft"}:
                    raise ValidationError({"detail": "Invalid review fields."})
                action = request.data.get("action")
                if "preserve_admin_draft" in request.data and (action not in ("publish", "approve_publish") or type(request.data["preserve_admin_draft"]) is not int):
                    raise ValidationError({"detail": "Invalid draft preservation confirmation."})
                note = request.data.get("note", "")
                if not isinstance(note, str) or len(note) > 4000:
                    raise ValidationError({"note": "Review note must be at most 4000 characters."})
                transitions = {
                    ("pending_review", "approve"): "approved",
                    ("pending_review", "approve_publish"): "published",
                    ("approved", "reopen"): "pending_review",
                    ("pending_review", "request_changes"): "changes_requested",
                    ("pending_review", "reject"): "rejected",
                    ("approved", "request_changes"): "changes_requested",
                    ("approved", "publish"): "published",
                }
                next_status = transitions.get((item.status, action)) if isinstance(action, str) else None
                if not next_status:
                    raise ValidationError({"action": "Invalid review transition."})
                if action in ("request_changes", "reject", "reopen") and not note.strip():
                    raise ValidationError({"note": "Provide feedback for the staff member."})
                if action in ("approve", "approve_publish"):
                    if item.target_post_id:
                        target = get_object_or_404(Post.objects.select_for_update().select_related("category"), pk=item.target_post_id)
                        if not base_matches(item, target):
                            raise ValidationError({"detail": "Original post changed after submission. Request a fresh revision."})
                    submitted = item.events.filter(action="submit", revision=item.revision).first()
                    if submitted is None or submitted.document != item.document:
                        raise ValidationError({"detail": "Submitted snapshot no longer matches. Request a new submission."})
                if action == "approve_publish":
                    item.status = "approved"
                    item.reviewed_by_auth_id = str(request.user.id)
                    item.review_note = note.strip()
                    item.revision += 1
                    item.save()
                    record(item, request, "approve", note.strip())
                if action in ("publish", "approve_publish"):
                    post = publish(request, item)
                    item.published_post_id = post.pk
                else:
                    item.reviewed_by_auth_id = str(request.user.id)
                    item.review_note = note.strip()
                item.status = next_status
                item.revision += 1
                if action == "reopen":
                    item.reviewed_by_auth_id = ""
                item.save()
                record(item, request, "publish" if action == "approve_publish" else action, note.strip())
                if action == "reopen":
                    record(item, request, "submit", "Reopened for administrator review.")
                return Response(row(item, True))
        except IntegrityError as exc:
            raise ValidationError({"detail": "Publication conflicts with existing content. Review again."}) from exc
