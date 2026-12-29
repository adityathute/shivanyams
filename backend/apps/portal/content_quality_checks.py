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


def localized_present(details, field):
    return any(present(details.get(key)) for key in (field, field + "_en", field + "_mr", field + "_hi"))


def review_fields(category, details):
    # Recruitment designations and department names may live on individual posts.
    groups = CATEGORY_FIELDS.get(category, ())
    if category == "jobs" and any(isinstance(item, dict) and localized_present(item, "post_name")
                                  for item in details.get("posts") or []):
        groups = tuple(group for group in groups if group != ("department", "designation"))
    if category == "schemes" and details.get("application_mode") == "not_required":
        groups = tuple(group for group in groups if group != ("application_process",))
    return ["Review missing " + " / ".join(group) for group in groups
            if not any(localized_present(details, key) for key in group)]


def common_fee_present(details):
    return any(present(details.get(key)) for key in (
        "application_fee", "application_fee_note_en", "application_fee_note_mr", "application_fee_note_hi",
    ))


def fee_rows_present(rows):
    return any(isinstance(fee, dict) and localized_present(fee, "category_name") and (
        fee.get("fee_amount") not in (None, "") or localized_present(fee, "fee_note")
    ) for fee in rows or [])


def action_link_present(data, words):
    """A named application/download link is a candidate, never proof of authenticity."""
    from .post_table_metadata import valid_url
    for link in data.get("important_links") or []:
        if not isinstance(link, dict) or not link.get("is_active", True) or not valid_url(link.get("url")):
            continue
        label = " " + normalize(" ".join(str(link.get(key) or "") for key in ("name_en", "name_mr", "name_hi", "action_text_en", "action_text_mr", "action_text_hi"))) + " "
        if any(" " + normalize(word) + " " in label for word in words):
            return True
    return False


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
    # A valid exact date in Important Dates is also structured evidence.
    date_field = {"results": ("result", "result_date"), "admit-cards": ("admit_card", "release_date")}.get(category)
    if date_field and not present(details.get(date_field[1])):
        for item in data.get("important_dates") or []:
            if (isinstance(item, dict) and item.get("date_type") == date_field[0]
                    and item.get("date_format") in ("single", "revised", "revised_with_time")
                    and PostDateSerializer(data=item).is_valid()):
                issue = "Review missing " + date_field[1]
                if issue in issues:
                    issues.remove(issue)
                break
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
        if details.get("education_mode") == "common" and not localized_present(details, "educational_qualification") and not any(
            isinstance(item, dict) and (item.get("educations") or localized_present(item, "educational_qualification"))
            for item in posts
        ):
            issues.append("Review missing common educational qualification")
        specific_fee_rows = any(isinstance(item, dict) and fee_rows_present(item.get("fees")) for item in posts)
        if details.get("fee_mode") == "per_post" and (specific_fee_rows or not common_fee_present(details)):
            for item in posts:
                if isinstance(item, dict) and not fee_rows_present(item.get("fees")):
                    issues.append("Review missing fee evidence for job post " + str(item.get("post_number", "")) + ("; confirm whether common fee applies" if common_fee_present(details) else ""))
        elif not any(present(details.get(key)) for key in (
            "application_fee", "application_fee_note_en", "application_fee_note_mr", "application_fee_note_hi",
        )) and not specific_fee_rows:
            # Some existing jobs store common fee rows inside a representative post.
            issues.append("Review missing common fee evidence; zero fee requires confirmation")
        if not details.get("official_notification_url") and not action_link_present(data, ("notification", "advertisement", "official notice", "जाहिरात", "अधिसूचना")):
            issues.append("Review official recruitment notification reference")
        if (details.get("applications_open") and details.get("application_mode") in ("online", "both")
                and not details.get("apply_url") and not action_link_present(data, ("apply", "application form", "online application", "अर्ज करा", "ऑनलाइन अर्ज", "आवेदन करें"))):
            issues.append("Review missing online application URL")
        if details.get("applications_open") and details.get("application_mode") != "not_applicable" and not any(
            isinstance(item, dict) and item.get("date_type") == "application_end"
            for item in data.get("important_dates") or []
        ):
            issues.append("Review application closing date; may be open-ended")
        vacancies = [item.get("vacancies") for item in posts if isinstance(item, dict)]
        total = details.get("total_vacancies")
        if vacancies and all(type(value) is int for value in vacancies) and type(total) is int and sum(vacancies) != total:
            issues.append("Job vacancy total differs from complete post-wise total")
    if category == "jobs":
        for index, item in enumerate(details.get("posts") or [], 1):
            if not isinstance(item, dict):
                continue
            number = str(item.get("post_number") or index)
            if not localized_present(item, "post_name"):
                issues.append("Missing recruitment post name for job post " + number)
            if (not item.get("age_criteria_type")
                    and not any(localized_present(item, key) for key in ("age_limit_note", "age_min", "age_max"))
                    and not details.get("age_criteria_type") and not localized_present(details, "age_limit_note")):
                issues.append("Review age eligibility for job post " + number + "; confirm if not specified")
        if not posts:
            issues.append("Review recruitment post rows; confirm vacancy and qualification structure")
        if not details.get("advertisement_no"):
            issues.append("Review recruitment advertisement number; confirm if issued")
    if category == "schemes":
        if details.get("scheme_status") == "open" and details.get("application_mode") in ("online", "both") and not details.get("application_url") and not action_link_present(data, ("apply", "application form", "ऑनलाइन अर्ज", "आवेदन करें")):
            issues.append("Review scheme application link")
        if not localized_present(details, "required_documents") and not data.get("required_documents"):
            issues.append("Review scheme required documents; confirm whether required")
        if not details.get("guidelines_url"):
            issues.append("Review scheme official guidelines or government resolution")
    if category == "exams" and details.get("exam_status") in ("scheduled", "rescheduled") and not data.get("important_dates"):
        issues.append("Review examination schedule and official timetable")
    if category == "tools":
        if not localized_present(details, "instructions") and not (details.get("configuration") or {}).get("instructions"):
            issues.append("Review tool instructions, limitations and expected output")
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

