import type { PublicLocale } from "./public-locale";

type PostText = Partial<Record<`${"title" | "summary" | "meta_title" | "meta_description"}_${PublicLocale}`, string | null>>;

function firstText(...values: (string | null | undefined)[]): string | undefined {
  return values.find(value => Boolean(value?.trim()))?.trim() || undefined;
}

/** Prefer the requested language; leave English fallback to the existing SEO
 * builder. Do not advertise translations in search during the inactive rollout.
 */
export function localizedPostText(post: PostText, locale: PublicLocale) {
  return {
    title: firstText(post[`meta_title_${locale}`], post[`title_${locale}`]),
    description: firstText(post[`meta_description_${locale}`], post[`summary_${locale}`]),
  };
}

export function localizedPreviewPolicy(path: string, locale: PublicLocale | null) {
  return {
    canonical: path,
    noindex: locale === "mr" || locale === "hi",
  };
}
