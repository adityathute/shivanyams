"""Compare explicitly labelled numeric facts in aligned translations.
No inference from unrelated numbers, and no external factual verification.
"""
import re
from decimal import Decimal
from html import unescape

DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")
NUMBER = r"(?<![\d.,/\-])([0-9]+(?:,[0-9]{2,3})*(?:\.[0-9]+)?)(?![\d.,/\-])"
VACANCIES = re.compile(NUMBER + r"\s*(?:vacancies\b|posts\b|पदे(?!\w)|रिक्त\s+पदे(?!\w)|पदों(?!\w)|पद(?!\w)|रिक्तियां(?!\w)|रिक्तियाँ(?!\w))", re.IGNORECASE)
MONEY = re.compile(r"(?:₹|Rs\.?\s+|INR\s+)" + r"\s*" + NUMBER + r"(?!\s*(?:lakh|crore|thousand|लाख|कोटी|करोड़|हजार|हज़ार))", re.IGNORECASE)
PERCENT = re.compile(NUMBER + r"\s*%")
PATTERNS = (("vacancy/post count", VACANCIES), ("rupee amount", MONEY), ("percentage", PERCENT))
LANGUAGES = ("en", "mr", "hi")


def facts(value, pattern):
    if not isinstance(value, str):
        return set()
    text = unescape(re.sub(r"<[^>]*>", " ", value)).translate(DIGITS)
    text = re.sub(r"https?://\S+", " ", text)
    return {Decimal(match.group(1).replace(",", "")) for match in pattern.finditer(text)}


def consistency_notes(data):
    """Compare explicit facts only in the same field, when both contain one value.
    Multiple numbers may refer to different groups or dates; leave them to manual review.
    """
    notes = []
    for field in ("title", "summary", "body", "meta_title", "meta_description"):
        for label, pattern in PATTERNS:
            values = {lang: facts(data.get(f"{field}_{lang}"), pattern) for lang in LANGUAGES}
            comparable = {lang: next(iter(found)) for lang, found in values.items() if len(found) == 1}
            if len(set(comparable.values())) > 1:
                evidence = ", ".join(f"{lang.upper()}={format(value, 'f')}" for lang, value in comparable.items())
                notes.append(f"Review {field} {label} across languages: {evidence}; confirm official facts")
    return notes