# Portal tags are the existing Post.meta_keywords values, not a separate taxonomy.
GENERIC_TAGS = frozenset(("jobs", "schemes", "guides", "results", "exams", "tools",
                          "videos", "latest update", "latest updates", "government", "india",
                          "maharashtra", "information", "online", "news"))
PLACEHOLDER_TEXT = frozenset(("tbd", "todo", "lorem ipsum", "coming soon", "insert details here",
                              "add information here", "sample text", "placeholder"))


def tag_catalog(records):
    groups = defaultdict(lambda: {"variants": defaultdict(set), "categories": defaultdict(set), "posts": set()})
    for post_id, category, tags in records:
        for raw in tags if isinstance(tags, list) else []:
            if not isinstance(raw, str) or not normalize(raw):
                continue
            key = normalize(raw)
            group = groups[key]
            group["variants"][raw].add(post_id)
            group["categories"][category].add(post_id)
            group["posts"].add(post_id)
    return groups


def tag_audit(category, tags, title, summary, catalog):
    values = tags if isinstance(tags, list) else []
    normalized = set()
    issues = []
    for raw in values:
        if not isinstance(raw, str) or not normalize(raw):
            issues.append("Invalid or blank tag")
            continue
        key = normalize(raw)
        if key in normalized:
            issues.append("Duplicate normalized tag: " + raw)
        normalized.add(key)
        if len(raw) > 120 or raw != raw.strip():
            issues.append("Review tag length or whitespace: " + raw[:120])
    if not normalized:
        issues.append("Review missing tags")
    elif normalized <= GENERIC_TAGS:
        issues.append("Review generic-only tags")
    if len(values) > 30:
        issues.append("Review more than 30 tags")
    for key in sorted(normalized):
        group = catalog.get(key)
        if group and len(group["variants"]) > 1:
            issues.append("Review tag spelling variants: " + " / ".join(sorted(group["variants"])))
    # Match whole phrases in title/summary; never recommend tags merely by popularity.
    context = " " + normalize(title + " " + summary) + " "
    suggestions = []
    for key, group in catalog.items():
        if (key in normalized or key in GENERIC_TAGS or len(key) < 4
                or category not in group["categories"] or (" " + key + " ") not in context):
            continue
        preferred = min(group["variants"], key=lambda raw: (raw != raw.strip(), -len(group["variants"][raw]), raw.casefold(), raw))
        suggestions.append((len(key.split()), len(group["categories"][category]), preferred))
    suggestions.sort(key=lambda item: (-item[0], -item[1], item[2].casefold()))
    return {"tag_count": len(normalized), "current_tags": " | ".join(str(raw) for raw in values),
            "tag_issues": " | ".join(dict.fromkeys(issues)),
            "suggested_existing_tags": " | ".join(item[2] for item in suggestions[:8])}


def tag_report(catalog):
    rows = []
    for key, group in sorted(catalog.items()):
        variants = group["variants"]
        preferred = min(variants, key=lambda raw: (raw != raw.strip(), -len(variants[raw]), raw.casefold(), raw))
        rows.append({"normalized_tag": key, "preferred_existing_label": preferred,
                     "variants": " | ".join(sorted(variants)), "published_posts": len(group["posts"]),
                     "categories": " | ".join(sorted(group["categories"])),
                     "post_ids": ", ".join(map(str, sorted(group["posts"]))),
                     "review": "Review spelling variants" if len(variants) > 1 else
                               "Review generic tag" if key in GENERIC_TAGS else ""})
    return rows
