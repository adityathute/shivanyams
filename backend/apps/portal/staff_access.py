"""Validate portal-local staff grants and describe currently implemented capabilities."""

from rest_framework.exceptions import ValidationError

STAFF_PERMISSIONS = (
    "posts.create", "posts.edit_own", "posts.edit_others", "posts.import",
    "posts.delete_own_drafts", "posts.submit", "posts.export", "content_hub.access",
    "tags.manage", "contact.manage", "comments.manage", "questions.manage",
    "reports.manage", "statistics.website", "posts.statistics",
)
IMPLEMENTED_STAFF_PERMISSIONS = (
    "posts.create", "posts.edit_own", "posts.edit_others", "posts.import",
    "posts.delete_own_drafts", "posts.submit", "posts.export", "statistics.website", "posts.statistics",
)
STAFF_CATEGORIES = (
    "jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools",
)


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
    return permissions, categories


def effective_grants(staff):
    """Single capability boundary for portal-local roles and future presets."""
    permissions, categories = configured_grants(staff)
    return [value for value in permissions if value in IMPLEMENTED_STAFF_PERMISSIONS], categories
