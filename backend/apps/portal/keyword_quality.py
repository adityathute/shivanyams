"""Observable keyword repetition, not a search-ranking or spam classifier."""
from html import unescape
import re

from .post_table_metadata import normalize

LANGUAGES = ("en", "mr", "hi")


def adjacent_repetitions(tokens, phrase):
    """Maximum consecutive copies of a complete token phrase."""
    size = len(phrase)
    best = run = 0
    index = 0
    while index <= len(tokens) - size:
        if tokens[index:index + size] == phrase:
            run += 1
            best = max(best, run)
            index += size
        else:
            run = 0
            index += 1
    return best


def keyword_notes(data):
    tags = data.get("meta_keywords")
    if not isinstance(tags, list):
        return []
    phrases = sorted({tuple(normalize(tag).split()) for tag in tags if isinstance(tag, str)})
    phrases = [list(p) for p in phrases if 1 <= len(p) <= 8 and len(" ".join(p)) >= 4][:40]
    notes = []
    for language in LANGUAGES:
        for field in ("title", "summary", "body", "meta_title", "meta_description"):
            raw = data.get(f"{field}_{language}")
            if not isinstance(raw, str):
                continue
            text = unescape(re.sub(r"<[^>]*>", " ", raw))
            text = re.sub(r"https?://\S+", " ", text)
            tokens = normalize(text).split()
            for phrase in phrases:
                run = adjacent_repetitions(tokens, phrase)
                if run >= 3:
                    notes.append(f"Review keyword repetition ({language}, {field}): {' '.join(phrase)} appears {run} consecutive times")
                    if len(notes) >= 12:
                        return notes
    return notes
