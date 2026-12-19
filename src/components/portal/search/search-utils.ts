/* File Location: shivanyams/src/components/portal/search/search-utils.ts
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: 4348a5bcfc03635f1b108f625c6b702bb824552d
 * Cleanup Status: Cleanup Pending
 * Step 1: deduplicate exact repeated index values/keys without changing independent word matching. UI/SDK/custom/CSS: 0.
 * Cleanup Info: Compile multilingual search queries once per scan; preserve single-post API and stable date ordering. UI/SDK/CSS: 0. Local verification pending.
 */
import type { Item } from "../data/portal-data";

// Matching uses independent normalized words; exact repeated chunks add no new matches.
export function createPostSearchIndex(value: unknown): string {
  const searchableValues = new Set<string>();
  const visit = (entry: unknown, depth = 0) => {
    if (entry == null || depth > 8) return;
    if (typeof entry === "string" || typeof entry === "number") {
      searchableValues.add(String(entry));
      return;
    }
    if (Array.isArray(entry)) {
      entry.forEach((child) => visit(child, depth + 1));
      return;
    }
    if (typeof entry === "object") {
      Object.entries(entry as Record<string, unknown>).forEach(([key, child]) => {
        searchableValues.add(key.replace(/_/g, " "));
        visit(child, depth + 1);
      });
    }
  };

  visit(value);
  const raw = [...searchableValues].join(" ");
  // Queries match independent normalized terms by substring, never phrases.
  // Normalize the complete legacy index first, then retain each word once.
  const normalized = normalizeSearchText(raw);
  return normalized ? [...new Set(normalized.split(" "))].join(" ") : raw;
}

/** Normalize multilingual search input without changing Indic characters. */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\s\p{P}\p{S}]+/gu, " ")
    .trim();
}

/**
 * Search every published field already loaded for a post, including nested
 * job details, dates, links, FAQs, document requirements and translations.
 */
export function getSearchablePostText(item: Item): string {
  // The original API payload is retained during mapping, so this covers every
  // API field (including fields not currently rendered by the UI) efficiently.
  if (item.search_index) return normalizeSearchText(item.search_index);

  const values: string[] = [];
  const visit = (value: unknown, depth = 0) => {
    if (value == null || depth > 7) return;
    if (typeof value === "string" || typeof value === "number") {
      values.push(String(value));
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((entry) => visit(entry, depth + 1));
      return;
    }
    if (typeof value === "object") {
      Object.values(value as Record<string, unknown>).forEach((entry) =>
        visit(entry, depth + 1),
      );
    }
  };

  visit(item);
  return normalizeSearchText(values.join(" "));
}

/** Compile the query once for a complete listing scan, without retaining stale post data. */
export function createPostSearchMatcher(query: string): (item: Item) => boolean {
  const terms = normalizeSearchText(query).split(" ").filter(Boolean);
  if (!terms.length) return () => true;

  return (item) => {
    const searchableText = getSearchablePostText(item);
    return terms.every((term) => searchableText.includes(term));
  };
}

export function matchesPostSearch(item: Item, query: string): boolean {
  return createPostSearchMatcher(query)(item);
}

/** Parse each date once; retain the original stable comparator, including invalid dates. */
export function sortPostsByDate<T extends { date?: string | null }>(items: readonly T[]): T[] {
  return items.map(item => ({ item, time: new Date(item.date || "").getTime() }))
    .sort((a, b) => b.time - a.time)
    .map(({ item }) => item);
}

/** Format large post totals compactly (1,000 → 1k, 1,500 → 1.5k). */
export function formatCompactCount(value: number): string {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value).toLowerCase();
}
