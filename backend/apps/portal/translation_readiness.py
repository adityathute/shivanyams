"""Non-scoring translation readiness observations. No indexing approval."""
import re
import unicodedata
from html import unescape

LOCAL_SCRIPT = re.compile(r"[\u0904-\u0939\u0958-\u0961]")


def _text(value):
    if not isinstance(value, str):
        return ""
    return " ".join(unicodedata.normalize("NFC", unescape(re.sub(r"<[^>]*>", " ", value))).lower().split())


def translation_notes(data):
    """Report only field-level observations; technical words are allowed."""
    notes = []
    for lang in ("mr", "hi"):
        label = lang.upper()
        for field in ("title", "summary", "body"):
            english = _text(data.get(f"{field}_en"))
            local = _text(data.get(f"{field}_{lang}"))
            if not local:
                if english or field == "title":
                    notes.append(f"{label}: missing translated {field}; review before localized indexing")
            elif english and local == english:
                notes.append(f"{label}: {field} matches English; review possible fallback")
            elif not LOCAL_SCRIPT.search(local):
                notes.append(f"{label}: {field} lacks Devanagari text; review language")
    return notes
