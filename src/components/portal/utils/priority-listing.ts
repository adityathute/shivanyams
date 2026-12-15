import type { Item } from "../data/portal-data";
import { confirmedDay, confirmedWindow, getWorkflowListingDate, type WorkflowListingDate } from "./job-deadline";

const dayMs = 86_400_000;
const indiaOffset = 19_800_000;
const examKinds = new Set(["exam_date", "preliminary_exam", "main_exam", "other_exam"]);
const dayNumber = (value: string) => Date.parse(value + "T00:00:00Z") / dayMs;
const published = (item: Item) => Date.parse(item.published_at || item.date || "") || 0;
const recent = (value: string) => value ? -dayNumber(value) : Infinity;
const byDay = (value: string) => value ? dayNumber(value) : Infinity;

function dateField(item: Item, kind: string, fallback?: string | null) {
  const row = item.important_dates?.find(entry => entry.date_type === kind);
  const bounds = confirmedWindow(row);
  const day = row ? (kind === "application_start" ? bounds.start || bounds.date : bounds.date) : confirmedDay(fallback);
  const time = row?.date_format === "revised_with_time" ? row.new_time : row?.date_format === "single" ? row.time : "";
  const instant = day && time && /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?$/.test(time)
    ? Date.parse(day + "T" + time + "+05:30") : NaN;
  return { day, instant, revised: bounds.revised, unknown: Boolean(row && !day) };
}

function examPhase(item: Item, today: string) {
  const dates = (item.important_dates || []).filter(row => examKinds.has(row.date_type));
  const windows = dates.map(confirmedWindow);
  if (!dates.length) windows.push({ date: confirmedDay(item.event_date), revised: false });
  const active = windows.filter(w => (w.start || w.date) <= today && w.date >= today);
  if (active.length) return { phase: "ongoing", order: Math.min(...active.map(w => byDay(w.date))) };
  const next = windows.map(w => w.start || w.date).filter(day => day > today).sort()[0];
  if (next) return { phase: "upcoming", order: byDay(next) };
  if (windows.every(w => w.date)) return { phase: "completed", order: Math.min(...windows.map(w => recent(w.date))) };
  return { phase: "", order: Infinity };
}

