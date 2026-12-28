"""Manual, read-only editorial triage of saved published content. No HTTP calls."""
import csv
import json
import re
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
from urllib.parse import urlsplit

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.portal.asset_quality import (
    asset_summary,
    image_candidates,
    valid_image_reference,
)
from apps.portal.content_audit_score import content_audit_score
from apps.portal.content_quality_checks import (
    PLACEHOLDER_TEXT,
    category_checks,
    duplicate_keys,
    government_domain_hint,
    link_candidates,
    tag_audit,
    tag_catalog,
    tag_report,
)
from apps.portal.content_value import practical_value_notes, value_notes
from apps.portal.duplicate_content import (
    AUDIT_VERSION,
    duplicate_evidence,
    narrative_signature,
    substantial_passage,
    title_signature,
)
from apps.portal.editorial_quality import (
    draft_artifact,
    editorial_priority,
    filler_observations,
)
from apps.portal.fact_consistency import consistency_notes
from apps.portal.keyword_quality import keyword_notes
from apps.portal.models import Post
from apps.portal.post_table_metadata import (
    DETAILS,
    audit_document,
    normalize,
    saved_post_payload,
)
from apps.portal.proofreading_quality import proofreading_notes
from apps.portal.public_content import public_post_filter
from apps.portal.readability_quality import readability_notes
from apps.portal.source_quality import source_observations
from apps.portal.template_quality import template_repeats
from apps.portal.translation_readiness import translation_notes

LANGUAGES = ("en", "mr", "hi")
TEXT_FIELDS = ("body", "text", "description", "instructions", "instruction", "application_process",
               "eligibility", "benefits", "selection_process", "educational_qualification",
               "exam_pattern", "syllabus", "download_instructions", "important_instructions",
               "answer", "note", "value", "name", "question", "required_documents", "beneficiaries",
               "application_fee_note", "fee_note", "age_limit_note", "exclusions", "disbursement", "renewal_process",
               "residence_requirements", "income_limit", "required_credentials", "physical_test_details", "interview_details",
               "office_details", "application_fees", "age_limit", "post_details", "application_fee", "guideline")
FIELDS = ("audit_version", "priority", "audit_score", "post_id", "category", "slug", "title", "public_path",
          "words_en", "words_mr", "words_hi", "source_links", "invalid_links",
          "repeated_passages", "repeated_with", "repeated_examples", "duplicate_metadata",
          "similar_posts", "seo_score", "seo_coverage", "seo_failed_checks", "government_domain_links",
          "link_evidence", "structured_dates", "structured_documents", "tag_count", "current_tags",
          "tag_issues", "suggested_existing_tags", "issues", "seo_review_checks", "seo_unverified_checks",
          "editorial_notes", "quality_evidence", "shared_narrative_pct_en", "shared_narrative_pct_mr", "shared_narrative_pct_hi",
          "image_references", "invalid_image_references", "missing_image_titles", "pdf_reference_candidates",
          "http_asset_references", "local_asset_references", "asset_evidence", "reused_image_references")


def located_passages(value, language, field="", path=""):
    """Collect substantive text with document-local field locations."""
    if isinstance(value, dict):
        if value.get("is_active") is False:
            return
        for key, item in value.items():
            # Field names only, not arbitrary values or URL parameters.
            key_path = str(key)[:80]
            child = f"{path}.{key_path}" if path else key_path
            yield from located_passages(item, language, key, child)
    elif isinstance(value, list):
        for index, item in enumerate(value, 1):
            yield from located_passages(item, language, field, f"{path}[{index}]")
    elif isinstance(value, str):
        if field != language and not any(field == base + "_" + language or (language == "en" and field == base) for base in TEXT_FIELDS):
            return
        for number, paragraph in enumerate(re.split(r"\n\s*\n|\n", value), 1):
            text = normalize(re.sub(r"<[^>]+>", " ", paragraph))
            if text and not paragraph.strip().lower().startswith(("https://", "http://")):
                yield text, f"{path} paragraph {number}", draft_artifact(paragraph)


