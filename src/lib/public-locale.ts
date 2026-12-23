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
  const normalized = base === "/" ? "/" : base.replace(/\/$/, "");
  if (locale === DEFAULT_PUBLIC_LOCALE) return normalized + suffix;
  return "/" + locale + (normalized === "/" ? "" : normalized) + suffix;
}

/** Explicit prefixes are recognized, including a possible legacy /en alias.
 * Unprefixed public pages have a stable English locale, not a cookie locale.
 */
export function publicRouteLocale(path: string): PublicLocale | null {
  return splitPublicLocale(path)?.locale ??
    (isLocalizablePublicPath(path) ? DEFAULT_PUBLIC_LOCALE : null);
}

/** Internal request header overwritten by proxy, never trusted from clients. */
export const PUBLIC_LOCALE_HEADER = "x-shivanya-public-locale";

/** Preserve existing links exactly when routing is inactive. */
export function publicNavigationHref(href: string, locale: PublicLocale | null, enabled: boolean): string {
  return enabled && locale ? localizedPublicHref(href, locale) : href;
}

/** Never distribute preview-only localized URLs as permanent social links.
 * Until localized indexing is approved, share the stable English URL.
 */
export function publicShareHref(href: string, indexingEnabled: boolean): string {
  if (indexingEnabled) return href;
  const url = new URL(href);
  if (!["http:", "https:"].includes(url.protocol)) return href;
  const localized = splitPublicLocale(url.pathname);
  if (!localized) return href;
  url.pathname = localized.path;
  return url.toString();
}

/** Shared multilingual API payloads use the base route, not three cache keys. */
export function publicDataPath(path: string | null, enabled: boolean): string | null {
  return enabled && path ? splitPublicLocale(path)?.path ?? path : path;
}

/** Analytics preserves the visited URL while deriving language from the route. */
export function publicAnalyticsLanguage(path: string, fallback: string, enabled: boolean): string {
  return enabled ? publicRouteLocale(path) ?? fallback : fallback;
}
