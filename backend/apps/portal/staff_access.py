"""Validate portal-local staff grants and describe currently implemented capabilities."""

from rest_framework.exceptions import ValidationError

STAFF_PERMISSIONS = (
    "posts.create", "posts.edit_own", "posts.edit_others", "posts.import",
    "posts.delete_own_drafts", "posts.submit", "posts.export", "content_hub.access",
    "tags.manage", "contact.manage", "comments.manage", "questions.manage",
    "tags.manage.delegated",
    "contact.manage.delegated",
    "comments.manage.delegated",
    "questions.manage.delegated",
    "reports.manage.delegated",
    "reports.manage", "statistics.website", "posts.statistics", "seo.correct", "tags.view", "contact.summary", "comments.view", "questions.view", "reports.view",
)
IMPLEMENTED_STAFF_PERMISSIONS = (
    "tags.manage.delegated", "contact.manage.delegated", "comments.manage.delegated", "questions.manage.delegated", "reports.manage.delegated",
    "posts.create", "posts.edit_own", "posts.edit_others", "posts.import",
    "posts.delete_own_drafts", "posts.submit", "posts.export", "statistics.website", "posts.statistics", "content_hub.access", "seo.correct", "tags.view", "contact.summary", "comments.view", "questions.view", "reports.view",
)
STAFF_CATEGORIES = (
    "jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools",
)

# Presets are explicit, portal-local ceilings; no role confers Auth admin.
ROLE_PRESETS = {
    "administrator": ("tags.manage.delegated", "contact.manage.delegated", "comments.manage.delegated", "questions.manage.delegated", "reports.manage.delegated", "posts.create", "posts.edit_own", "posts.edit_others", "posts.import", "posts.delete_own_drafts", "posts.submit", "posts.export", "statistics.website", "posts.statistics", "content_hub.access", "seo.correct", "tags.view", "contact.summary", "comments.view", "questions.view", "reports.view"),
    "manager": ("posts.create", "posts.edit_own", "posts.edit_others", "posts.import", "posts.submit", "posts.statistics", "content_hub.access"),
    "post_editor": ("posts.create", "posts.edit_own", "posts.import", "posts.submit"),
    "seo_manager": ("seo.correct", "content_hub.access"),
    "statistics": ("statistics.website", "posts.statistics"),
    "viewer": ("content_hub.access",),
    "family_member": ("content_hub.access",),
    "custom": (),
}
ROLE_LABELS = {"administrator":"Administrator","manager":"Manager","post_editor":"Post Editor","seo_manager":"SEO Manager","statistics":"Statistics","viewer":"Viewer","family_member":"Family Member","custom":"Custom"}
ROLE_CEILINGS = {**ROLE_PRESETS, "custom": STAFF_PERMISSIONS}


def validate_role(value):
    if not isinstance(value, str) or value not in ROLE_PRESETS:
        raise ValidationError({"role": "Select an assignable portal role."})
    return value


def validate_role_permissions(role, permissions):
    if not set(permissions).issubset(ROLE_CEILINGS[role]):
        raise ValidationError({"permissions": "Permission exceeds this role. Choose Custom for individually configured access."})


def valid_identity(value):
    return (
        isinstance(value, str) and 0 < len(value) <= 128
        and value == value.strip() and value.isprintable()
    )


def validate_grants(values, allowed, field):
    if (not isinstance(values, list) or len(values) > len(allowed)
            or any(not isinstance(value, str) or value not in allowed for value in values)
            or len(set(values)) != len(values)):
        raise ValidationError({field: "Use unique supported values only."})
    return [value for value in allowed if value in values]


def configured_grants(staff):
    """Fail closed for invalid stored data and inactive profiles."""
    if staff is None or not staff.is_active:
        return [], []
    try:
        permissions = validate_grants(staff.permissions, STAFF_PERMISSIONS, "permissions")
        categories = validate_grants(staff.categories, STAFF_CATEGORIES, "categories")
    except ValidationError:
        return [], []
    role = getattr(staff, "role", "custom")
    if role not in ROLE_CEILINGS:
        return [], []
    return [value for value in permissions if value in ROLE_CEILINGS[role]], categories


def effective_grants(staff):
    """Single capability boundary for portal-local roles and future presets."""
    permissions, categories = configured_grants(staff)
    return [value for value in permissions if value in IMPLEMENTED_STAFF_PERMISSIONS], categories
