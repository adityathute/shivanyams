/** Public locale URL contract. No private, API or asset route is localized.
 * Routing activation is deliberately separate until SSR, metadata and links agree.
 */
export const PUBLIC_LOCALES = ["en", "mr", "hi"] as const;
export type PublicLocale = (typeof PUBLIC_LOCALES)[number];
export const DEFAULT_PUBLIC_LOCALE: PublicLocale = "en";

const CATEGORIES = new Set(["jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools"]);
const SINGLE_PAGES = new Set(["about", "contact", "privacy", "terms", "disclaimer", "feedback", "search", "updates", "useful-links", "sitemap", "batch-examination", "examination", "tags"]);

export function isPublicLocale(value: unknown): value is PublicLocale {
  return value === "en" || value === "mr" || value === "hi";
}

export function isLocalizablePublicPath(path: string): boolean {
  if (path === "/") return true;
  if (!path.startsWith("/") || path.includes("//") || /[.\\?#%]/.test(path)) return false;
  const segments = path.replace(/\/$/, "").slice(1).split("/");
  const [root] = segments;
  if (CATEGORIES.has(root)) {
    return segments.length <= 2 ||
      (root === "jobs" && segments.length === 4 && segments[1] === "related");
  }
  return SINGLE_PAGES.has(root) &&
    (segments.length === 1 || (["tags", "examination"].includes(root) && segments.length === 2));
}

export function splitPublicLocale(path: string): { locale: PublicLocale; path: string } | null {
  const match = /^\/(en|mr|hi)(?=\/|$)/.exec(path);
  if (!match || !isPublicLocale(match[1])) return null;
  const rest = path.slice(match[0].length) || "/";
  return isLocalizablePublicPath(rest) ? { locale: match[1], path: rest } : null;
}

/** Accept only root-relative public page hrefs; preserve query and fragment. */
export function localizedPublicHref(href: string, locale: PublicLocale): string {
  const index = href.search(/[?#]/);
  const path = index === -1 ? href : href.slice(0, index);
  const suffix = index === -1 ? "" : href.slice(index);
  const base = splitPublicLocale(path)?.path ?? path;
  if (!isLocalizablePublicPath(base)) return href;
  return "/" + locale + (base === "/" ? "" : base.replace(/\/$/, "")) + suffix;
}