def passages(value, language, field=""):
    for text, _, _ in located_passages(value, language, field, field):
        yield text

def valid_link(value):
    if not isinstance(value, str):
        return False
    try:
        parts = urlsplit(value)
        return (parts.scheme in ("https", "http") and bool(parts.hostname)
                and not parts.username and not parts.password and not re.search(r"\s", value))
    except (TypeError, ValueError):
        return False


def audit_rows(records, catalog=None, on_scanned=None, on_stage=None):
    catalog = catalog if catalog is not None else {}
    rows, occurrences = [], defaultdict(set)
    examples, fingerprints, metadata = {}, [], []
    image_posts = defaultdict(set)
    post_images = defaultdict(set)
    narrative_words = defaultdict(Counter)
    passage_words = {}
    today = timezone.localdate()
    for post_id, category, data in records:
        issues, notes, quality_evidence = [], [], []
        detail_key = DETAILS.get(category, ("", ""))[0]
        details = data.get(detail_key) or {}
        row = {"audit_version": AUDIT_VERSION, "post_id": post_id, "category": category, "slug": data.get("slug", ""),
               "title": data.get("title_en", ""), "issues": issues}
        row["public_path"] = "/" + category + "/" + row["slug"]
        tags = data.get("meta_keywords") or []
        row.update(tag_audit(category, tags, str(data.get("title_en") or ""), str(data.get("summary_en") or ""), catalog))
        if row["tag_issues"]:
            notes.append("Review portal tags; see tag_issues")
        narrative_by_language = {}
        for language in LANGUAGES:
            for field in ("title", "summary", "meta_title", "meta_description"):
                raw = data.get(field + "_" + language)
                if draft_artifact(raw):
                    issues.append(f"Review possible draft artifact in {field} ({language}); inspect published text")
                if isinstance(raw, str) and normalize(raw) in PLACEHOLDER_TEXT:
                    issues.append("Placeholder " + field + " (" + language + ")")
            title = normalize(str(data.get("title_" + language) or ""))
            summary = normalize(str(data.get("summary_" + language) or ""))
            if title and summary and title == summary:
                issues.append("Review summary repeats title (" + language + "); add useful distinct facts")
            for field in ("title", "summary", "meta_title", "meta_description"):
                value = data.get(field + "_" + language)
                if isinstance(value, str) and value.strip():
                    metadata.append((post_id, field + "_" + language, value))
            for field in ("title", "summary"):
                if not str(data.get(field + "_" + language) or "").strip():
                    issues.append("Missing " + field + " (" + language + ")")
            locations = defaultdict(list)
            artifacts = []
            for text, path, artifact in located_passages({"body_" + language: data.get("body_" + language, ""),
                                       detail_key or "details": details,
                                       "faqs": data.get("faqs", []),
                                       "required_documents": data.get("required_documents", [])}, language):
                locations[text].append(path)
                if artifact:
                    artifacts.append(path)
            filler_paths = filler_observations(locations)
            if filler_paths:
                notes.append(f"Review generic standalone narrative ({language}); add task-specific information where useful")
                quality_evidence.append(f"{language}: generic sentence at {', '.join(filler_paths)}")
            parts = set(locations)
            narrative_by_language[language] = parts
            repeats = [(text, paths) for text, paths in locations.items()
                       if len(paths) > 1 and substantial_passage(text)]
            if repeats:
                issues.append("Repeated substantial passage within post (" + language + "); inspect repeated sections")
                for text, paths in sorted(repeats, key=lambda item: (-len(item[1]), -len(item[0]), item[0]))[:3]:
                    quality_evidence.append(f"{language}: {', '.join(paths[:3])} — {text[:140]}")
            near_repeats = template_repeats(locations)
            if near_repeats:
                notes.append(f"Review near-repeated narrative ({language}); distinguish useful shared facts from template filler")
                for score, left, right, sample_a, sample_b in near_repeats:
                    quality_evidence.append(f"{language}: near-repeat {score:.0%} lexical overlap at {left} / {right} — {sample_a} / {sample_b}")
            if artifacts:
                issues.append("Review possible draft artifact in narrative (" + language + "); inspect published text")
                quality_evidence.append(f"{language}: possible draft artifact at {', '.join(artifacts[:3])}")
            exact, shingles = narrative_signature(parts)
            fingerprints.append((post_id, category, language, exact, shingles, title_signature(data.get("title_" + language))))
            if category not in ("tools", "videos") and not parts:
                issues.append("Missing substantive narrative (" + language + "); verify shared or structured content")
            placeholders = sorted(parts & PLACEHOLDER_TEXT)
            if placeholders:
                issues.append("Placeholder narrative (" + language + "): " + ", ".join(placeholders))
            words = sum(len(part.split()) for part in parts)
            row["words_" + language] = words
            if category == "guides" and words < 100:
                notes.append("Short guide narrative (" + language + "); assess usefulness, not a word-count target")
            for part in parts:
                if substantial_passage(part):
                    key = (language, sha256(part.encode("utf-8")).hexdigest())
                    occurrences[key].add(post_id)
                    examples.setdefault(key, part[:180])
                    passage_words[key] = len(part.split())
                    narrative_words[post_id][language] += len(part.split())
        for field in ("summary", "body"):
            for first, second in (("mr", "hi"), ("en", "mr"), ("en", "hi")):
                left = normalize(str(data.get(field + "_" + first) or ""))
                right = normalize(str(data.get(field + "_" + second) or ""))
                if len(left.split()) >= (8 if field == "summary" else 12) and left == right:
                    issues.append("Review identical translations (" + first + "/" + second + ", " + field + "); confirm language accuracy")
        if category not in ("tools", "videos") and not any(row["words_" + lang] for lang in LANGUAGES):
            issues.append("Missing substantive narrative in all languages; verify actual published information")
        if category == "videos" and not any(row["words_" + lang] for lang in LANGUAGES):
            issues.append("Review video supporting explanation; provide useful context beyond the player")
        if not details:
            issues.append("Missing category-specific details")
        candidates = list(link_candidates(data, details))
        links = {link for _, link in candidates if isinstance(link, str) and valid_link(link)}
        notes.extend(source_observations(category, links))
        row["source_links"] = len(links)
        row["government_domain_links"] = sum(government_domain_hint(link) for link in links)
        row["invalid_links"] = sum(not valid_link(link) for _, link in candidates)
        # Report invalid field locations without leaking credentials or query values.
        row["link_evidence"] = " | ".join(f"{field}: {urlsplit(link).hostname}" if valid_link(link) else f"{field}: invalid URL" for field, link in candidates)
        row["structured_dates"] = len(data.get("important_dates") or [])
        row["structured_documents"] = len(data.get("required_documents") or [])
        issues.extend(category_checks(category, data, details, today))
        assets, asset_issues, asset_notes = asset_summary(category, data, details)
        row.update(assets)
        issues.extend(asset_issues)
        notes.extend(asset_notes)
        for _, url, _ in image_candidates(category, data, details):
            if valid_image_reference(url):
                image_posts[url].add(post_id)
                post_images[post_id].add(url)
        faq_keys = set()
        for index, faq in enumerate(data.get("faqs") or [], 1):
            if not isinstance(faq, dict) or not faq.get("is_active", True):
                continue
            for language in LANGUAGES:
                question = normalize(str(faq.get("question_" + language) or ""))
                answer = normalize(str(faq.get("answer_" + language) or ""))
                if bool(question) != bool(answer):
                    issues.append(f"Review incomplete FAQ {index} ({language})")
                if question:
                    key = (language, question)
                    if key in faq_keys:
                        issues.append(f"Review duplicate FAQ question {index} ({language})")
                    faq_keys.add(key)
                if question and question == answer:
                    issues.append(f"Review FAQ answer repeats question {index} ({language})")
        seo = audit_document(category, data)
        row["seo_score"] = seo["score"]
        row["seo_coverage"] = seo["coverage"]
        row["seo_failed_checks"] = " | ".join(item["label"] for item in seo["rows"] if item["status"] == "failed")
        row["seo_review_checks"] = " | ".join(item["label"] + ": " + item["detail"] for item in seo["rows"] if item["status"] == "warning")
        row["seo_unverified_checks"] = " | ".join(item["label"] + ": " + item["detail"] for item in seo["rows"] if item["status"] == "not verified")
        if row["seo_failed_checks"]:
            notes.append("Review failed SEO checks; see SEO findings")
        if row["seo_review_checks"]:
            notes.append("Review SEO guidance; see SEO findings")
        if row["invalid_links"]:
            issues.append("Invalid link syntax; verify destination")
            issues.extend("Invalid link syntax at " + field for field, link in candidates if not valid_link(link))
        if category not in ("tools", "videos") and not row["source_links"]:
            issues.append("No valid source/link candidate; verify official evidence")
        notes.extend(translation_notes(data))
        notes.extend(proofreading_notes(data))
        notes.extend(readability_notes(data))
        notes.extend(consistency_notes(data))
        notes.extend(keyword_notes(data))
        notes.extend(value_notes(category, data, details, narrative_by_language))
        notes.extend(practical_value_notes(category, data, details))
        row["editorial_notes"] = notes
        row["quality_evidence"] = " | ".join(quality_evidence)
        rows.append(row)
        if on_scanned is not None:
            on_scanned(len(rows))
    if on_stage:
        on_stage(len(rows), "comparing", 0, None)
    repeated = defaultdict(int)
    shared_words = defaultdict(Counter)
    related = defaultdict(set)
    evidence = defaultdict(list)
    for key, ids in occurrences.items():
        if len(ids) > 1:
            for post_id in ids:
                repeated[post_id] += 1
                if len(ids) >= 3:
                    shared_words[post_id][key[0]] += passage_words[key]
                related[post_id].update(ids - {post_id})
                evidence[post_id].append((key[0], examples[key], len(ids)))
    duplicates = duplicate_keys(metadata)
    similar = duplicate_evidence(fingerprints, progress=(lambda done, total: on_stage(len(rows), "comparing", done, total)) if on_stage else None)
    if on_stage:
        on_stage(len(rows), "finalizing", 0, len(rows))
    for index, row in enumerate(rows, 1):
        post_id = row["post_id"]
        row["reused_image_references"] = sum(len(image_posts[url]) > 1 for url in post_images[post_id])
        row["repeated_passages"] = repeated[post_id]
        row["repeated_with"] = ", ".join(map(str, sorted(related[post_id])))
        row["repeated_examples"] = " | ".join(f"{lang}: {sample} ({count} posts)" for lang, sample, count in sorted(evidence[post_id], key=lambda item: (-item[2], item[0], item[1]))[:5])
        row["duplicate_metadata"] = " | ".join(duplicates.get(post_id, []))
        matches = similar.get(post_id, [])
        row["similar_posts"] = " | ".join(f"{other}: {score:.0%} ({language}; {kind}; {category})" for _, score, other, language, kind, category in matches)
        if row["duplicate_metadata"]:
            row["editorial_notes"].append("Shared title, summary or SEO metadata; review distinct search intent")
        kinds = {match[4] for match in matches}
        if "exact narrative" in kinds:
            row["issues"].append("Exact normalized narrative across posts; verify distinct facts and purpose")
        if "near narrative" in kinds:
            row["issues"].append("Similar multilingual narrative across posts; inspect matching posts")
        if "similar topic" in kinds:
            row["editorial_notes"].append("Similar topic titles; confirm distinct search intent; not a duplicate verdict")
        if repeated[post_id]:
            row["issues"].append("Identical substantial passage across posts; review for generic or justified shared text")
        for lang in LANGUAGES:
            denominator = narrative_words[post_id][lang]
            numerator = shared_words[post_id][lang]
            row["shared_narrative_pct_" + lang] = round(100 * numerator / denominator) if denominator else 0
        if any(shared_words[post_id][lang] >= 90 and row["shared_narrative_pct_" + lang] >= 35 for lang in LANGUAGES):
            row["issues"].append("Review concentrated shared narrative; distinguish reusable official facts from generic template filler")
        issues = row["issues"]
        row["priority"] = editorial_priority(issues)
        row["audit_score"] = content_audit_score(row)
        row["issues"] = " | ".join(issues)
        row["editorial_notes"] = " | ".join(row["editorial_notes"])
        if on_stage:
            on_stage(len(rows), "finalizing", index, len(rows))
    order = {"High": 0, "Review": 1, "No flags": 2}
    return sorted(rows, key=lambda row: (order[row["priority"]], -row["repeated_passages"], row["category"], row["post_id"]))


