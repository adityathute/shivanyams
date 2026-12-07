/*
 * File Location: shivanyams/src/i18n/dictionaries/portal-dictionary.ts
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 93b2f70d28f8128936078791caa3cfd1d0366cd4
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Portal translation data and typed getter; adds three keys with complete EN/MR/HI parity for search/empty-feed messages. UI components: 0; CSS selectors: 0. Broader locale wording review pending. Dictionary object made module-private; translations, public getters and key types unchanged. UI/SDK/CSS: 0. Local checks pending.
 */
import type { Language } from "../types";

const portalDictionary = {
  updatesTitle: {
    en: "Latest Updates",
    mr: "ताज्या अपडेट्स",
    hi: "ताज़ा अपडेट्स",
  },
  viewAll: {
    en: "View All",
    mr: "सर्व पहा",
    hi: "सभी देखें",
  },
  all: {
    en: "All",
    mr: "सर्व",
    hi: "सभी",
  },
  new: {
    en: "New",
    mr: "नवीन",
    hi: "नया",
  },
  emptyUpdates: {
    en: "No updates found for this search.",
    mr: "या शोधासाठी अपडेट्स सापडले नाहीत.",
    hi: "इस खोज के लिए कोई अपडेट नहीं मिला।",
  },
  emptyUpdatesDescription: {
    en: "Fresh announcements and updates will appear here.",
    mr: "नवीन घोषणा आणि अपडेट्स येथे दिसतील.",
    hi: "नई घोषणाएँ और अपडेट यहाँ दिखाई देंगे।",
  },
  noUpdatesYet: {
    en: "No updates available yet.",
    mr: "अद्याप कोणतेही अपडेट्स उपलब्ध नाहीत.",
    hi: "अभी कोई अपडेट उपलब्ध नहीं है।",
  },
  noUpdatesYetDescription: {
    en: "Latest announcements and updates will appear here.",
    mr: "नवीन घोषणा आणि अपडेट्स येथे दिसतील.",
    hi: "नई घोषणाएँ और अपडेट यहाँ दिखाई देंगे।",
  },
} satisfies Record<string, Record<Language, string>>;

export function getPortalText(
  key: keyof typeof portalDictionary,
  language: Language,
): string {
  return portalDictionary[key][language];
}