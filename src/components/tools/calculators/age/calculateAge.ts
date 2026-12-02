/* File Location: shivanyams/src/components/tools/calculators/age/calculateAge.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 66f38e0090ba0d074ab6777b1f66302d8555b167
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Calendar age arithmetic retained; adds deterministic local-clock time parts and singular/plural labels for English, Marathi and Hindi. No API or database calls. UI/CSS: 0.
 */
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

/** Date in the device's local calendar, independent of its UTC offset. */
export function localDateValue(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/**
 * Calendar age plus local wall-clock time. A date-only birth is midnight;
 * a non-current calculation date is also midnight, so its time fields are zero.
 */
export function calendarAgeWithTime(birth: string, asOf: string, now: Date = new Date()): number[] {
  const age = calendarAge(birth, asOf);
  return asOf === localDateValue(now)
    ? [...age, now.getHours(), now.getMinutes(), now.getSeconds()]
    : [...age, 0, 0, 0];
}

const ageUnitLabels = {
  en: [["Year", "Years"], ["Month", "Months"], ["Day", "Days"], ["Hour", "Hours"], ["Minute", "Minutes"], ["Second", "Seconds"]],
  mr: [["वर्ष", "वर्षे"], ["महिना", "महिने"], ["दिवस", "दिवस"], ["तास", "तास"], ["मिनिट", "मिनिटे"], ["सेकंद", "सेकंद"]],
  hi: [["वर्ष", "वर्ष"], ["महीना", "महीने"], ["दिन", "दिन"], ["घंटा", "घंटे"], ["मिनट", "मिनट"], ["सेकंड", "सेकंड"]],
} as const;

/** Display the singular form for 0 and 1, as requested for all six units. */
export function getAgeUnitLabel(index: number, value: number, language: string): string {
  const labels = language === "mr" ? ageUnitLabels.mr : language === "hi" ? ageUnitLabels.hi : ageUnitLabels.en;
  return labels[index]?.[value > 1 ? 1 : 0] ?? "";
}
