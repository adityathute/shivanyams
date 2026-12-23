import type { PublicLocale } from "./public-locale";

type TextField = "title" | "summary" | "body";
type TranslationFields = Partial<Record<`${TextField}_${PublicLocale}`, string | null>>;
export type TranslationIssue = "missing-title" | "missing-main-text" | "english-fallback" | "missing-local-script";

function normalized(value: string | null | undefined): string {
  return (value ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi, " ").normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
}

/** Conservative preliminary check, not a grammar or translation quality score.
 * A translated title plus substantive localized text is needed. Shared names,
 * numbers, links and English technical words are permitted. A populated English
 * article body must not silently fall back on the localized article.
 */
export function translationIssues(post: TranslationFields, locale: "mr" | "hi"): TranslationIssue[] {
  const title = normalized(post[`title_${locale}`]);
  const summary = normalized(post[`summary_${locale}`]);
  const body = normalized(post[`body_${locale}`]);
  const englishTitle = normalized(post.title_en);
  const englishSummary = normalized(post.summary_en);
  const englishBody = normalized(post.body_en);
  const issues = new Set<TranslationIssue>();
  const localScript = /[\u0904-\u0939\u0958-\u0961]/;
  if (!title) issues.add("missing-title");
  if ((!body && !summary) || (englishBody && !body) || (englishSummary && !summary)) issues.add("missing-main-text");
  if ((title && title === englishTitle) || (body && (body === englishBody || body === englishSummary)) || (summary && (summary === englishSummary || summary === englishBody))) issues.add("english-fallback");
  if ((title && !localScript.test(title)) || (body && !localScript.test(body)) || (summary && !localScript.test(summary))) issues.add("missing-local-script");
  return [...issues];
}

/** Explicitly keep localized URLs out of search during development/rollout.
 * Eligibility detection alone does not establish a complete translation.
 */
export function localizedIndexingAllowed(): boolean {
  return false;
}
