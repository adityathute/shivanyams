/*
 * File Location: shivanyams/src/components/portal/utils/job-deadline.ts
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 4775cd3348874e926728b065b4ff968e83cf2e5d
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared job deadline helpers; India calendar comparison, unknown month-only and incomplete revised/range deadlines remain unclassified. UI/CSS: 0; browser integration pending. Extended deadline badges expire using the revised India deadline; historical dates retained.
 */
import type { ImportantDate, Item } from "../data/portal-data";

export type JobDeadlineStatus = "urgent" | "soon" | "open" | "expired";

export function isJobDeadlineRevised(item: Item): boolean {
  const applicationEnd = item.important_dates?.find(
    (entry) => entry.date_type === "application_end",
  );
  return applicationEnd?.date_format === "revised" ||
    applicationEnd?.date_format === "revised_with_time";
}

// Keep revision history visible after expiry; only the badge is time-limited.
export function hasActiveExtendedDeadline(item: Item, now = Date.now()): boolean {
  if (!isJobDeadlineRevised(item)) return false;
  const deadline = getJobApplicationDeadline(item);
  if (getJobDeadlineStatus(deadline, now) === "expired") return false;

  const applicationEnd = item.important_dates?.find(
    (entry) => entry.date_type === "application_end",
  );
  if (applicationEnd?.date_format === "revised_with_time" && applicationEnd.new_time) {
    const time = applicationEnd.new_time.trim();
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?$/.test(time)) return false;
    const cutoff = Date.parse(deadline.slice(0, 10) + "T" + (time.length === 5 ? time + ":00" : time) + "+05:30");
    return Number.isFinite(cutoff) && now < cutoff;
  }
  return true;
}

export function getExtendedDeadlineLabel(language: string): string {
  if (language === "mr") return "मुदतवाढ";
  if (language === "hi") return "तिथि बढ़ाई गई";
  return "Date Extended";
}

export function getJobApplicationDeadline(item: Item): string {
  const applicationEnd = item.important_dates?.find(
    (entry) => entry.date_type === "application_end",
  );

  if (applicationEnd) {
    // A month-only date or incomplete revision is not a confirmed closing day.
    if (applicationEnd.date_format === "month_year") return "";
    if (
      applicationEnd.date_format === "revised" ||
      applicationEnd.date_format === "revised_with_time"
    ) {
      return applicationEnd.new_date || "";
    }
    if (applicationEnd.date_format === "range") {
      return applicationEnd.end_date || "";
    }
    return applicationEnd.date || applicationEnd.end_date || "";
  }

  return item.end_date || "";
}

export function getJobDeadlineStatus(dateValue: string, now = Date.now()): JobDeadlineStatus {
  const day = dateValue.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return "expired";
  const deadline = Date.parse(day + "T00:00:00Z");
  if (!Number.isFinite(deadline) || new Date(deadline).toISOString().slice(0, 10) !== day) return "expired";

  // Match category filters: India calendar date regardless of browser time zone.
  const today = Math.floor((now + 19800000) / 86400000);
  const daysRemaining = deadline / 86400000 - today;

  if (daysRemaining === 0) return "urgent";
  if (daysRemaining >= 1 && daysRemaining <= 3) return "soon";
  if (daysRemaining >= 4) return "open";
  return "expired";
}

/** One exclusive job-listing badge, ordered by the most actionable state. */
export function getJobListingBadge(item: Item, language: string, now = Date.now()): { label: string; status: JobDeadlineStatus; kind: "closed" | "today" | "extended" | "soon" | "last-date" } | null {
  const date = getJobApplicationDeadline(item);
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date.slice(0, 10))) return null;
  const status = getJobDeadlineStatus(date, now);
  const translate = (en: string, mr: string, hi: string) => language === "mr" ? mr : language === "hi" ? hi : en;
  if (status === "expired") return { label: translate("Applications Closed", "अर्ज बंद", "आवेदन बंद"), status, kind: "closed" };
  if (status === "urgent") return { label: translate("Last Day Today", "आज शेवटचा दिवस", "आज अंतिम दिन"), status, kind: "today" };
  if (hasActiveExtendedDeadline(item, now)) return { label: getExtendedDeadlineLabel(language), status, kind: "extended" };
  if (status === "soon") return { label: translate("Closing Soon", "लवकरच संपणार", "जल्द समाप्त"), status, kind: "soon" };
  return { label: translate("Last Date", "शेवटची तारीख", "अंतिम तिथि"), status, kind: "last-date" };
}