def csv_cell(value):
    # Prevent spreadsheet formula execution from imported editorial text.
    return "'" + value if isinstance(value, str) and value.lstrip().startswith(("=", "+", "-", "@", "\t", "\r", "\n")) else value


class AuditCapacityError(Exception):
    """Interactive audit limit; the unrestricted CLI remains available."""


def audit_post_document(post):
    from apps.portal.serializers import PostWriteSerializer

    data = saved_post_payload(post)
    extra = PostWriteSerializer(post)
    for field in list(extra.fields):
        if field not in ("faqs", "required_documents", "resources", "important_dates"):
            extra.fields.pop(field)
    data.update(extra.data)
    for field in ("faqs", "required_documents", "resources"):
        data[field] = [item for item in data.get(field, []) if item.get("is_active", True)]
    return data


def published_audit_posts():
    """Read-only queryset shared by catalogue and asset inventory commands."""
    return Post.objects.filter(public_post_filter(), category__is_active=True).select_related(
        "category", *[item[0] for item in DETAILS.values()],
    ).prefetch_related(
        "important_links", "outgoing_relations", "faqs", "required_documents", "resources", "important_dates",
        "job_details__vacancy_breakdowns", "job_details__posts__educations",
        "job_details__posts__fees", "examination_details__groups__subjects",
        "examination_details__fees",
    ).order_by("pk")