function listing(item: Item, now: number, language: string, filter: string) {
  const today = new Date(now + indiaOffset).toISOString().slice(0, 10);
  const text = (en: string, mr: string, hi: string) => language === "mr" ? mr : language === "hi" ? hi : en;
  const tags = new Set<string>();
  let phaseOrder: number | undefined;
  function row(rank: number, order: number, label: string, date = "", status: WorkflowListingDate["status"] = "declared",
    badgeTone?: WorkflowListingDate["badgeTone"], extended = false) {
    const badge: WorkflowListingDate = { label, date, status, badgeTone, extended };
    return { item, rank: phaseOrder === undefined ? rank : 0, order: phaseOrder ?? order, tags, badge };
  }

  if (item.type === "result") {
    const details = item.result_details;
    const key = details?.result_type === "answer_key";
    const workflow = getWorkflowListingDate(item, language, now);
    const date = workflow?.date || "";
    const valid = (url?: string) => {
      try { return ["https:", "http:"].includes(new URL(url || "").protocol); } catch { return false; }
    };
    if (key) tags.add("answer_key");
    if (details?.result_type === "merit_list" || valid(details?.merit_list_url)) tags.add("merit_list");
    if (details?.result_type === "scorecard" || valid(details?.scorecard_url)) tags.add("scorecard");
    const released = [details?.result_url, details?.merit_list_url, details?.scorecard_url, details?.cut_off_url].some(valid);
    if (released) {
      tags.add("declared");
      // A live link can precede a scheduled release. Do not rank a future date as a declaration.
      const actual = date <= today ? date : "";
      const age = actual ? dayNumber(today) - dayNumber(actual) : Infinity;
      if (age === 0) tags.add("declared-today");
      if (age < 7) tags.add("recent");
      return row(age === 0 ? 0 : age < 7 ? 1 : 4, recent(actual),
        key ? text("Answer Key Released", "उत्तरतालिका प्रसिद्ध", "उत्तर कुंजी जारी")
          : text("Result Declared", "निकाल जाहीर", "रिजल्ट घोषित"), actual, "open", "success");
    }
    if (date > today && workflow) {
      tags.add("upcoming");
      return { item, rank: 2, order: byDay(date), tags, badge: workflow };
    }
    tags.add("awaited");
    return row(3, recent(date), key ? text("Answer Key Awaited", "उत्तरतालिका प्रतीक्षेत", "उत्तर कुंजी प्रतीक्षित")
      : text("Result Awaited", "निकाल प्रतीक्षेत", "रिजल्ट प्रतीक्षित"), date, "declared", "secondary");
  }

  const scheme = item.type === "scheme";
  const state = (scheme ? item.scheme_details?.scheme_status : item.examination_details?.exam_status) || "";
  const start = dateField(item, "application_start", item.start_date);
  const end = dateField(item, "application_end", item.end_date);
  const remaining = dayNumber(end.day) - dayNumber(today);
  const disabled = state === "cancelled" || state === "postponed" || state === "suspended";
  if (disabled) {
    tags.add(state);
    const label = state === "cancelled" ? text("Cancelled", "रद्द", "रद्द")
      : state === "postponed" ? text("Postponed", "पुढे ढकलले", "स्थगित") : text("Suspended", "स्थगित", "निलंबित");
    return row(5, 0, label, "", "declared", "secondary");
  }
  if (!scheme) {
    if (state === "admit_card_released" || state === "result_declared") tags.add(state);
    if (filter === state && (state === "admit_card_released" || state === "result_declared")) {
      const kind = state === "admit_card_released" ? "admit_card" : "result";
      const release = dateField(item, kind);
      phaseOrder = recent(release.day);
    }
    const { phase, order } = examPhase(item, today);
    if (phase) tags.add(phase);
    else if (state === "completed") tags.add("completed");
    if (phase && filter === phase) phaseOrder = order;
  }
  const closed = () => {
    tags.add("closed");
    return row(6, recent(end.day), scheme ? text("Closed", "बंद", "बंद") :
      text("Applications Closed", "अर्ज बंद", "आवेदन बंद"), end.day, "expired");
  };
  if (state === "closed" || remaining < 0 || now >= end.instant) return closed();
  const inconsistent = start.day && end.day && start.day > end.day;
  if (!inconsistent && (state === "upcoming" || start.day > today || now < start.instant)) {
    if (scheme) tags.add("upcoming");
    return row(3, byDay(start.day), text("Upcoming", "लवकरच", "जल्द शुरू"), start.day, "upcoming", "info");
  }
  if (scheme && !inconsistent && state === "ongoing") tags.add("ongoing");
  if (!inconsistent && !start.unknown && end.day) {
    tags.add("active");
    if (remaining <= 7) tags.add("closing");
    if (!remaining) tags.add("last-day");
    if (end.revised) tags.add("extended");
    const label = !remaining ? text("Last Day Today", "आज शेवटचा दिवस", "आज अंतिम दिन")
      : remaining === 1 ? text("Last Date Tomorrow", "उद्या अंतिम तारीख", "कल अंतिम तिथि")
      : remaining <= 7 ? text(remaining + " Days Left", remaining + " दिवस बाकी", remaining + " दिन शेष")
      : end.revised ? text("Extended Deadline", "मुदतवाढ", "तिथि बढ़ी")
      : text("Applications Open", "अर्ज सुरू", "आवेदन खुले हैं");
    return row(0, end.instant || (dayNumber(end.day) + 1) * dayMs - indiaOffset - 1,
      label, end.day, !remaining ? "urgent" : remaining <= 7 ? "soon" : "open", undefined, end.revised && remaining > 7);
  }
  if (scheme && !inconsistent && (state === "ongoing" || state === "open")) {
    tags.add("active");
    return row(1, 0, state === "ongoing" ? text("Ongoing", "सुरू आहे", "जारी") :
      text("Applications Open", "अर्ज सुरू", "आवेदन खुले हैं"), "", "open", "success");
  }
  // An unconfirmed scheme keeps its sorting rank but has no public date/status badge.
  if (scheme) return { ...row(4, 0, ""), badge: null };
  return row(4, 0, text("Dates Awaited", "तारखा प्रतीक्षेत", "तिथियां प्रतीक्षित"), "", "declared", "secondary");
}

export function priorityBadge(item: Item, language: string, now: number) {
  return listing(item, now, language, "").badge;
}

export function priorityPosts(items: Item[], filter: string, now: number) {
  const all = filter.endsWith("-priority") || ["latest", "oldest", "popular"].includes(filter);
  return items.map(item => listing(item, now, "en", filter))
    .filter(row => all || row.tags.has(filter))
    .sort((a, b) => {
      const latest = published(b.item) - published(a.item);
      if (filter === "latest") return latest;
      if (filter === "oldest") return -latest;
      if (filter === "popular") return (b.item.views_count || 0) - (a.item.views_count || 0) || latest;
      if (["postponed", "cancelled"].includes(filter)) {
        return (Date.parse(b.item.updated_at || "") || 0) - (Date.parse(a.item.updated_at || "") || 0) || latest;
      }
      return a.rank - b.rank || a.order - b.order || latest;
    }).map(row => row.item);
}