export function formatJobApplicationDeadline(dateValue: string): string {
  const [year, month, day] = dateValue.slice(0, 10).split("-");
  return year && month && day ? [day, month, year].join("/") : "";
}


export type WorkflowListingDate = {
  label: string;
  start?: string;
  date: string;
  status: JobDeadlineStatus | "declared" | "upcoming";
  extended: boolean;
};

function confirmedDay(value?: string | null): string {
  const day = value?.slice(0, 10) || "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return "";
  const timestamp = Date.parse(day + "T00:00:00Z");
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === day ? day : "";
}

function confirmedWindow(entry?: ImportantDate): { date: string; start?: string; revised: boolean } {
  if (!entry) return { date: "", revised: false };
  if (entry.date_format === "revised" || entry.date_format === "revised_with_time") {
    return { date: confirmedDay(entry.new_date), revised: true };
  }
  if (entry.date_format === "range") {
    const start = confirmedDay(entry.start_date);
    const date = confirmedDay(entry.end_date);
    return start && date && start <= date ? { start, date, revised: false } : { date: "", revised: false };
  }
  return { date: entry.date_format === "single" ? confirmedDay(entry.date) : "", revised: false };
}

export function getWorkflowListingDate(item: Item, language: string, now = Date.now()): WorkflowListingDate | null {
  const label = (en: string, mr: string, hi: string) => language === "mr" ? mr : language === "hi" ? hi : en;
  const exam = item.type === "examination" || item.type === "exam";
  const admit = item.type === "admit";
  const result = item.type === "result";
  if (!exam && !admit && !result) return null;
  const answerKey = result && item.result_details?.result_type === "answer_key";
  const kind = exam ? "application_end" : admit ? "admit_card" : answerKey ? "answer_key" : "result";
  const entry = item.important_dates?.find(row => row.date_type === kind);
  const window = confirmedWindow(entry);
  const detailDate = admit ? item.admit_card_details?.release_date : result ? item.result_details?.result_date : item.end_date;
  // A confirmed detail date may replace an explicitly tentative/unknown release,
  // but never an incomplete revised date or an incomplete download range.
  const fallbackAllowed = !entry || (!exam && ["tentative", "announced_later", "month_year"].includes(entry.date_format));
  const date = window.date || (fallbackAllowed ? confirmedDay(detailDate) : "");
  if (!date) return null;
  // Admit cards use the official download window, never a common examination date.
  if (admit) {
    const today = new Date(now + 19800000).toISOString().slice(0, 10);
    const release = window.start || (entry?.date_format === "range" ? "" : date);
    const downloadEnd = window.start ? window.date : "";
    const remaining = downloadEnd
      ? (Date.parse(downloadEnd + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86400000
      : null;
    const available = Boolean(release && release <= today);
    const badge = !available
      ? label("Coming Soon", "लवकरच उपलब्ध", "जल्द उपलब्ध")
      : remaining !== null && remaining < 0
        ? label("Download Closed", "डाउनलोड बंद", "डाउनलोड बंद")
        : remaining === 0
          ? label("Last Date Today", "आज शेवटचा दिवस", "आज अंतिम दिन")
          : remaining === 1
            ? label("Last Date Tomorrow", "उद्या शेवटचा दिवस", "कल अंतिम दिन")
            : remaining !== null && remaining <= 7
              ? label(`${remaining} Days Left`, `${remaining} दिवस शिल्लक`, `${remaining} दिन शेष`)
              : label("Download Open", "डाउनलोड सुरू", "डाउनलोड चालू");
    const status: WorkflowListingDate["status"] = !available ? "upcoming"
      : remaining !== null && remaining < 0 ? "expired"
      : remaining === 0 ? "urgent"
      : remaining !== null && remaining <= 7 ? "soon" : "open";
    return { label: badge, date: downloadEnd || release, status, extended: false };
  }
  let status: WorkflowListingDate["status"] = getJobDeadlineStatus(date, now);
  const cutoffTime = entry?.date_format === "revised_with_time" ? entry.new_time : entry?.date_format === "single" ? entry.time : null;
  if ((exam || (admit && window.start)) && cutoffTime && /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?$/.test(cutoffTime)) {
    const cutoff = Date.parse(date + "T" + (cutoffTime.length === 5 ? cutoffTime + ":00" : cutoffTime) + "+05:30");
    if (Number.isFinite(cutoff) && now >= cutoff) status = "expired";
  }
  const future = (day: string) => ["soon", "open"].includes(getJobDeadlineStatus(day, now));
  let badge = label("Last Date", "अंतिम तारीख", "अंतिम तिथि");
  if (admit) {
    if (window.start) {
      badge = label("Download Period", "डाउनलोड कालावधी", "डाउनलोड अवधि");
      if (future(window.start)) status = "upcoming";
    } else {
      status = future(date) ? "upcoming" : "declared";
      badge = status === "upcoming" ? label("Release Date", "प्रसिद्धी तारीख", "जारी होने की तिथि") : label("Admit Card Released", "हॉल तिकीट प्रसिद्ध", "एडमिट कार्ड जारी");
    }
  } else if (result) {
    status = future(date) ? "upcoming" : "declared";
    badge = answerKey
      ? status === "upcoming" ? label("Answer Key Date", "उत्तरतालिका तारीख", "उत्तर कुंजी तिथि") : label("Answer Key Released", "उत्तरतालिका प्रसिद्ध", "उत्तर कुंजी जारी")
      : status === "upcoming" ? label("Result Date", "निकालाची तारीख", "परिणाम की तिथि") : label("Result Declared", "निकाल जाहीर", "परिणाम घोषित");
  }
  const extended = exam && window.revised && hasActiveExtendedDeadline(item, now);
  if (exam) {
    // Examination listing always represents the application closing date, not the exam date.
    // Match the exclusive Jobs badge priority, including a same-day time cutoff.
    if (status === "expired") badge = label("Applications Closed", "अर्ज बंद", "आवेदन बंद");
    else if (status === "urgent") badge = label("Last Day Today", "आज शेवटचा दिवस", "आज अंतिम दिन");
    else if (extended) badge = getExtendedDeadlineLabel(language);
    else if (status === "soon") badge = label("Closing Soon", "लवकरच संपणार", "जल्द समाप्त");
    else badge = label("Last Date", "शेवटची तारीख", "अंतिम तिथि");
  }
  return { label: badge, start: admit ? window.start : undefined, date, status, extended: exam ? extended && status !== "urgent" && status !== "expired" : extended };
}


// Confirmed, currently open recruitment windows, using India time.
export function getCurrentRecruitmentDeadline(item: Item, now = Date.now()): string {
  if (item.type !== "job") return "";
  const startEntry = item.important_dates?.find(row => row.date_type === "application_start");
  const endEntry = item.important_dates?.find(row => row.date_type === "application_end");
  const startWindow = confirmedWindow(startEntry);
  const endWindow = confirmedWindow(endEntry);
  const start = startEntry ? startWindow.start || startWindow.date : confirmedDay(item.start_date);
  const end = endEntry ? endWindow.date : confirmedDay(item.end_date);
  if (!end || (startEntry && !start) || (start && start > end)) return "";
  const today = new Date(now + 19800000).toISOString().slice(0, 10);
  if (end < today || (start && start > today)) return "";
  const time = endEntry?.date_format === "revised_with_time" ? endEntry.new_time : endEntry?.date_format === "single" ? endEntry.time : null;
  if (time) {
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?$/.test(time)) return "";
    const cutoff = Date.parse(end + "T" + (time.length === 5 ? time + ":00" : time) + "+05:30");
    if (!Number.isFinite(cutoff) || now >= cutoff) return "";
  }
  return end;
}