def build_published_audit(max_posts=None, progress=None):
    """Shared saved-content report for CLI and explicitly requested admin audits."""
    posts = published_audit_posts()

    def documents():
        for post in posts.iterator(chunk_size=50):
            yield post.pk, post.category.slug, audit_post_document(post)

    if max_posts is not None:
        ids = list(posts.values_list("pk", flat=True)[:max_posts + 1])
        if len(ids) > max_posts:
            raise AuditCapacityError("Published catalogue exceeds interactive audit limit; use the management command.")
        posts = posts.filter(pk__in=ids)

    total = len(ids) if max_posts is not None else posts.count() if progress is not None else 0
    if progress is not None:
        progress(0, total, "scanning")
    catalog = tag_catalog(posts.values_list("pk", "category__slug", "meta_keywords").iterator(chunk_size=200))
    # Always compare against the full published corpus, even for a one-post report.
    def scanned(count):
        progress(count, max(total, count), "scanning")

    def stage(count, phase, done, phase_total):
        progress(count, count, phase, done, phase_total)

    rows = audit_rows(documents(), catalog, on_scanned=scanned if progress is not None else None,
                      on_stage=stage if progress is not None else None)
    if progress is not None:
        progress(len(rows), len(rows), "saving")
    return rows, tag_report(catalog)


