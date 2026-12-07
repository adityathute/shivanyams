/*
 * File Location: shivanyams/src/components/portal/post/not-found-recommendations-config.ts
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 0cc22f0da8bc564fcbd3406eb191843ea945b387
 * Both repositories are read-only references.
 * Cleanup Status: Clean
 * Cleanup Info: Batch 13 audit. Config Audit: 0 UI components; 0 CSS selectors; localized labels cover en/hi/mr and fallback to English. No duplicate keys detected. Module encapsulation: NOT_FOUND_RECOMMENDATIONS_TEXT are now private; implementation and internal references unchanged. No UI/CSS changes; local verification pending.
 */
export const NOT_FOUND_RECOMMENDATIONS_LIMIT = 10;

const NOT_FOUND_RECOMMENDATIONS_TEXT = {
  mostViewed: {
    en: "Most Viewed",
    hi: "सबसे ज़्यादा देखे गए",
    mr: "सर्वाधिक पाहिलेले",
  },
  latest: {
    en: "Latest",
    hi: "नवीनतम",
    mr: "नवीनतम",
  },
  popularPosts: {
    en: "Popular posts",
    hi: "लोकप्रिय पोस्ट",
    mr: "लोकप्रिय पोस्ट",
  },
  recentPosts: {
    en: "Recent posts",
    hi: "हाल की पोस्ट",
    mr: "अलीकडील पोस्ट",
  },
  views: {
    en: "views",
    hi: "बार देखा गया",
    mr: "वेळा पाहिले",
  },
} as const;

export function getNotFoundRecommendationText(
  key: keyof typeof NOT_FOUND_RECOMMENDATIONS_TEXT,
  language: string,
) {
  const translations = NOT_FOUND_RECOMMENDATIONS_TEXT[key];
  return translations[language as keyof typeof translations] || translations.en;
}
