/*
 * File Location: shivanyams/src/i18n/dictionaries/AnalyticsDictionary.ts
 * Reference Repositories: shivanya-sdk 1.1.1 (sdk-v2); shivanya-auth 1.0.4 (auth-v2), read-only.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Three-language consent copy, no UI/SDK components/CSS; runtime verification pending.
 */

import type { Language } from "shivanya-i18n";

const analyticsDictionary = {
    title: {
        en: "Cookie Preferences",
        mr: "कुकी सेटिंग्ज",
        hi: "कुकी सेटिंग्स",
    },
    description: {
        en: "We use optional Google Analytics cookies and first-party usage measurements (active time, scroll, video progress, guide read confirmations and successful tool actions) to improve our services. Tool inputs and files are not collected by these measurements.",
        mr: "सेवा सुधारण्यासाठी आम्ही Google Analytics च्या ऐच्छिक कुकीज आणि वापराचे मोजमाप (सक्रिय वेळ, स्क्रोल, व्हिडिओ प्रगती, मार्गदर्शिका वाचल्याची नोंद व यशस्वी टूल क्रिया) वापरतो. या मोजमापांसाठी टूलमधील माहिती किंवा फाइल्स गोळा केल्या जात नाहीत.",
        hi: "सेवाओं को बेहतर बनाने के लिए हम Google Analytics की वैकल्पिक कुकीज़ और उपयोग माप (सक्रिय समय, स्क्रॉल, वीडियो प्रगति, मार्गदर्शिका पढ़ने की पुष्टि और सफल टूल क्रियाएँ) इस्तेमाल करते हैं। इन मापों में टूल के इनपुट या फ़ाइलें एकत्र नहीं की जातीं।",
    },
    accept: {
        en: "Accept",
        mr: "स्वीकारा",
        hi: "स्वीकार करें",
    },
    reject: {
        en: "Reject",
        mr: "नाकारा",
        hi: "अस्वीकार करें",
    },
    privacy: {
        en: "Privacy Policy",
        mr: "गोपनीयता धोरण",
        hi: "गोपनीयता नीति",
    },
    accepted: {
        en: "Analytics enabled",
        mr: "विश्लेषण सुरू आहे",
        hi: "एनालिटिक्स चालू है",
    },
    rejected: {
        en: "Analytics disabled",
        mr: "विश्लेषण बंद आहे",
        hi: "एनालिटिक्स बंद है",
    },
    notConfigured: {
        en: "Google Analytics tracking is unavailable in this build.",
        mr: "या बिल्डमध्ये Google Analytics ट्रॅकिंग उपलब्ध नाही.",
        hi: "इस बिल्ड में Google Analytics ट्रैकिंग उपलब्ध नहीं है।",
    },
    pending: {
        en: "No preference selected",
        mr: "पसंती निवडलेली नाही",
        hi: "कोई प्राथमिकता नहीं चुनी गई",
    },
} satisfies Record<string, Record<Language, string>>;

export function getAnalyticsText(
    key: keyof typeof analyticsDictionary,
    language: Language,
): string {
    return analyticsDictionary[key][language];
}