class Command(BaseCommand):
    help = "Read saved active published posts and produce a manual editorial review CSV; never edit posts or fetch links."

    def add_arguments(self, parser):
        parser.add_argument("--output", required=True, help="New report path (will not overwrite existing files).")
        parser.add_argument("--post-id", type=int, action="append", default=[], help="Repeat to select multiple published IDs.")
        parser.add_argument("--slug", action="append", default=[], help="Repeat to select multiple exact published slugs.")
        parser.add_argument("--category", choices=sorted(DETAILS), action="append", default=[])
        parser.add_argument("--priority", choices=("High", "Review", "No flags"), action="append", default=[])
        parser.add_argument("--format", choices=("csv", "json"), default=None)
        parser.add_argument("--tags-output", help="Optional new CSV for site-wide published tag inventory.")

    def handle(self, *args, **options):
        output = Path(options["output"])
        report_format = options["format"] or ("json" if output.suffix.lower() == ".json" else "csv")
        if output.suffix.lower() in (".json", ".csv") and output.suffix.lower() != "." + report_format:
            raise CommandError("Output extension does not match requested format.")
        tags_output = Path(options["tags_output"]) if options.get("tags_output") else None
        if output.exists() or (tags_output and tags_output.exists()):
            raise CommandError("Output already exists; choose a new filename.")
        if tags_output and tags_output.resolve() == output.resolve():
            raise CommandError("Post and tag reports must have different output paths.")
        rows, tags = build_published_audit()
        total = len(rows)
        ids, slugs, categories = set(options["post_id"]), set(options["slug"]), set(options["category"])
        missing_ids = ids - {row["post_id"] for row in rows}
        missing_slugs = slugs - {row["slug"] for row in rows}
        if missing_ids or missing_slugs:
            raise CommandError(f"Not found among active published posts: IDs {sorted(missing_ids)}, slugs {sorted(missing_slugs)}")
        rows = [row for row in rows if
                (not (ids or slugs) or row["post_id"] in ids or row["slug"] in slugs)
                and (not categories or row["category"] in categories)
                and (not options["priority"] or row["priority"] in options["priority"])]
        try:
            if report_format == "json":
                with output.open("x", encoding="utf-8") as stream:
                    json.dump({"audit_version": AUDIT_VERSION, "compared_published_posts": total, "selected_posts": len(rows),
                               "priorities": dict(Counter(row["priority"] for row in rows)),
                               "limitations": "Manual editorial review; no live source verification or Google score.",
                               "rows": rows}, stream, ensure_ascii=False, indent=2)
            else:
                with output.open("x", encoding="utf-8-sig", newline="") as stream:
                    writer = csv.DictWriter(stream, fieldnames=FIELDS)
                    writer.writeheader()
                    for row in rows:
                        writer.writerow({key: csv_cell(row[key]) for key in FIELDS})
            if tags_output:
                with tags_output.open("x", encoding="utf-8-sig", newline="") as stream:
                    writer = csv.DictWriter(stream, fieldnames=("normalized_tag", "preferred_existing_label",
                                            "variants", "published_posts", "categories", "post_ids", "review"))
                    writer.writeheader()
                    for row in tags:
                        writer.writerow({key: csv_cell(value) for key, value in row.items()})
        except OSError as exc:
            raise CommandError("Cannot write audit report: " + str(exc)) from exc
        self.stdout.write(f"Compared {total} published posts; selected {len(rows)}: {dict(Counter(row['priority'] for row in rows))}")
        if tags_output:
            self.stdout.write(f"Site-wide tag inventory: {tags_output}")
        self.stdout.write(f"Report: {output}")
        self.stdout.write("Advisory flags only. V8 retains the existing editorial scoring formula; non-scoring advice includes source, language, keyword and readability observations. Optional SEO, tags, title similarity and image reuse do not lower the editorial score. Asset references are not live health checks. Narrative counts are deduplicated estimates; similarity screens EN/MR/HI across categories using bounded lexical samples and title candidates; it is not semantic or plagiarism verification. Government-looking domains are not verified sources. Link syntax is not live verification. SEO score is the existing advisory checklist, not a Google score. No content changed.")
