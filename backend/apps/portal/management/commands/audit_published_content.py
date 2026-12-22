"""Manual, read-only editorial triage of saved published content. No HTTP calls."""
import csv
import re
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
from urllib.parse import urlsplit

from django.core.management.base import BaseCommand, CommandError

from apps.portal.models import Post
from apps.portal.post_table_metadata import DETAILS, normalize, saved_post_payload
from apps.portal.public_content import public_post_filter

LANGUAGES = ("en", "mr", "hi")
TEXT_FIELDS = ("body", "text", "description", "instructions", "instruction", "application_process",
               "eligibility", "benefits", "selection_process", "educational_qualification",
               "exam_pattern", "syllabus", "download_instructions", "important_instructions",
               "answer", "note", "value")
FIELDS = ("priority", "post_id", "category", "slug", "title", "public_path",
          "words_en", "words_mr", "words_hi", "source_links", "invalid_links",
          "repeated_passages", "repeated_with", "issues")


def passages(value, language, field=""):
    """Collect language-specific substantive text, including structured sections."""
    if isinstance(value, dict):
        for key, item in value.items():
            yield from passages(item, language, key)
    elif isinstance(value, list):
        for item in value:
            yield from passages(item, language, field)
    elif isinstance(value, str):
        if field != language and not any(field == base + "_" + language for base in TEXT_FIELDS):
            return
        for paragraph in re.split(r"\n\s*\n|\n", value):
            text = normalize(re.sub(r"<[^>]+>", " ", paragraph))
            if text and not paragraph.strip().lower().startswith(("https://", "http://")):
                yield text


def valid_link(value):
    try:
        parts = urlsplit(value)
        return (parts.scheme in ("https", "http") and bool(parts.hostname)
                and not parts.username and not parts.password and not re.search(r"\s", value))
    except (TypeError, ValueError):
        return False


def audit_rows(records):
    rows, occurrences = [], defaultdict(set)
    for post_id, category, data in records:
        issues = []
        detail_key = DETAILS.get(category, ("", ""))[0]
        details = data.get(detail_key) or {}
        row = {"post_id": post_id, "category": category, "slug": data.get("slug", ""),
               "title": data.get("title_en", ""), "issues": issues}
        row["public_path"] = "/" + category + "/" + row["slug"]
        for language in LANGUAGES:
            for field in ("title", "summary"):
                if not str(data.get(field + "_" + language) or "").strip():
                    issues.append("Missing " + field + " (" + language + ")")
            parts = set(passages({"body_" + language: data.get("body_" + language, ""),
                                  "details": details}, language))
            words = sum(len(part.split()) for part in parts)
            row["words_" + language] = words
            if category == "guides" and words < 100:
                issues.append("Short guide narrative (" + language + "); inspect structured content")
            for part in parts:
                if len(part.split()) >= 25:
                    key = (language, sha256(part.encode("utf-8")).hexdigest())
                    occurrences[key].add(post_id)
        if not details:
            issues.append("Missing category-specific details")
        links = [item.get("url") for item in (data.get("important_links") or [])
                 if isinstance(item, dict) and item.get("is_active", True)]
        if isinstance(details, dict):
            links.extend(value for key, value in details.items()
                         if key.endswith(("_url", "_website")) and value)
        row["source_links"] = sum(valid_link(link) for link in links)
        row["invalid_links"] = sum(not valid_link(link) for link in links)
        if row["invalid_links"]:
            issues.append("Invalid link syntax; verify destination")
        if category not in ("tools", "videos") and not row["source_links"]:
            issues.append("No valid source/link candidate; verify official evidence")
        rows.append(row)
    repeated = defaultdict(int)
    related = defaultdict(set)
    for ids in occurrences.values():
        if len(ids) > 1:
            for post_id in ids:
                repeated[post_id] += 1
                related[post_id].update(ids - {post_id})
    for row in rows:
        post_id = row["post_id"]
        row["repeated_passages"] = repeated[post_id]
        row["repeated_with"] = ", ".join(map(str, sorted(related[post_id])))
        if repeated[post_id]:
            row["issues"].append("Identical substantial passage across posts; review for generic or justified shared text")
        issues = row["issues"]
        row["priority"] = ("High" if row["invalid_links"] or any(
            issue.startswith(("Missing ", "No valid source")) for issue in issues)
            else "Review" if issues else "No flags")
        row["issues"] = " | ".join(issues)
    order = {"High": 0, "Review": 1, "No flags": 2}
    return sorted(rows, key=lambda row: (order[row["priority"]], -row["repeated_passages"], row["category"], row["post_id"]))


def csv_cell(value):
    # Prevent spreadsheet formula execution from imported editorial text.
    return "'" + value if isinstance(value, str) and value.lstrip().startswith(("=", "+", "-", "@", "\t", "\r", "\n")) else value


class Command(BaseCommand):
    help = "Read saved active published posts and produce a manual editorial review CSV; never edit posts or fetch links."

    def add_arguments(self, parser):
        parser.add_argument("--output", required=True, help="New CSV path (will not overwrite existing files).")

    def handle(self, *args, **options):
        output = Path(options["output"])
        if output.exists():
            raise CommandError("Output already exists; choose a new filename.")
        posts = Post.objects.filter(public_post_filter(), category__is_active=True).select_related(
            "category", *[item[0] for item in DETAILS.values()],
        ).prefetch_related(
            "important_links", "outgoing_relations",
            "job_details__vacancy_breakdowns", "job_details__posts__educations",
            "job_details__posts__fees", "examination_details__groups__subjects",
            "examination_details__fees",
        ).order_by("pk")
        rows = audit_rows((post.pk, post.category.slug, saved_post_payload(post))
                          for post in posts.iterator(chunk_size=50))
        try:
            with output.open("x", encoding="utf-8-sig", newline="") as stream:
                writer = csv.DictWriter(stream, fieldnames=FIELDS)
                writer.writeheader()
                for row in rows:
                    writer.writerow({key: csv_cell(row[key]) for key in FIELDS})
        except OSError as exc:
            raise CommandError("Cannot write audit CSV: " + str(exc)) from exc
        self.stdout.write(f"Audited {len(rows)} saved published posts: {dict(Counter(row['priority'] for row in rows))}")
        self.stdout.write(f"Report: {output}")
        self.stdout.write("Advisory review flags only. Narrative counts exclude some structured fields. Link syntax is not live verification. No flags does not mean AdSense approval. No content changed.")
