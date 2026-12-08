/* File Location: shivanyams/src/lib/post-presentation.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2).
 * Repository Commit: efc9dd86f429151288cfad39ea863e18c592901c
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Share public post date formatting and feed/saved route mapping; preserve consumer policies. UI/SDK/custom/CSS: 0.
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
