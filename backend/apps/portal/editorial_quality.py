"""Observable editorial defects, not AI authorship, factual or policy verdicts."""
import re

from .post_table_metadata import normalize

# Narrow patterns for unfinished editorial output. Do not flag ordinary words
# such as "AI", "official website", "not specified", or "check the notice".
DRAFT_MARKERS = re.compile(
    r"^(?:as an ai language model\b|here is (?:the |your )?(?:requested |corrected |updated )?"
    r"(?:json|markdown|import ready json)(?:\s|$)|"
    r"(?:insert|replace with|fill in) (?:the )?(?:official )?"
    r"(?:url|link|date|fee|amount|name|details|information)(?: here)?$)"
)
BRACKET_MARKER = re.compile(
    r"\[(?:insert|add|replace with|fill in)\s+(?:the\s+)?"
    r"(?:official\s+)?(?:url|link|date|fee|amount|name|details|information)(?:\s+here)?\]",
    re.IGNORECASE,
)

# Deliberately narrow phrases addressed to the editor rather than the visitor.
LOCAL_DRAFT_MARKERS = (
    "येथे अधिकृत लिंक टाका", "येथे अर्जाची तारीख टाका",
    "येथे माहिती भरा", "येथे तपशील भरा",
    "यहाँ आधिकारिक लिंक डालें", "यहाँ आवेदन की तारीख डालें",
    "यहाँ जानकारी भरें", "यहाँ विवरण जोड़ें",
)
# A standalone sentence like this may be legitimate, but contributes little
# on its own. Do not match fragments inside factual instructions.
GENERIC_SENTENCES = (
    "This is a great opportunity for eligible candidates",
    "This is an important update for all candidates",
    "ही पात्र उमेदवारांसाठी एक उत्तम संधी आहे",
    "ही सर्व उमेदवारांसाठी एक महत्त्वाची माहिती आहे",
    "यह पात्र उम्मीदवारों के लिए एक सुनहरा अवसर है",
    "यह सभी उम्मीदवारों के लिए एक महत्वपूर्ण सूचना है",
)
LOCAL_DRAFT_NORMALIZED = frozenset(map(normalize, LOCAL_DRAFT_MARKERS))
GENERIC_NORMALIZED = frozenset(map(normalize, GENERIC_SENTENCES))


def filler_observations(locations):
    """Advisory evidence, not a measure of AI authorship or overall value."""
    return [paths[0] for text, paths in sorted(locations.items())
            if text in GENERIC_NORMALIZED and paths][:3]


MANUAL_EDITORIAL_CHECKS = (
    "Original, useful explanation specific to this page and its visitor's task",
    "Official source, applicable dates, eligibility, fees and restrictions verified",
    "All language versions preserve the same confirmed facts",
    "AI-assisted drafting reviewed by an editor; no invented experience, sources or facts",
    "No generic filler, copied source material without added value, or misleading claims",
    "Copyright and permissions; prohibited or restricted content reviewed",
    "Public page renders the intended content, links and functionality",
)


def draft_artifact(text):
    if not isinstance(text, str):
        return False
    return bool(DRAFT_MARKERS.match(normalize(text)) or BRACKET_MARKER.search(text)
                or normalize(text) in LOCAL_DRAFT_NORMALIZED)


def editorial_severity(issue):
    text = issue.casefold()
    if text.startswith((
        "review failed seo", "review seo guidance", "review portal tags",
        "similar topic titles", "shared title, summary or seo metadata",
    )):
        return None
    if text.startswith((
        "missing title", "missing summary", "placeholder", "missing category",
        "no valid source", "invalid link syntax", "invalid structured date",
        "invalid guide section", "invalid interactive tool", "duplicate job post",
        "job vacancy total", "review expired application", "review missing online application url",
        "exact normalized narrative", "review possible draft artifact",
        "missing guide sections and body",
    )):
        return "high"
    # A language-specific absence can be legitimate shared structured content.
    # Keep this as review unless no substantive text exists in any language.
    if text.startswith("missing substantive narrative in all languages"):
        return "high"
    return "review"


def editorial_priority(issues):
    severities = {editorial_severity(issue) for issue in issues}
    return "High" if "high" in severities else "Review" if "review" in severities else "No flags"
