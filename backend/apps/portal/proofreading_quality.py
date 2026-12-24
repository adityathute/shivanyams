"""Conservative multilingual proofreading hints, not a full grammar engine."""
import re
import unicodedata
from html import unescape

# Narrow, high-confidence English misspellings; no dictionary rejection of names.
EN_TYPOS = {"aplication": "application", "recieve": "receive",
            "recieved": "received", "eligibilty": "eligibility",
            "goverment": "government", "recuritment": "recruitment",
            "sucessfully": "successfully"}
WORD = re.compile(r"[^\W\d_]+(?:[\u0900-\u0903\u093a-\u094f\u0951-\u0957\u0962-\u0963][^\W\d_]*)*", re.UNICODE)
URL = re.compile(r"https?://\S+|[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}", re.IGNORECASE)


def proofreading_hints(value, language):
    if not isinstance(value, str) or not value.strip():
        return []
    text = unicodedata.normalize("NFC", unescape(re.sub(r"<[^>]*>", " ", value)))
    text = URL.sub(" ", text)
    hints = []
    previous = None
    previous_end = 0
    for match in WORD.finditer(text):
        word = match.group().casefold()
        # Only adjacent words separated by whitespace, not punctuation or dates.
        if (word == previous and len(word) >= 3 and
                text[previous_end:match.start()].isspace()):
            hints.append("Possible repeated word: " + word)
        if language == "en" and word in EN_TYPOS:
            hints.append("Possible spelling error: " + word + " → " + EN_TYPOS[word])
        previous, previous_end = word, match.end()
    if "\ufffd" in text:
        hints.append("Replacement character detected; review text encoding")
    if re.search(r"[!?]{3,}", text):
        hints.append("Review excessive repeated punctuation")
    return list(dict.fromkeys(hints))[:5]


def proofreading_notes(data):
    notes = []
    for language in ("en", "mr", "hi"):
        for field in ("title", "summary", "body", "meta_title", "meta_description"):
            key = f"{field}_{language}"
            for hint in proofreading_hints(data.get(key), language):
                notes.append(f"{language.upper()} {field}: {hint}")
    return notes
