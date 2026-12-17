# File Location: shivanyams/backend/apps/portal/admin_identity.py
# Repository Commit: 94f0ec746b4bb77d6cae3b0ddda78a47607286f3
# Cleanup Status: Cleanup Pending
# Cleanup Info: Verified identity snapshots and admin-only display fallback. Runtime tests pending.
from collections.abc import Mapping

from django.db.models import F, OuterRef, Subquery, Value
from django.db.models.functions import Coalesce, NullIf

from .models import AdminIdentity, NewsletterSubscription, PortalStaff, PostVersion


def capture_admin_identity(user):
    """Capture only verified Auth fields, never public request payload values."""
    auth_id = str(user.id)
    if not auth_id or len(auth_id) > 128:
        return
    data = user.auth_data
    if not isinstance(data, dict):
        return
    sources = [data] + [data[key] for key in ("user", "profile", "data") if isinstance(data.get(key), dict)]

    def value(key):
        return next((source[key].strip() for source in sources if isinstance(source.get(key), str) and source[key].strip()), "")

    name = " ".join(part for part in (value("first_name"), value("last_name")) if part)
    email = value("email")
    # Avoid replacing a known profile from an incomplete response.
    if not email:
        return
    name, email = name[:240], email[:254]
    existing, created = AdminIdentity.objects.get_or_create(
        auth_user_id=auth_id, defaults={"full_name": name, "email": email},
    )
    if not created and (existing.full_name != name or existing.email != email):
        AdminIdentity.objects.filter(pk=auth_id).update(full_name=name, email=email)


def enrich_admin_identities(payload):
    """Resolve display fields only in explicitly administrator-only GET responses."""
    rows = []

    def collect(value):
        if isinstance(value, Mapping):
            rows.append(value)
            for child in value.values():
                collect(child)
        elif isinstance(value, (list, tuple)):
            for child in value:
                collect(child)

    collect(payload)
    ids = {str(row[key]) for row in rows for key in ("auth_user_id", "user_auth_id", "reporter_auth_id") if row.get(key)}
    if not ids:
        return payload
    profiles = AdminIdentity.objects.in_bulk(ids)
    emails = {}
    for subscription in NewsletterSubscription.objects.filter(user_auth_id__in=ids).exclude(email="").order_by("-updated_at").values("user_auth_id", "email"):
        emails.setdefault(subscription["user_auth_id"], subscription["email"])
    placeholders = {"member", "user", "registered user", "registered member", "guest", "unknown user", "anonymous", "anonymous visitor"}

    def display(row, key, auth_id, email_key):
        profile = profiles.get(auth_id)
        current = str(row.get(key) or "").strip()
        email = (profile.email if profile else "") or str(row.get(email_key) or "").strip() or emails.get(auth_id, "")
        if profile:
            label = profile.full_name or email
        else:
            label = current if current.lower() not in placeholders else ""
            label = label or email
        if email:
            row[email_key] = email
        row[key] = label or "Registered user"
        return row[key]

    for row in rows:
        auth_id = str(row.get("auth_user_id") or row.get("user_auth_id") or "")
        reporter_id = str(row.get("reporter_auth_id") or "")
        if auth_id:
            for key in ("full_name", "user_full_name", "user_name", "author_name"):
                if key in row:
                    label = display(row, key, auth_id, "user_email")
                    if key == "user_name" and "visitor_label" in row:
                        row["visitor_label"] = label
        if reporter_id and "reporter_name" in row:
            display(row, "reporter_name", reporter_id, "reporter_email")
    return payload


class AdminIdentityDisplayMixin:
    """Only use on views guarded by IsPortalAdmin."""

    def finalize_response(self, request, response, *args, **kwargs):
        if request.method == "GET" and 200 <= response.status_code < 300 and hasattr(response, "data"):
            enrich_admin_identities(response.data)
        return super().finalize_response(request, response, *args, **kwargs)


def verified_author_name(user, fallback="Unknown"):
    data = getattr(user, "auth_data", {})
    if isinstance(data, dict):
        sources = [data] + [data[key] for key in ("user", "profile", "data") if isinstance(data.get(key), dict)]
        for source in sources:
            name = " ".join(source[key].strip() for key in ("first_name", "last_name")
                            if isinstance(source.get(key), str) and source[key].strip())
            if name:
                return name[:240]
            if isinstance(source.get("full_name"), str) and source["full_name"].strip():
                return source["full_name"].strip()[:240]
    return fallback[:240]


def author_names(fallbacks):
    """Private author labels; never expose cached email addresses."""
    ids = {identity for identity in fallbacks if identity}
    profiles = AdminIdentity.objects.in_bulk(ids)
    staff = PortalStaff.objects.in_bulk(ids)
    return {
        identity: (profiles[identity].full_name if identity in profiles else "")
        or (staff[identity].display_name if identity in staff else "")
        or fallbacks[identity] or "Unknown"
        for identity in ids
    }


def enrich_post_authors(rows, posts):
    """Keep original creator, published revision author and publisher separate."""
    posts = {post.pk: post for post in posts}
    live = {}
    for version in PostVersion.objects.filter(post_id__in=posts, is_published=True).only(
        "post_id", "created_by_auth_id", "published_by_auth_id", "version_number",
    ).order_by("post_id", "-version_number"):
        live.setdefault(version.post_id, version)
    fallbacks = {post.owner_auth_id: post.author_label for post in posts.values()}
    for version in live.values():
        fallbacks.setdefault(version.created_by_auth_id, "")
        fallbacks.setdefault(version.published_by_auth_id, "")
    names = author_names(fallbacks)
    for row in rows:
        post = posts.get(row["id"])
        if not post:
            continue
        row["author_label"] = names.get(post.owner_auth_id, post.author_label or "Unknown")
        version = live.get(post.pk)
        row["revision_author_label"] = names.get(version.created_by_auth_id, "Unknown") if version else row["author_label"]
        row["publisher_label"] = names.get(version.published_by_auth_id, "Unknown") if version else None


def author_name_expression(identity, fallback):
    """Resolve a name within the enclosing SQL statement, without extra queries."""
    profile = AdminIdentity.objects.filter(auth_user_id=OuterRef(identity)).values("full_name")[:1]
    staff = PortalStaff.objects.filter(auth_user_id=OuterRef(identity)).values("display_name")[:1]
    return Coalesce(NullIf(Subquery(profile), Value("")), NullIf(Subquery(staff), Value("")), fallback)


def annotate_post_authors(queryset):
    """Compact admin listing keeps its single-query contract."""
    versions = PostVersion.objects.filter(post_id=OuterRef("pk"), is_published=True).order_by("-version_number")
    versions = versions.annotate(
        resolved_revision_author=author_name_expression("created_by_auth_id", Value("Unknown")),
        resolved_publisher=author_name_expression("published_by_auth_id", Value("Unknown")),
    )
    return queryset.annotate(
        resolved_owner=author_name_expression("owner_auth_id", Coalesce(NullIf(F("author_label"), Value("")), Value("Unknown"))),
        resolved_revision_id=Subquery(versions.values("created_by_auth_id")[:1]),
        resolved_publisher_id=Subquery(versions.values("published_by_auth_id")[:1]),
        resolved_revision_author=Subquery(versions.values("resolved_revision_author")[:1]),
        resolved_publisher=Subquery(versions.values("resolved_publisher")[:1]),
    )
