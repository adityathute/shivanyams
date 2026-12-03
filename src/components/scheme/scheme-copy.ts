/* File Location: shivanyams/src/components/scheme/scheme-copy.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2)
 * Repository Commit: 1fd4d5eb6a766ba9383139a0d9b764b8926c1711
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared scheme option labels and translated field metadata. UI/CSS: 0; runtime pending.
 */
export const schemeGovernmentLabels = {
  "central": {
    "en": "Central Government",
    "mr": "केंद्र सरकार",
    "hi": "केंद्र सरकार"
  },
  "state": {
    "en": "State Government",
    "mr": "राज्य सरकार",
    "hi": "राज्य सरकार"
  },
  "district": {
    "en": "District Level",
    "mr": "जिल्हास्तरीय",
    "hi": "जिला स्तर"
  },
  "local": {
    "en": "Local Government",
    "mr": "स्थानिक स्वराज्य संस्था",
    "hi": "स्थानीय सरकार"
  }
} as const;
export const schemeCategoryLabels = {
  "farmer": {
    "en": "Agriculture & Farmers",
    "mr": "शेती व शेतकरी",
    "hi": "कृषि व किसान"
  },
  "education": {
    "en": "Education & Scholarships",
    "mr": "शिक्षण व शिष्यवृत्ती",
    "hi": "शिक्षा व छात्रवृत्ति"
  },
  "women": {
    "en": "Women & Children",
    "mr": "महिला व बालक",
    "hi": "महिला व बच्चे"
  },
  "health": {
    "en": "Health & Medical",
    "mr": "आरोग्य",
    "hi": "स्वास्थ्य"
  },
  "employment": {
    "en": "Employment & Skills",
    "mr": "रोजगार व कौशल्य",
    "hi": "रोजगार व कौशल"
  },
  "housing": {
    "en": "Housing",
    "mr": "गृहनिर्माण",
    "hi": "आवास"
  },
  "pension": {
    "en": "Pension & Social Welfare",
    "mr": "पेन्शन व समाजकल्याण",
    "hi": "पेंशन व समाज कल्याण"
  },
  "business": {
    "en": "Business & Self-Employment",
    "mr": "व्यवसाय व स्वयंरोजगार",
    "hi": "व्यवसाय व स्वरोजगार"
  },
  "financial": {
    "en": "Financial Assistance",
    "mr": "आर्थिक मदत",
    "hi": "वित्तीय सहायता"
  },
  "other": {
    "en": "Other",
    "mr": "इतर",
    "hi": "अन्य"
  }
} as const;
export const schemeStatusLabels = {
  "open": {
    "en": "Applications Open",
    "mr": "अर्ज सुरू",
    "hi": "आवेदन खुले"
  },
  "closed": {
    "en": "Applications Closed",
    "mr": "अर्ज बंद",
    "hi": "आवेदन बंद"
  },
  "upcoming": {
    "en": "Upcoming",
    "mr": "लवकरच",
    "hi": "आगामी"
  },
  "ongoing": {
    "en": "Ongoing",
    "mr": "सतत सुरू",
    "hi": "चालू"
  },
  "suspended": {
    "en": "Suspended",
    "mr": "स्थगित",
    "hi": "स्थगित"
  }
} as const;
export const schemeModeLabels = {
  "online": {
    "en": "Online",
    "mr": "ऑनलाइन",
    "hi": "ऑनलाइन"
  },
  "offline": {
    "en": "Offline",
    "mr": "ऑफलाइन",
    "hi": "ऑफलाइन"
  },
  "both": {
    "en": "Online and Offline",
    "mr": "ऑनलाइन व ऑफलाइन",
    "hi": "ऑनलाइन व ऑफलाइन"
  },
  "not_required": {
    "en": "No Application Required",
    "mr": "अर्ज आवश्यक नाही",
    "hi": "आवेदन आवश्यक नहीं"
  }
} as const;
export const schemeTextFields = [
  [
    "scheme_name",
    "Scheme Name",
    "योजनेचे नाव",
    "योजना का नाम",
    false
  ],
  [
    "department",
    "Department",
    "विभाग",
    "विभाग",
    false
  ],
  [
    "applicable_area",
    "Applicable Area",
    "लागू क्षेत्र",
    "लागू क्षेत्र",
    false
  ],
  [
    "beneficiaries",
    "Beneficiaries",
    "लाभार्थी",
    "लाभार्थी",
    true
  ],
  [
    "benefit_type",
    "Benefit Type",
    "लाभाचा प्रकार",
    "लाभ का प्रकार",
    false
  ],
  [
    "benefits",
    "Scheme Benefits",
    "योजनेचे लाभ",
    "योजना के लाभ",
    true
  ],
  [
    "eligibility",
    "Eligibility Criteria",
    "पात्रता निकष",
    "पात्रता मानदंड",
    true
  ],
  [
    "age_limit",
    "Age Limit",
    "वयोमर्यादा",
    "आयु सीमा",
    false
  ],
  [
    "gender",
    "Gender",
    "लिंग",
    "लिंग",
    false
  ],
  [
    "income_limit",
    "Income Limit",
    "उत्पन्न मर्यादा",
    "आय सीमा",
    false
  ],
  [
    "residence_requirements",
    "Residence Requirements",
    "रहिवास अटी",
    "निवास आवश्यकताएँ",
    true
  ],
  [
    "exclusions",
    "Who Is Not Eligible?",
    "कोण पात्र नाही?",
    "कौन पात्र नहीं है?",
    true
  ],
  [
    "application_fees",
    "Application Fees",
    "अर्ज शुल्क",
    "आवेदन शुल्क",
    true
  ],
  [
    "required_documents",
    "Additional Document Information",
    "अतिरिक्त कागदपत्र माहिती",
    "अतिरिक्त दस्तावेज़ जानकारी",
    true
  ],
  [
    "application_process",
    "How to Apply",
    "अर्ज कसा करावा",
    "आवेदन कैसे करें",
    true
  ],
  [
    "selection_process",
    "Selection & Approval Process",
    "निवड व मंजुरी प्रक्रिया",
    "चयन व अनुमोदन प्रक्रिया",
    true
  ],
  [
    "disbursement",
    "Benefit Disbursement",
    "लाभ वितरण",
    "लाभ वितरण",
    true
  ],
  [
    "renewal_process",
    "Renewal Process",
    "नूतनीकरण प्रक्रिया",
    "नवीनीकरण प्रक्रिया",
    true
  ],
  [
    "instructions",
    "Important Instructions",
    "महत्त्वाच्या सूचना",
    "महत्वपूर्ण निर्देश",
    true
  ],
  [
    "office_details",
    "Office / Support Details",
    "कार्यालय / मदत तपशील",
    "कार्यालय / सहायता विवरण",
    true
  ]
] as const;

export function schemeGovernment(detail?: { government_level?: string; scheme_type?: string } | null) {
  return detail?.government_level ?? (detail?.scheme_type && detail.scheme_type in schemeGovernmentLabels ? detail.scheme_type : "");
}
export function schemeCategory(detail?: { scheme_category?: string; scheme_type?: string } | null) {
  return detail?.scheme_category ?? (detail?.scheme_type && detail.scheme_type in schemeCategoryLabels ? detail.scheme_type : "");
}
