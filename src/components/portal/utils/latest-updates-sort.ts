/*
 * File Location: shivanyams/src/components/portal/utils/latest-updates-sort.ts
 * Homepage Latest Updates: category-specific dates with balanced All-tab priority.
 * No changes to badge logic or display formatting.
 */
import type { Item, ImportantDate } from "../data/portal-data";
import { getJobApplicationDeadline } from "./job-deadline";

const DAY = 86_400_000;
function day(value?: string | null): number | null {
  const raw = (value || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const ms = Date.parse(raw + "T00:00:00Z");
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === raw ? ms / DAY : null;
}
function entryEnd(row: ImportantDate): number | null {
  if (row.date_format === "revised" || row.date_format === "revised_with_time") return day(row.new_date);
  if (row.date_format === "range") return day(row.end_date);
  if (row.date_format === "single") return day(row.date);
  return null; // tentative, month/year and unknown must not become exact deadlines
}
function examSchedule(item: Item): { start: number; end: number }[] {
  const kinds = new Set(["exam_date", "preliminary_exam", "main_exam", "other_exam"]);
  const own = (item.important_dates || []).filter(row => kinds.has(row.date_type));
  const parent = item.related_posts?.find(row =>
    row.post.category?.slug === "exams" && row.post.examination_summary
  )?.post.examination_summary;
  const dates = own.length ? own : (parent?.important_dates || []).filter(row => kinds.has(row.date_type));
  const schedule = dates.flatMap(row => {
    const end = entryEnd(row);
    const start = row.date_format === "range" ? day(row.start_date) : end;
    return start !== null && end !== null && start <= end ? [{ start, end }] : [];
  });
  if (!dates.length) {
    const fallback = day(item.admit_card_details?.examination_date || item.event_date || parent?.event_date);
    if (fallback !== null) schedule.push({ start: fallback, end: fallback });
  }
  return schedule.sort((a, b) => a.start - b.start);
}
function published(item: Item): number {
  const stamp = Date.parse(item.published_at || item.date || "");
  return Number.isFinite(stamp) ? stamp : 0;
}
type Rank = { group: number; distance: number; published: number };
function rank(item: Item, today: number, all: boolean): Rank {
  const pub = published(item);
  const pubDay = Math.floor((pub + 19_800_000) / DAY);
  const age = today - pubDay;
  const recent = pub > 0 && age >= 0 && age <= 7;
  const isJob = item.type === "job" || item.type === "exam" || item.type === "examination";
  const isAdmit = item.type === "admit";
  const isResult = item.type === "result";
  const target = isJob ? day(getJobApplicationDeadline(item)) : isResult
    ? (item.important_dates || []).filter(row => row.date_type === "result").map(entryEnd).find(value => value !== null) ?? day(item.result_details?.result_date)
    : null;
  const schedule = isAdmit ? examSchedule(item) : [];
  const next = schedule.find(row => row.end >= today);
  const relevant = isAdmit ? (next ? Math.max(today, next.start) : null) : target;
  const delta = relevant === null ? null : relevant - today;
  const hasImportantDate = isJob || isAdmit || isResult;
  if (!all) {
    if (!hasImportantDate) return { group: 0, distance: 0, published: pub };
    if (isResult) {
      const declared = Boolean(item.result_details?.result_url || item.result_details?.merit_list_url || item.result_details?.scorecard_url || item.result_details?.cut_off_url);
      if (declared && target !== null && target <= today) return { group: 0, distance: -target, published: pub };
      if (delta !== null && delta >= 0) return { group: 1, distance: delta, published: pub };
      return { group: 2, distance: target === null ? Infinity : today - target, published: pub };
    }
    if (delta !== null && delta >= 0) return { group: 0, distance: delta, published: pub };
    return { group: 1, distance: relevant === null ? Infinity : today - relevant, published: pub };
  }
  // All: actionable dates within 7 days first; fresh publications next;
  // later confirmed dates next; expired/undated older posts last.
  if (delta !== null && delta >= 0 && delta <= 7) return { group: 0, distance: delta, published: pub };
  if (recent) return { group: 1, distance: 0, published: pub };
  if (delta !== null && delta > 7) return { group: 2, distance: delta, published: pub };
  if (isResult && target !== null && target <= today) return { group: 3, distance: today - target, published: pub };
  return { group: 4, distance: 0, published: pub };
}
export function sortLatestUpdates(items: readonly Item[], all: boolean, now = Date.now()): Item[] {
  const today = Math.floor((now + 19_800_000) / DAY);
  return items.map((item, index) => ({ item, index, rank: rank(item, today, all) }))
    .sort((a, b) => a.rank.group - b.rank.group ||
      a.rank.distance - b.rank.distance ||
      b.rank.published - a.rank.published ||
      a.index - b.index)
    .map(row => row.item);
}
