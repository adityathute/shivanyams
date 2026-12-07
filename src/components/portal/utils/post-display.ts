/* File Location: shivanyams/src/components/portal/utils/post-display.ts
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: 67a6f3c72bad9f75dbbca67b5fb4bba2f28b5252
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared localized post display with existing listing and update fallback policies. UI/SDK/CSS: 0. Local verification pending.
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
