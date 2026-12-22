/* File Location: shivanyams/src/lib/post-presentation.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2).
 * Repository Commit: 6d7d9a7a81e7bc4315c91f8229aa0969e1a7d212
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Share public post date formatting and feed/saved route mapping; preserve consumer policies. UI/SDK/custom/CSS: 0. React E: stable selected-detail identity and ordered category grouping; regression verification pending.
 */
import { slugify } from "./slugify";

type PostRouteItem = { type: string; slug?: string | null; title: string; id: string | number };

export function getPublicPostHref(item: PostRouteItem, source: "updates" | "saved"): string {
  const slug = item.slug || (source === "updates" ? slugify(item.title) : item.id);
  switch (item.type) {
    case "job": return `/jobs/${slug}`;
    case "scheme": return `/schemes/${slug}`;
    case "examination":
    case "exam": return `/${source === "updates" ? "exams" : "examination"}/${slug}`;
    case "admit": return `/admit-cards/${slug}`;
    case "result": return `/results/${slug}`;
    case "guide": return `/guides/${slug}`;
    case "video": return `/videos/${slug}`;
    case "tool": return `/tools/${slug}`;
    default: return source === "updates" ? "#" : "/";
  }
}

export function formatPublicPostDate(
  value: string,
  language: string,
  month: "short" | "long",
  fallback = "",
): string {
  if (!value) return fallback;
  const locale = language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN";
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? fallback : date.toLocaleDateString(locale, {
    day: "numeric", month, year: "numeric",
  });
}

// Resolve the selected post before transforming its display fields. A verified
// detail response (including null/404) always outranks anonymous list data.
export function selectPostDetailItem<T extends { updated_at?: string | null; published_at?: string | null; listingOnly?: boolean }>(
  preview: T | null | undefined,
  verified: boolean,
  current: T | null | undefined,
  listed: T | null | undefined,
): T | null | undefined {
  if (preview) return preview;
  if (verified) return current;
  if (listed?.listingOnly) return current;
  const updatedTime = (item: T | null | undefined) => Date.parse(item?.updated_at || item?.published_at || "") || 0;
  return current && listed && updatedTime(listed) > updatedTime(current) ? listed : current || listed;
}

/** Group rows in their original order; retain references and avoid repeated list scans. */
export function groupPostRows<T extends { type: string }>(rows: readonly T[]): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const group = groups.get(row.type);
    if (group) group.push(row);
    else groups.set(row.type, [row]);
  }
  return groups;
}
