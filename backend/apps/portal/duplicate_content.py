"""Bounded multilingual editorial screening, not plagiarism or semantic verification."""
from collections import Counter, defaultdict
from hashlib import sha256
from math import ceil

from .post_table_metadata import normalize

AUDIT_VERSION = 9
LANGUAGES = ("en", "mr", "hi")
WORKFLOW = frozenset(("jobs", "exams", "admit-cards", "results"))
MAX_SHINGLES = 512
MAX_CANDIDATES = 256
MAX_POSTINGS = 2048
MAX_EVIDENCE = 12


def substantial_passage(text):
    words = text.split()
    return len(words) >= 25 or (len(words) >= 18 and len(set(words)) >= 12)


def narrative_signature(parts):
    # Ignore short field labels, but retain dates, numbers and Unicode marks.
    text = " ".join(sorted(part for part in set(parts) if len(part.split()) >= 5))
    tokens = text.split()
    if len(tokens) < 12 or len(set(tokens)) < 8:
        return "", frozenset()
    exact = sha256(text.encode("utf-8")).hexdigest()
    if len(tokens) < 24:
        return exact, frozenset()
    shingles = {int.from_bytes(sha256(" ".join(tokens[i:i + 3]).encode()).digest()[:8], "big")
                for i in range(len(tokens) - 2)}
    if len(shingles) < 12:
        return exact, frozenset()
    return exact, frozenset(sorted(shingles)[:MAX_SHINGLES])


def title_signature(value):
    words = frozenset(normalize(str(value or "")).split())
    return words if len(words) >= 4 else frozenset()


def similar_pairs(records, threshold, on_processed=None):
    """Prefix-index candidate screening with explicit bounds for common boilerplate."""
    frequencies = Counter(word for _, words in records for word in words)
    index = defaultdict(list)
    sets = {}
    for key, words in sorted(records, key=lambda item: (len(item[1]), item[0])):
        if not words:
            if on_processed:
                on_processed()
            continue
        minimum = ceil(threshold * len(words))
        prefix = sorted(words, key=lambda word: (frequencies[word], word))[:len(words) - minimum + 1]
        candidates = Counter()
        for word in prefix:
            for other in index[word]:
                if len(sets[other]) >= minimum:
                    candidates[other] += 1
        for other, _ in candidates.most_common(MAX_CANDIDATES):
            previous = sets[other]
            overlap = len(words & previous)
            score = overlap / (len(words) + len(previous) - overlap)
            if score >= threshold:
                yield key, other, score
        sets[key] = words
        for word in prefix:
            if len(index[word]) < MAX_POSTINGS:
                index[word].append(key)
        if on_processed:
            on_processed()


def duplicate_evidence(records, progress=None):
    """Each record is (post_id, category, language, exact_hash, shingles, title_tokens).
    Compare within a language across categories; title-only workflow stage pairs
    are not duplicate candidates. Substantive copied text remains reviewable.
    """
    exact_groups = defaultdict(list)
    by_language = defaultdict(list)
    title_groups = defaultdict(list)
    categories = {}
    best = defaultdict(dict)

    def record(left, right, language, kind, score):
        if left == right:
            return
        priority = {"exact narrative": 3, "near narrative": 2, "similar topic": 1}[kind]
        for source, target in ((left, right), (right, left)):
            key = (target, language)
            value = (priority, score, target, language, kind, categories[target])
            old = best[source].get(key)
            if old is None or value[:2] > old[:2]:
                best[source][key] = value
            if len(best[source]) > MAX_EVIDENCE * 2:
                best[source] = dict(sorted(best[source].items(), key=lambda item: (
                    -item[1][0], -item[1][1], item[1][2], item[1][3]))[:MAX_EVIDENCE])

    for post_id, category, language, exact, shingles, title in records:
        categories[post_id] = category
        if exact:
            exact_groups[(language, exact)].append(post_id)
        if shingles:
            by_language[language].append((post_id, shingles))
        if title:
            title_groups[language].append((post_id, title))
    completed = 0
    total = len(exact_groups) + sum(map(len, by_language.values())) + sum(map(len, title_groups.values()))

    def advance():
        nonlocal completed
        completed += 1
        if progress:
            progress(completed, total)

    if progress:
        progress(0, total)
    for (language, _), ids in exact_groups.items():
        ids = sorted(set(ids))
        if len(ids) < 2:
            advance()
            continue
        # A huge exact-text group need not materialize every pair.
        for post_id in ids:
            for other in ids[:MAX_EVIDENCE + 1]:
                if other != post_id:
                    record(post_id, other, language, "exact narrative", 1.0)
        advance()
    for language, group in by_language.items():
        for left, right, score in similar_pairs(group, 0.68, advance if progress else None):
            record(left, right, language, "near narrative", score)
    for language, group in title_groups.items():
        for left, right, score in similar_pairs(group, 0.80, advance if progress else None):
            if categories[left] != categories[right] and categories[left] in WORKFLOW and categories[right] in WORKFLOW:
                continue
            record(left, right, language, "similar topic", score)
    return {post_id: sorted(values.values(), key=lambda row: (-row[0], -row[1], row[2], row[3]))[:MAX_EVIDENCE]
            for post_id, values in best.items()}


def comparison_findings(kinds, repeated, shared_words, percentages):
    """Shared scoring rules; candidate selection and coverage remain separate."""
    findings = []
    if "exact narrative" in kinds:
        findings.append("Exact normalized narrative across posts; verify distinct facts and purpose")
    if "near narrative" in kinds:
        findings.append("Similar multilingual narrative across posts; inspect matching posts")
    if repeated:
        findings.append("Identical substantial passage across posts; review for generic or justified shared text")
    if any(shared_words.get(lang, 0) >= 90 and percentages.get(lang, 0) >= 35 for lang in LANGUAGES):
        findings.append("Review concentrated shared narrative; distinguish reusable official facts from generic template filler")
    return findings
