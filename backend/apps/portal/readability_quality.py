"""Saved-text readability prompts; rendered layout requires browser review."""
import re
from html import unescape

BLOCK_END = re.compile(r"</(?:p|div|li|h[1-6]|tr|blockquote|section)\s*>|<br\s*/?\s*>", re.IGNORECASE)
URL = re.compile(r"https?://\S+", re.IGNORECASE)


def readability_notes(data):
    notes = []
    for lang in ("en", "mr", "hi"):
        body = data.get(f"body_{lang}")
        if not isinstance(body, str) or not body.strip():
            continue
        text = BLOCK_END.sub("\n", body)
        text = unescape(re.sub(r"<[^>]*>", " ", text))
        paragraphs = [p.strip() for p in text.splitlines() if p.strip()]
        long_blocks = []
        for index, paragraph in enumerate(paragraphs, 1):
            words = URL.sub(" ", paragraph).split()
            if len(words) >= 180:
                long_blocks.append(str(index))
        if long_blocks:
            notes.append(f"Review long unbroken body blocks ({lang}): {', '.join(long_blocks[:3])}; split at useful topic boundaries")
        # Markdown headings without a heading label are usually unfinished.
        if any(re.fullmatch(r"\s*#{1,6}\s*", p) for p in paragraphs):
            notes.append(f"Review empty Markdown heading ({lang}, body)")
        # Only flag literal repeated spaces within prose, not indentation,
        # and not URLs or tabular data.
        if any(re.search(r"\S {5,}\S", URL.sub(" ", p))
               for p in paragraphs if "|" not in p and "\t" not in p):
            notes.append(f"Review excessive internal spacing ({lang}, body)")
    return notes
