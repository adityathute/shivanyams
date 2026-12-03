/* File Location: shivanyams/src/components/examination/exam-copy.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2)
 * Repository Commit: 361f2f5f46fe7f2398d8660e5f45ef5b472ae170
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared exam translations. UI/CSS: 0; integration verification pending. Complete exam status and mode labels plus application mode, question type and stage translations.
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
  other: { en: "Other", mr: "इतर", hi: "अन्य" },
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
  normal: { en: "Normal", mr: "सामान्य", hi: "सामान्य" },
  scheduled: { en: "Scheduled", mr: "नियोजित", hi: "निर्धारित" },
  rescheduled: { en: "Rescheduled", mr: "पुनर्नियोजित", hi: "पुनर्निर्धारित" },
  completed: { en: "Completed", mr: "पूर्ण", hi: "पूर्ण" },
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

export const examStageLabels: Record<string, Record<"en" | "mr" | "hi", string>> = {
  single: { en: "Single Stage", mr: "एक टप्पा", hi: "एक चरण" },
  preliminary: { en: "Preliminary", mr: "पूर्व परीक्षा", hi: "प्रारंभिक परीक्षा" },
  main: { en: "Main", mr: "मुख्य परीक्षा", hi: "मुख्य परीक्षा" },
  practical: { en: "Practical", mr: "प्रात्यक्षिक", hi: "प्रायोगिक" },
  other: { en: "Other", mr: "इतर", hi: "अन्य" },
};

export const examApplicationModeLabels: Record<string, Record<"en" | "mr" | "hi", string>> = {
  online: examModeLabels.online, offline: examModeLabels.offline, both: examModeLabels.both,
  not_required: { en: "Not Required", mr: "आवश्यक नाही", hi: "आवश्यक नहीं" },
};

export const examQuestionTypeLabels: Record<string, Record<"en" | "mr" | "hi", string>> = {
  mcq: { en: "Multiple Choice (MCQ)", mr: "बहुपर्यायी (MCQ)", hi: "बहुविकल्पीय (MCQ)" },
  descriptive: { en: "Descriptive", mr: "वर्णनात्मक", hi: "वर्णनात्मक" },
  mixed: { en: "Mixed", mr: "मिश्र", hi: "मिश्रित" },
  practical: examStageLabels.practical, other: examStageLabels.other,
};
