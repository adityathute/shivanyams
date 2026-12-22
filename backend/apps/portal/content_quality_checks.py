"""Evidence-based editorial checks; no writes, network or invented policy scores."""
from collections import defaultdict
from datetime import date
from hashlib import sha256
from urllib.parse import urlsplit

from .post_table_metadata import TOOL_TYPES, normalize

LANGUAGES = ("en", "mr", "hi")
# Missing optional facts are review prompts, not automatic publication failures.
CATEGORY_FIELDS = {
    "jobs": (("department", "designation"), ("educational_qualification", "posts"),
             ("application_fee", "application_fee_note_en", "posts"), ("selection_process",)),
    "schemes": (("scheme_name",), ("department",), ("beneficiaries",), ("eligibility",),
                ("benefits", "benefit_rows"), ("application_process",)),
    "exams": (("exam_name",), ("conducting_authority",), ("eligibility",),
              ("exam_pattern", "groups", "syllabus")),
    "admit-cards": (("exam_name",), ("issuing_authority",), ("release_date",),
                    ("download_url", "login_url"), ("download_instructions",)),
    "results": (("examination_name",), ("issuing_authority",), ("result_date",),
                ("result_url", "merit_list_url", "cut_off_url", "scorecard_url"), ("instructions", "download_instructions")),
    "guides": (("source_name",), ("source_url",)),
    "videos": (("video_url", "embed_url"), ("upload_date",)),
}


def present(value):
    if isinstance(value, str):
        return bool(value.strip())
    if isinstance(value, (list, dict)):
        return bool(value)
    return value is not None and not isinstance(value, bool)


def review_fields(category, details):
    return ["Review missing " + " / ".join(group) for group in CATEGORY_FIELDS.get(category, ())
            if not any(present(details.get(key)) for key in group)]


def link_candidates(data, details):
    """Reference and document URLs, not media or internal related-post links."""
    for index, row in enumerate(data.get("important_links") or [], 1):
        if isinstance(row, dict) and row.get("is_active", True):
            yield "important_links." + str(index), row.get("url")
    for index, row in enumerate(data.get("resources") or [], 1):
        if isinstance(row, dict) and row.get("is_active", True):
            for key in ("file_url", "external_url"):
                if row.get(key):
                    yield f"resources.{index}.{key}", row[key]
    for key, value in details.items():
        if key.endswith(("_url", "_website")) and value and key not in (
            "video_url", "embed_url", "thumbnail_url", "image_url", "icon_url",
        ):
            yield key, value


def government_domain_hint(url):
    """A government-looking hostname is evidence to verify, not source authenticity."""
    try:
        host = (urlsplit(url).hostname or "").lower().rstrip(".")
        return any(host == suffix or host.endswith("." + suffix)
                   for suffix in ("gov.in", "nic.in", "gov", "mil"))
    except (TypeError, ValueError):
        return False


