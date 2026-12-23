"""Bounded near-repeat screening within one document, not AI attribution."""
from itertools import combinations

MAX_PASSAGES = 80
MAX_FINDINGS = 3
MAX_WORDS = 250


def template_repeats(locations):
    """Compare distinct substantial paragraphs, retaining numbers as evidence.
    Exact duplicates are handled by the existing audit. A near match may be
    legitimate official wording, so these observations never change scores.
    """
    candidates = []
    for text, paths in sorted(locations.items()):
        words = text.split()
        if not 18 <= len(words) <= MAX_WORDS or len(set(words)) < 12:
            continue
        # Three-word sequences preserve word order and avoid generic single-word matches.
        shingles = set(zip(words, words[1:], words[2:]))
        candidates.append((text, paths, shingles))
        if len(candidates) >= MAX_PASSAGES:
            break
    matches = []
    for (left, lp, a), (right, rp, b) in combinations(candidates, 2):
        if min(len(a), len(b)) * 100 < max(len(a), len(b)) * 70:
            continue
        overlap = len(a & b)
        score = overlap / len(a | b)
        if score >= 0.75:
            matches.append((score, lp[0], rp[0], left[:120], right[:120]))
    return sorted(matches, key=lambda item: (-item[0], item[1], item[2]))[:MAX_FINDINGS]
