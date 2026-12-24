"""Category-aware content value observations; no word-count or ranking verdict."""
import re
from html import unescape

from .content_quality_checks import CATEGORY_FIELDS, PLACEHOLDER_TEXT, present
from .post_table_metadata import normalize

LANGUAGES = ("en", "mr", "hi")


def useful_text(value):
    if not isinstance(value, str):
        return ""
    text = normalize(unescape(re.sub(r"<[^>]*>", " ", value)))
    return text if text and text not in PLACEHOLDER_TEXT else ""


def usable(value):
    """Ignore empty containers, placeholders and inactive structured rows."""
    if isinstance(value, str):
        return bool(useful_text(value))
    if isinstance(value, list):
        return any(usable(item) for item in value)
    if isinstance(value, dict):
        return value.get("is_active") is not False and any(
            usable(item) for key, item in value.items()
            if key not in ("id", "is_active", "order", "sort_order", "position", "type", "post_number")
        )
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def value_notes(category, data, details, narrative_by_language):
    """Flag observable weak evidence separately from the existing V7 score."""
    notes = []
    # Existing completeness checks identify absent fields. These identify
    # fields that look populated but contain no usable saved evidence.
    for group in CATEGORY_FIELDS.get(category, ()):
        values = [details.get(key) for field in group
                  for key in (field, *(f"{field}_{lang}" for lang in LANGUAGES))]
        if any(present(value) for value in values) and not any(usable(value) for value in values):
            notes.append("Review empty or placeholder-only structured evidence: " + " / ".join(group))
    # Guides should provide some explanation beyond the headline and summary.
    # A concise but distinct step or structured explanation is sufficient.
    # Brief job/result/admit notices are deliberately exempt.
    if category == "guides":
        for lang in LANGUAGES:
            intro = {useful_text(data.get(f"{field}_{lang}")) for field in ("title", "summary")}
            narrative = {useful_text(part) for part in narrative_by_language.get(lang, ())}
            narrative.discard("")
            if narrative and narrative <= intro:
                notes.append(f"Review guide narrative ({lang}): repeats title or summary without additional explanation")
    return notes

# Advisory prompts for practical information not captured by the existing
# mandatory-field checks. Narrative text may provide the missing explanation.
def practical_value_notes(category, data, details):
    notes = []

    def has_text(*fields):
        return any(usable(details.get(key)) for field in fields
                   for key in (field, *(f"{field}_{lang}" for lang in LANGUAGES)))

    if category == "jobs" and details.get("applications_open") is True:
        if not has_text("application_process", "instructions", "application_instructions"):
            notes.append("Review practical application steps; check narrative or official instructions")
        if not usable(data.get("required_documents")) and not has_text("required_documents"):
            notes.append("Review application document checklist; confirm which documents are actually required")
    if (category == "schemes" and details.get("scheme_status") == "open"
            and details.get("application_mode") != "not_required"
            and not usable(data.get("required_documents")) and not has_text("required_documents")):
        notes.append("Review practical scheme document checklist; verify applicable requirements")
    if category in ("admit-cards", "results"):
        if not has_text("required_credentials"):
            notes.append("Review credentials needed to access the notice or individual record; may not be required for public lists")
        if not has_text("important_instructions", "instructions", "download_instructions"):
            notes.append("Review visitor next steps after download or result checking; include only applicable official instructions")
    return notes