def category_checks(category, data, details, today):
    from .serializers import GuideSectionSerializer, PostDateSerializer

    issues = review_fields(category, details)
    if category == "guides":
        sections = details.get("sections") or []
        if not sections and not any(present(data.get("body_" + lang)) for lang in LANGUAGES):
            issues.append("Missing guide sections and body")
        ids = set()
        for index, section in enumerate(sections, 1):
            serializer = GuideSectionSerializer(data=section)
            if not serializer.is_valid():
                issues.append(f"Invalid guide section {index}: {serializer.errors}")
            if isinstance(section, dict):
                section_id = section.get("id")
                if isinstance(section_id, str):
                    if section_id in ids:
                        issues.append(f"Duplicate guide section ID: {section_id}")
                    ids.add(section_id)
    if category == "jobs":
        posts = details.get("posts") or []
        numbers = [str(item.get("post_number") or "").strip().casefold() for item in posts if isinstance(item, dict)]
        numbers = [number for number in numbers if number]
        if len(numbers) != len(set(numbers)):
            issues.append("Duplicate job post numbers")
        if details.get("education_mode") == "per_post":
            for item in posts:
                if isinstance(item, dict) and not any(present(item.get(key)) for key in (
                    "educations", "educational_qualification_en", "educational_qualification_mr", "educational_qualification_hi",
                )):
                    issues.append("Review missing qualification for job post " + str(item.get("post_number", "")))
        if details.get("fee_mode") == "per_post":
            for item in posts:
                if isinstance(item, dict) and not item.get("fees"):
                    issues.append("Review missing fee evidence for job post " + str(item.get("post_number", "")))
        elif not any(present(details.get(key)) for key in (
            "application_fee", "application_fee_note_en", "application_fee_note_mr", "application_fee_note_hi",
        )):
            # Some existing jobs store common fee rows inside a representative post.
            if not any(isinstance(item, dict) and item.get("fees") for item in posts):
                issues.append("Review missing common fee evidence; zero fee requires confirmation")
        if not details.get("official_notification_url"):
            issues.append("Review official recruitment notification reference")
        if details.get("application_mode") in ("online", "both") and not details.get("apply_url"):
            issues.append("Review missing online application URL")
        if details.get("applications_open") and not any(
            isinstance(item, dict) and item.get("date_type") == "application_end"
            for item in data.get("important_dates") or []
        ):
            issues.append("Review application closing date; may be open-ended")
        vacancies = [item.get("vacancies") for item in posts if isinstance(item, dict)]
        total = details.get("total_vacancies")
        if vacancies and all(type(value) is int for value in vacancies) and type(total) is int:
            if sum(vacancies) != total:
                issues.append("Job vacancy total differs from complete post-wise total")
    if category == "tools":
        key = details.get("tool_key")
        if details.get("is_interactive") and (key not in TOOL_TYPES or TOOL_TYPES[key] != details.get("tool_type")):
            issues.append("Invalid interactive tool registration")
    if category == "videos" and details.get("upload_date"):
        try:
            if date.fromisoformat(str(details["upload_date"])) > today:
                issues.append("Future original video upload date")
        except ValueError:
            issues.append("Invalid video upload date")
    for index, item in enumerate(data.get("important_dates") or [], 1):
        serializer = PostDateSerializer(data=item)
        if not serializer.is_valid():
            issues.append(f"Invalid structured date {index}: {serializer.errors}")
    if category == "jobs" and details.get("applications_open"):
        deadlines = []
        for item in data.get("important_dates") or []:
            if not isinstance(item, dict) or item.get("date_type") != "application_end":
                continue
            key = {"single": "date", "range": "end_date", "revised": "new_date",
                   "revised_with_time": "new_date"}.get(item.get("date_format"))
            if key and item.get(key):
                try:
                    deadlines.append(date.fromisoformat(str(item[key])))
                except ValueError:
                    pass  # The structured date validator already reports malformed dates.
        if deadlines and max(deadlines) < today:
            issues.append("Review expired application deadline while applications are marked open")
    return issues


def fingerprint(words):
    """Bounded deterministic sample of distinct five-word shingles."""
    tokens = words.split()
    if len(tokens) < 60:
        return set()
    hashes = {sha256(" ".join(tokens[index:index + 5]).encode()).hexdigest()[:16]
              for index in range(len(tokens) - 4)}
    return set(sorted(hashes)[:1000])


def similarity_candidates(fingerprints):
    """Same-category English text screening; Jaccard on bounded samples, not plagiarism proof."""
    by_category = defaultdict(list)
    for post_id, category, hashes in fingerprints:
        if len(hashes) >= 40:
            by_category[category].append((post_id, hashes))
    matches = defaultdict(list)
    for group in by_category.values():
        for index, (left, a) in enumerate(group):
            for right, b in group[index + 1:]:
                if min(len(a), len(b)) / max(len(a), len(b)) < 0.65:
                    continue
                overlap = len(a & b)
                similarity = overlap / (len(a) + len(b) - overlap)
                if similarity >= 0.65:
                    matches[left].append((right, similarity))
                    matches[right].append((left, similarity))
    return {key: sorted(values, key=lambda pair: (-pair[1], pair[0]))[:10] for key, values in matches.items()}


def duplicate_keys(values):
    """Return groups of distinct post IDs sharing normalized text."""
    groups = defaultdict(set)
    for post_id, field, value in values:
        normalized = normalize(value or "")
        if normalized:
            groups[(field, normalized)].add(post_id)
    result = defaultdict(list)
    for (field, _), ids in groups.items():
        if len(ids) > 1:
            for post_id in ids:
                result[post_id].append(field + ": " + ", ".join(map(str, sorted(ids - {post_id}))))
    return result
