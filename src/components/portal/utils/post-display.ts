/* File Location: shivanyams/src/components/portal/utils/post-display.ts
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: e547fa45200d704a88d60d2558ddb48b3cff732e
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared localized post display with existing listing and update fallback policies. UI/SDK/CSS: 0. Local verification pending. Shared raw-text fallback for detail, FAQ and related tools added; existing trimmed listing/update policies retained.
 */
import type { Language } from "../../../i18n/types";
import type { Item } from "../data/portal-data";

function getLocalizedValue(
  language: Language,
  en?: string,
  mr?: string,
  hi?: string,
) {
  const values: Record<Language, string> = {
    en: en?.trim() || "",
    mr: mr?.trim() || "",
    hi: hi?.trim() || "",
  };

  return values[language] || values.en || values.mr || values.hi || "";
}

export function getListingItemCategory(item: Item, language: Language) {
  return getLocalizedValue(
    language,
    item.category_en,
    item.category_mr,
    item.category_hi,
  ) || item.category;
}

export function getListingItemTitle(item: Item, language: Language) {
  return getLocalizedValue(
    language,
    item.title_en,
    item.title_mr,
    item.title_hi,
  ) || item.title;
}

export function getListingItemDescription(item: Item, language: Language) {
  return getLocalizedValue(
    language,
    item.summary_en,
    item.summary_mr,
    item.summary_hi,
  ) || item.description;
}

export function getUpdateItemTitle(item: Item, language: Language): string {
  return (
    getLocalizedValue(language, item.title_en, item.title_mr, item.title_hi) ||
    item.title?.trim() ||
    ""
  );
}

export function getUpdateItemDescription(item: Item, language: Language): string {
  return (
    getLocalizedValue(
      language,
      item.summary_en,
      item.summary_mr,
      item.summary_hi,
    ) ||
    item.description?.trim() ||
    ""
  );
}

export function getUpdateItemCategory(item: Item, language: Language): string {
  return getLocalizedValue(
    language,
    item.category_en,
    item.category_mr,
    item.category_hi,
  );
}

/** Select nonblank text without trimming the selected value; preserve detail/FAQ/tool fallback order. */
export function getLocalizedText(
  language: string,
  en?: string,
  mr?: string,
  hi?: string,
) {
  const values =
    language === "mr"
      ? [mr, en, hi]
      : language === "hi"
        ? [hi, en, mr]
        : [en, mr, hi];

  return values.find((value) => value?.trim()) || "";
}
