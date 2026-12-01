export const titles = {
  "image-converter": ["Image converter", "प्रतिमा रूपांतर", "इमेज कन्वर्टर"],
  "image-compressor": ["Image compressor", "प्रतिमा संक्षेपण", "इमेज कंप्रेसर"],
  "image-resizer": ["Image resizer", "प्रतिमेचा आकार बदला", "इमेज का आकार बदलें"],
  "passport-photo": ["Passport photo", "पासपोर्ट फोटो", "पासपोर्ट फोटो"],
  signature: [
    "Signature resizer",
    "स्वाक्षरीचा आकार बदला",
    "हस्ताक्षर का आकार बदलें",
  ],
  "pdf-split": ["Extract PDF pages", "PDF पाने वेगळी करा", "PDF पृष्ठ निकालें"],
  "pdf-merge": ["Merge PDFs", "PDF एकत्र करा", "PDF जोड़ें"],
  "pdf-rotate": ["Rotate PDF", "PDF फिरवा", "PDF घुमाएँ"],
  age: ["Age calculator", "वय कॅल्क्युलेटर", "आयु कैलकुलेटर"],
} as const;
export type Utility = keyof typeof titles;
export const isUtility = (key: string): key is Utility =>
  Object.hasOwn(titles, key);
export const quick = (key: Utility) =>
  ["age", "image-converter", "image-compressor"].includes(key);

export function calendarAge(birth: string, asOf: string) {
  if (!birth || !asOf || birth > asOf) throw new Error("dates");
  const start = new Date(birth + "T00:00:00Z"),
    end = new Date(asOf + "T00:00:00Z");
  if (!Number.isFinite(start.getTime() + end.getTime()))
    throw new Error("dates");
  let months =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    end.getUTCMonth() -
    start.getUTCMonth();
  function anniversary(offset: number) {
    const date = new Date(start);
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + offset + 1, 0);
    date.setUTCDate(Math.min(start.getUTCDate(), date.getUTCDate()));
    return date;
  }
  if (anniversary(months) > end) months--;
  return [
    Math.floor(months / 12),
    months % 12,
    (end.getTime() - anniversary(months).getTime()) / 86400000,
  ];
}
