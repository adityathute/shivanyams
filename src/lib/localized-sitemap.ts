import type { PublicLocale } from "./public-locale";
import type { MetadataRoute } from "next";

/** Future sitemap expansion. Reviewed locales must come from an independent
 * approval source, not automatically from nonempty translation fields.
 * No expansion occurs during development or preview.
 */
export function expandLocalizedSitemap(
  entries: MetadataRoute.Sitemap,
  siteUrl: string,
  indexingEnabled: boolean,
  reviewedLocales: (path: string) => readonly PublicLocale[],
): MetadataRoute.Sitemap {
  if (!indexingEnabled) return entries;
  const origin = new URL(siteUrl).origin;
  const seen = new Set(entries.map(entry => entry.url));
  const result: MetadataRoute.Sitemap = [];
  for (const entry of entries) {
    result.push(entry);
    const url = new URL(entry.url);
    const path = url.pathname;
    if (url.origin !== origin || url.search || url.hash ||
        !/^\/(?:[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*)?$/.test(path) ||
        /^\/(?:en|mr|hi|admin|staff|api)(?:\/|$)/.test(path)) continue;
    const approved = reviewedLocales(path);
    if (!approved.includes("en")) continue;
    for (const locale of ["mr", "hi"] as const) {
      if (!approved.includes(locale)) continue;
      const localized = origin + "/" + locale + (path === "/" ? "" : path);
      if (seen.has(localized)) continue;
      seen.add(localized);
      result.push({ ...entry, url: localized });
      if (result.length > 50000) throw new Error("Split sitemap before expanding beyond 50,000 URLs");
    }
  }
  if (result.length > 50000) throw new Error("Sitemap URL limit exceeded");
  return result;
}
