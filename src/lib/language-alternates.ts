import type { PublicLocale } from "./public-locale";

/** Future indexing policy. Callers must supply independently reviewed languages,
 * never infer approval solely from populated fields or script detection.
 * Disabled and preview requests must not publish any language alternates.
 */
export function buildLanguageAlternates(
  path: string,
  locale: PublicLocale | null,
  indexingEnabled: boolean,
  reviewedLocales: readonly PublicLocale[],
): { canonical: string; languages?: Record<string, string> } {
  const base = path === "/" ? "/" : path.replace(/\/$/, "");
  const safe = /^\/(?:[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*)?$/.test(base);
  if (!indexingEnabled || !locale || !safe || !reviewedLocales.includes("en")) return { canonical: path };
  const url = (language: PublicLocale) => language === "en" ? base : "/" + language + (base === "/" ? "" : base);
  const eligible = (["en", "mr", "hi"] as const).filter(language => reviewedLocales.includes(language));
  if (eligible.length < 2 || !eligible.includes(locale)) return { canonical: path };
  return {
    canonical: url(locale),
    languages: { ...Object.fromEntries(eligible.map(language => [language, url(language)])), "x-default": base },
  };
}
