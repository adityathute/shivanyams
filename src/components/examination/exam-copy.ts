/* File Location: shivanyams/src/components/examination/exam-copy.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2)
 * Repository Commit: af4308d1d922b460488ea1456b1af883848b2fa2
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared exam translations. UI/CSS: 0; integration verification pending.
 */
export const examTypeLabels: Record<string, Record<"en" | "mr" | "hi", string>> = {
  "recruitment": {
    "en": "Recruitment Exams",
    "mr": "भरती परीक्षा",
    "hi": "भर्ती परीक्षाएँ"
  },
  "entrance": {
    "en": "Entrance Exams",
    "mr": "प्रवेश परीक्षा",
    "hi": "प्रवेश परीक्षाएँ"
  },
  "departmental": {
    "en": "Departmental Exams",
    "mr": "विभागीय परीक्षा",
    "hi": "विभागीय परीक्षाएँ"
  },
  "competitive": {
    "en": "Competitive Exams",
    "mr": "स्पर्धा परीक्षा",
    "hi": "प्रतियोगी परीक्षाएँ"
  },
  "board": {
    "en": "Board Exams",
    "mr": "मंडळ परीक्षा",
    "hi": "बोर्ड परीक्षाएँ"
  },
  "university": {
    "en": "University Exams",
    "mr": "विद्यापीठ परीक्षा",
    "hi": "विश्वविद्यालय परीक्षाएँ"
  },
  "eligibility": {
    "en": "Eligibility Exams",
    "mr": "पात्रता परीक्षा",
    "hi": "पात्रता परीक्षाएँ"
  },
  "scholarship": {
    "en": "Scholarship Exams",
    "mr": "शिष्यवृत्ती परीक्षा",
    "hi": "छात्रवृत्ति परीक्षाएँ"
  },
  "professional": {
    "en": "Professional Exams",
    "mr": "व्यावसायिक परीक्षा",
    "hi": "व्यावसायिक परीक्षाएँ"
  },
  "other": {
    "en": "Other Exams",
    "mr": "इतर परीक्षा",
    "hi": "अन्य परीक्षाएँ"
  }
};
export const examModeLabels: Record<string, Record<"en" | "mr" | "hi", string>> = {
  "online": {
    "en": "Online",
    "mr": "ऑनलाइन",
    "hi": "ऑनलाइन"
  },
  "offline": {
    "en": "Offline",
    "mr": "ऑफलाइन",
    "hi": "ऑफ़लाइन"
  },
  "both": {
    "en": "Online and offline",
    "mr": "ऑनलाइन आणि ऑफलाइन",
    "hi": "ऑनलाइन और ऑफ़लाइन"
  }
};
export const examStatusLabels: Record<string, Record<"en" | "mr" | "hi", string>> = {
  "postponed": {
    "en": "Postponed",
    "mr": "पुढे ढकलले",
    "hi": "स्थगित"
  },
  "cancelled": {
    "en": "Cancelled",
    "mr": "रद्द",
    "hi": "रद्द"
  },
  "admit_card_released": {
    "en": "Admit Card Released",
    "mr": "प्रवेशपत्र उपलब्ध",
    "hi": "प्रवेश पत्र जारी"
  },
  "result_declared": {
    "en": "Result Declared",
    "mr": "निकाल जाहीर",
    "hi": "परिणाम घोषित"
  }
};
