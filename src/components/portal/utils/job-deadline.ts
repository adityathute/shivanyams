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
  displayDate?: string;
  badgeTone?: "info" | "success" | "warning" | "danger" | "secondary";
};

export function confirmedDay(value?: string | null): string {
  const day = value?.slice(0, 10) || "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return "";
  const timestamp = Date.parse(day + "T00:00:00Z");
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === day ? day : "";
}

export function confirmedWindow(entry?: ImportantDate): { date: string; start?: string; revised: boolean } {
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

function admitSchedule(item: Item, now: number) {
  const entry = item.important_dates?.find(row => row.date_type === "admit_card");
  const window = confirmedWindow(entry);
  const fallback = !entry || ["tentative", "announced_later", "month_year"].includes(entry.date_format);
  const date = window.date || (fallback ? confirmedDay(item.admit_card_details?.release_date) : "");
  const today = new Date(now + 19800000).toISOString().slice(0, 10);
  const dayNumber = (day: string) => Date.parse(day + "T00:00:00Z") / 86400000;
  const daysUntil = (day: string) => dayNumber(day) - dayNumber(today);
  const release = entry?.date_format === "range"
    ? (window.date ? window.start || "" : "")
    : date;
  const detail = item.admit_card_details;
  const hasLink = [detail?.download_url, detail?.login_url].some(value => {
    try { return ["https:", "http:"].includes(new URL(value || "").protocol); }
    catch { return false; }
  });
  const released = Boolean(release && release <= today && hasLink);
  const examKinds = new Set(["exam_date", "preliminary_exam", "main_exam", "other_exam"]);
  const ownDates = (item.important_dates || []).filter(row => examKinds.has(row.date_type));
  const parent = item.related_posts?.find(row =>
    row.post.category?.slug === "exams" && row.post.examination_summary
  )?.post.examination_summary;
  // Prefer the admit card's own confirmed schedule. If absent, inherit the
  // linked published examination's dates (including multiple dates/ranges).
  const examDates = ownDates.length ? ownDates
    : (parent?.important_dates || []).filter(row => examKinds.has(row.date_type));
  const schedule = examDates.flatMap(row => {
    const bounds = confirmedWindow(row);
    if (!bounds.date) return [];
    return [{ start: bounds.start || bounds.date, end: bounds.date,
      range: Boolean(bounds.start && bounds.start !== bounds.date) }];
  });
  if (!examDates.length) {
    const examDay = confirmedDay(detail?.examination_date || item.event_date || parent?.event_date);
    if (examDay) schedule.push({ start: examDay, end: examDay, range: false });
  }
  schedule.sort((a, b) => a.start.localeCompare(b.start));
  const future = schedule.find(row => row.end >= today);
  const completeSchedule = !examDates.length || schedule.length === examDates.length;
  const allCompleted = schedule.length > 0 && !future && completeSchedule;
  const next = future && (future.start > today ? future.start : today);
  const delta = next ? daysUntil(next) : null;
  const between = Boolean(future && !future.range && schedule.some(row => row.end < today));
  const ongoing = Boolean(future?.range && future.start <= today);
  const last = schedule.reduce((end, row) => row.end > end ? row.end : end, "");
  const expiry = [confirmedDay(item.end_date), window.start ? window.date : "",
    completeSchedule ? last : ""].filter(Boolean).sort()[0];
  const available = Boolean(released && !allCompleted && expiry && expiry >= today);
  return { release, released, schedule, future, allCompleted, next, delta, between, ongoing, daysUntil, last, available };
}

const admitOrder = { today: 0, ongoing: 1, upcoming: 2, undated: 3, completed: 4 };
export type AdmitFilter = "exam-priority" | "today" | "ongoing" | "upcoming" | "completed" | "available";

export function sortAdmitCards(items: Item[], filter: AdmitFilter, now: number) {
  // Resolve each schedule once. Publication time only breaks ties within a group.
  return items.map(item => {
    const { ongoing, delta, next, future, last, allCompleted, available, release } = admitSchedule(item, now);
    const group: keyof typeof admitOrder = allCompleted ? "completed" : ongoing ? "ongoing"
      : delta === 0 ? "today" : next ? "upcoming" : "undated";
    const day = allCompleted ? last : ongoing ? future!.end : next || release;
    const recency = Math.max(Date.parse(item.published_at || "") || 0, Date.parse(item.updated_at || "") || 0)
      || Date.parse(item.date || "") || 0;
    return { item, group, available, day, recency };
  }).filter(row => filter === "exam-priority" || (filter === "available" ? row.available : row.group === filter))
    .sort((a, b) => admitOrder[a.group] - admitOrder[b.group]
      || (a.group === "completed" || a.group === "undated" ? b.day.localeCompare(a.day) : a.day.localeCompare(b.day))
      || b.recency - a.recency)
    .map(row => row.item);
}

export function getWorkflowListingDate(item: Item, language: string, now = Date.now()): WorkflowListingDate | null {
  const label = (en: string, mr: string, hi: string) => language === "mr" ? mr : language === "hi" ? hi : en;
  const exam = item.type === "examination" || item.type === "exam";
  const admit = item.type === "admit";
  const result = item.type === "result";
  const scheme = item.type === "scheme";
  if (!exam && !admit && !result && !scheme) return null;
  const answerKey = result && item.result_details?.result_type === "answer_key";
  // Admit card listings switch from the release date to the examination schedule.
  // Never interpret an unknown month/year or tentative day as an exact deadline.
  if (admit) {
    const { release, released, schedule, future, allCompleted, next, delta, between, ongoing, daysUntil, last } = admitSchedule(item, now);
    let badge: string;
    let status: WorkflowListingDate["status"];
    let displayDate = release || schedule[0]?.start || "";
    const monthNames = language === "mr"
      ? ["जानेवारी", "फेब्रुवारी", "मार्च", "एप्रिल", "मे", "जून", "जुलै", "ऑगस्ट", "सप्टेंबर", "ऑक्टोबर", "नोव्हेंबर", "डिसेंबर"]
      : language === "hi"
        ? ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"]
        : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const parts = (value: string) => {
      const [year, month, day] = value.split("-");
      return { year, month, day, monthLabel: monthNames[Number(month) - 1] };
    };
    const full = (value: string) => {
      const p = parts(value);
      return `${p.day} ${p.monthLabel} ${p.year}`;
    };
    const rangeJoin = language === "mr" ? " ते " : language === "hi" ? " से " : " to ";
    const dateJoin = " & ";
    const formatted: string[] = [];
    for (let i = 0; i < schedule.length;) {
      const current = schedule[i];
      if (current.range) {
        const a = parts(current.start), b = parts(current.end);
        formatted.push(a.year === b.year && a.month === b.month
          ? `${a.day}${rangeJoin}${b.day} ${b.monthLabel} ${b.year}`
          : a.year === b.year
            ? `${a.day} ${a.monthLabel}${rangeJoin}${full(current.end)}`
            : `${full(current.start)}${rangeJoin}${full(current.end)}`);
        i++;
        continue;
      }
      let end = i + 1;
      const first = parts(current.start);
      while (end < schedule.length && !schedule[end].range) {
        const next = parts(schedule[end].start);
        if (next.month !== first.month || next.year !== first.year) break;
        end++;
      }
      // Compact only the label. Keep every sitting for today's badge and the next exam.
      const dates = [...new Set(schedule.slice(i, end).map(row => parts(row.start).day))];
      const days: string[] = [];
      for (let start = 0; start < dates.length;) {
        let last = start;
        while (last + 1 < dates.length && Number(dates[last + 1]) === Number(dates[last]) + 1) last++;
        if (last - start >= 2) days.push(`${dates[start]}-${dates[last]}`);
        else days.push(...dates.slice(start, last + 1));
        start = last + 1;
      }
      const joined = days.length === 1 ? days[0]
        : days.length === 2 ? days.join(dateJoin)
        : `${days.slice(0, -1).join(", ")}${dateJoin}${days[days.length - 1]}`;
      formatted.push(`${joined} ${first.monthLabel} ${first.year}`);
      i = end;
    }
    const displaySchedule = formatted.join(dateJoin);
    if (allCompleted) {
      badge = label("Exam Completed", "परीक्षा पूर्ण", "परीक्षा समाप्त");
      status = "expired";
      displayDate = last;
    } else if (!released && release && daysUntil(release) > 0) {
      const remaining = daysUntil(release);
      badge = remaining !== null && remaining > 1
        ? label(`Admit Card in ${remaining} Days`, `${remaining} दिवसांत हॉल तिकीट`, `${remaining} दिन में एडमिट कार्ड`)
        : remaining === 1
          ? label("Admit Card Tomorrow", "उद्या हॉल तिकीट", "कल एडमिट कार्ड")
          : label("Coming Soon", "लवकरच उपलब्ध", "जल्द उपलब्ध");
      status = "upcoming";
    } else if (ongoing) {
      badge = label("Exam Ongoing", "परीक्षा सुरू", "परीक्षा जारी");
      status = "soon";
      displayDate = future!.end;
    } else if (delta === 0) {
      badge = label("Exam Today", "आज परीक्षा", "आज परीक्षा");
      status = "urgent";
      displayDate = next!;
    } else if (delta === 1) {
      badge = label("Exam Tomorrow", "उद्या परीक्षा", "कल परीक्षा");
      status = "soon";
      displayDate = next!;
    } else if (delta !== null && delta <= 7) {
      badge = between
        ? label(`Next Exam in ${delta} Days`, `पुढील परीक्षा ${delta} दिवसांत`, `अगली परीक्षा ${delta} दिन में`)
        : label(`Exam in ${delta} Days`, `परीक्षा ${delta} दिवसांत`, `परीक्षा ${delta} दिन में`);
      status = "soon";
      displayDate = next!;
    } else if (released) {
      badge = label("Admit Card Released", "हॉल तिकीट प्रसिद्ध", "एडमिट कार्ड जारी");
      status = "open";
      displayDate = release;
    } else {
      // A missing release date or download link must not hide a confirmed exam
      // schedule behind a misleading blue "Coming Soon" status.
      badge = label("Coming Soon", "लवकरच उपलब्ध", "जल्द उपलब्ध");
      status = "declared";
    }
    if (!displayDate) return null;
    const badgeTone = status === "expired" ? "secondary" : status === "urgent" ? "danger"
      : status === "upcoming" ? "info" : status === "open" ? "success" : status === "declared" ? "secondary" : "warning";
    return { label: badge, date: displayDate, displayDate: displaySchedule || undefined,
      status, extended: false, badgeTone };
  }
  const kind = exam || scheme ? "application_end" : answerKey ? "answer_key" : "result";
  const entry = item.important_dates?.find(row => row.date_type === kind);
  const window = confirmedWindow(entry);
  const detailDate = result ? item.result_details?.result_date : item.end_date;
  // A confirmed detail date may replace an explicitly tentative/unknown release,
  // but never an incomplete revised date or an incomplete download range.
  const fallbackAllowed = !entry || (!exam && !scheme && ["tentative", "announced_later", "month_year"].includes(entry.date_format));
  const date = window.date || (fallbackAllowed ? confirmedDay(detailDate) : "");
  if (!date) return null;
  if (result && !answerKey) {
    const today = new Date(now + 19800000).toISOString().slice(0, 10);
    const dayDelta = Math.round((Date.parse(date + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86400000);
    // A published Result post with a usable result link takes precedence over
    // a scheduled date: official results can be declared earlier than expected.
    const confirmedRelease = [
      item.result_details?.result_url,
      item.result_details?.merit_list_url,
      item.result_details?.scorecard_url,
      item.result_details?.cut_off_url,
    ].some(value => {
      try {
        return ["https:", "http:"].includes(new URL(value || "").protocol);
      } catch {
        return false;
      }
    });
    let badge: string;
    let status: WorkflowListingDate["status"];
    let badgeTone: WorkflowListingDate["badgeTone"];
    if (confirmedRelease) {
      badge = label("Result Declared", "निकाल जाहीर", "रिजल्ट घोषित");
      status = "open";
      badgeTone = "success";
    } else if (dayDelta > 1) {
      badge = label(`Result in ${dayDelta} Days`, `${dayDelta} दिवसांत निकाल`, `${dayDelta} दिन में रिजल्ट`);
      status = "upcoming";
      badgeTone = "info";
    } else if (dayDelta === 1) {
      badge = label("Result Tomorrow", "उद्या निकाल", "कल रिजल्ट");
      status = "soon";
      badgeTone = "warning";
    } else {
      badge = label("Result Awaited", "निकाल प्रतीक्षेत", "रिजल्ट प्रतीक्षित");
      status = "declared";
      badgeTone = "secondary";
    }
    return { label: badge, date, status, badgeTone, extended: false };
  }
  let status: WorkflowListingDate["status"] = getJobDeadlineStatus(date, now);
  const cutoffTime = entry?.date_format === "revised_with_time" ? entry.new_time : entry?.date_format === "single" ? entry.time : null;
  if ((exam || scheme) && cutoffTime && /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?$/.test(cutoffTime)) {
    const cutoff = Date.parse(date + "T" + (cutoffTime.length === 5 ? cutoffTime + ":00" : cutoffTime) + "+05:30");
    if (Number.isFinite(cutoff) && now >= cutoff) status = "expired";
  }
  const future = (day: string) => ["soon", "open"].includes(getJobDeadlineStatus(day, now));
  let badge = label("Last Date", "अंतिम तारीख", "अंतिम तिथि");
  if (result) {
    status = future(date) ? "upcoming" : "declared";
    badge = answerKey
      ? status === "upcoming" ? label("Answer Key Date", "उत्तरतालिका तारीख", "उत्तर कुंजी तिथि") : label("Answer Key Released", "उत्तरतालिका प्रसिद्ध", "उत्तर कुंजी जारी")
      : status === "upcoming" ? label("Result Date", "निकालाची तारीख", "परिणाम की तिथि") : label("Result Declared", "निकाल जाहीर", "परिणाम घोषित");
  }
  const extended = (exam || scheme) && window.revised && hasActiveExtendedDeadline(item, now);
  if (exam || scheme) {
    if (scheme && item.scheme_details?.scheme_status === "closed") status = "expired";
    // Examination listing always represents the application closing date, not the exam date.
    // Match the exclusive Jobs badge priority, including a same-day time cutoff.
    if (status === "expired") badge = label("Applications Closed", "अर्ज बंद", "आवेदन बंद");
    else if (status === "urgent") badge = label("Last Day Today", "आज शेवटचा दिवस", "आज अंतिम दिन");
    else if (extended) badge = getExtendedDeadlineLabel(language);
    else if (status === "soon") badge = label("Closing Soon", "लवकरच संपणार", "जल्द समाप्त");
    else badge = label("Last Date", "शेवटची तारीख", "अंतिम तिथि");
  }
  return { label: badge, date, status, extended: exam || scheme ? extended && status !== "urgent" && status !== "expired" : extended };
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

/** Homepage visibility only: do not delete or hide archived content elsewhere. */
export function isHomepagePostVisible(item: Item, now = Date.now()): boolean {
  if (item.type === "job") {
    const entry = item.important_dates?.find(row => row.date_type === "application_end");
    const date = entry ? confirmedWindow(entry).date : confirmedDay(item.end_date);
    if (!date) return true;
    const time = entry?.date_format === "revised_with_time" ? entry.new_time : entry?.date_format === "single" ? entry.time : null;
    const cutoff = time && /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?$/.test(time) ? Date.parse(date + "T" + time + "+05:30") : NaN;
    return getJobDeadlineStatus(date, now) !== "expired" && !(Number.isFinite(cutoff) && now >= cutoff);
  }
  if (item.type === "scheme" && item.scheme_details?.scheme_status === "closed") return false;
  if (item.type === "scheme" || item.type === "exam" || item.type === "examination" || item.type === "admit") {
    return getWorkflowListingDate(item, "en", now)?.status !== "expired";
  }
  return true;
}
