"""Conservative title-based signals; never assert that a deadline changed."""

import re
import unicodedata

PATTERNS = (
    ("date_extension", re.compile(r"extension|extended|last date.{0,30}extend|मुदतवाढ|मुदत वाढ|तिथि विस्तार|अंतिम तिथि बढ़", re.IGNORECASE)),
    ("correction", re.compile(r"corrigendum|correction|rectification|शुद्धिपत्र|शुद्धीपत्र|दुरुस्ती|संशोधन|शुद्धिपत्रक", re.IGNORECASE)),
    ("rescheduled", re.compile(r"reschedul|postpon|revised schedule|स्थगित|पुढे ढकल|पुनर्निर्धारित|सुधारित वेळापत्रक", re.IGNORECASE)),
    ("cancellation", re.compile(r"cancell?ation|cancelled|canceled|रद्द|निरस्त", re.IGNORECASE)),
    ("amendment", re.compile(r"amendment|addendum|revised|सुधारणा|परिशिष्ट|संशोधित", re.IGNORECASE)),
)


def normalize(value):
    return " ".join(unicodedata.normalize("NFC", value).casefold().split())


def amendment_signals(title):
    return [key for key, pattern in PATTERNS if pattern.search(normalize(title))]


def title_changed(previous, current):
    return normalize(previous) != normalize(current)
