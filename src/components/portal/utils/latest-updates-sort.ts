/*
 * File Location: shivanyams/src/components/portal/utils/latest-updates-sort.ts
 * Smart Sorting V3: confirmed India-calendar dates, balanced categories, closed last.
 * Existing listing badges and presentation are unchanged.
 */
import type { Item, ImportantDate } from "../data/portal-data";
import { getJobApplicationDeadline } from "./job-deadline";

const DAY = 86_400_000;
const IST = 19_800_000;
const FRESH_DAYS = 7;

function day(value?: string | null): number | null {
  const raw = (value || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const ms = Date.parse(raw + "T00:00:00Z");
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === raw ? ms / DAY : null;
}
function entryEnd(row: ImportantDate): number | null {
  if (row.date_format === "revised" || row.date_format === "revised_with_time") return day(row.new_date);
  if (row.date_format === "range") return day(row.end_date);
  return row.date_format === "single" ? day(row.date) : null;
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
type Ranked = { item: Item; index: number; category: string; group: number; distance: number; published: number };
function rank(item: Item, index: number, today: number, all: boolean): Ranked {
  const pub = published(item);
  const pubDay = Math.floor((pub + IST) / DAY);
  const recent = pub > 0 && today - pubDay >= 0 && today - pubDay <= FRESH_DAYS;
  const application = item.type === "job" || item.type === "exam" || item.type === "examination" || item.type === "scheme";
  const admit = item.type === "admit";
  const result = item.type === "result";
  const target = application ? day(getJobApplicationDeadline(item)) : result
    ? (item.important_dates || []).filter(row => row.date_type === "result").map(entryEnd).find(value => value !== null) ?? day(item.result_details?.result_date)
    : null;
  const schedule = admit ? examSchedule(item) : [];
  const next = schedule.find(row => row.end >= today);
  const relevant = admit ? (next ? Math.max(today, next.start) : null) : target;
  const delta = relevant === null ? null : relevant - today;
  const completed = admit && schedule.length > 0 && !next;
  const closed = (application && target !== null && target < today) || completed;
  const declared = result && Boolean(
    item.result_details?.result_url || item.result_details?.merit_list_url ||
    item.result_details?.scorecard_url || item.result_details?.cut_off_url
  ) && target !== null && target <= today;
  let group: number;
  let distance = 0;
  if (closed) {
    group = all ? 8 : 3;
    distance = target !== null ? today - target : today - (schedule[schedule.length - 1]?.end ?? today);
  } else if (result && declared) {
    group = all ? (today - target! <= FRESH_DAYS ? 3 : 6) : (today - target! <= FRESH_DAYS ? 0 : 2);
    distance = -target!;
  } else if (delta !== null && delta >= 0) {
    if (!all) { group = result ? 1 : 0; distance = delta; }
    else if (delta === 0) group = 0;
    else if (delta <= 3) group = 1;
    else if (delta <= 7) group = 2;
    else { group = 5; distance = delta; }
  } else if (result && target !== null && target < today) {
    group = all ? 7 : 2;
    distance = today - target;
  } else if (recent) {
    group = all ? 4 : (result ? 2 : 1);
  } else {
    group = all ? 7 : (result ? 2 : 1);
  }
  // Missing/uncertain dates never claim urgency or closed status.
  return { item, index, category: item.type === "examination" ? "exam" : item.type,
    group, distance, published: pub };
}
function compare(a: Ranked, b: Ranked): number {
  return a.group - b.group || a.distance - b.distance ||
    b.published - a.published || a.item.id.localeCompare(b.item.id) || a.index - b.index;
}

/** Stable category sorting; All interleaves categories within the same priority band.
 * Priority bands are never crossed, so closed posts remain below all active content.
 */
export function sortLatestUpdates(items: readonly Item[], all: boolean, now = Date.now()): Item[] {
  const today = Math.floor((now + IST) / DAY);
  const ranked = items.map((item, index) => rank(item, index, today, all)).sort(compare);
  if (!all) return ranked.map(row => row.item);
  const result: Item[] = [];
  const bands = new Map<number, Ranked[]>();
  for (const row of ranked) {
    const band = bands.get(row.group) || [];
    band.push(row);
    bands.set(row.group, band);
  }
  for (const band of bands.values()) {
    const queues = new Map<string, Ranked[]>();
    for (const row of band) {
      const queue = queues.get(row.category) || [];
      queue.push(row);
      queues.set(row.category, queue);
    }
    // Begin with the strongest candidate; then alternate categories where possible.
    while (queues.size) {
      for (const [category, queue] of [...queues]) {
        result.push(queue.shift()!.item);
        if (!queue.length) queues.delete(category);
      }
    }
  }
  return result;
}

/** Pure pagination after global sorting; prevents repeated rows across pages. */
export function paginateLatestUpdates<T>(items: readonly T[], page: number, pageSize = 50): T[] {
  const size = Math.max(1, Math.floor(pageSize));
  const start = (Math.max(1, Math.floor(page)) - 1) * size;
  return items.slice(start, start + size);
}

export type UpdateSortMode = "published" | "updated" | "dates" | "popular";
export const UPDATE_SORT_STORAGE_KEY = "shivanyams-updates-sort";
export function isUpdateSortMode(value: unknown): value is UpdateSortMode {
  return value === "published" || value === "updated" || value === "dates" || value === "popular";
}
function timestamp(value?: string | null): number {
  const parsed = Date.parse(value || "");
  return Number.isFinite(parsed) ? parsed : 0;
}
export function isNewlyPublished(item: Item, now = Date.now()): boolean {
  // Some older/public API records have created_at but no published_at.
  // Use creation time only as a fallback; never let edits refresh the NEW badge.
  const stamp = timestamp(item.published_at) || timestamp(item.created_at);
  return stamp > 0 && now >= stamp && now - stamp < DAY;
}
export function sortUpdatesByMode(items: readonly Item[], mode: UpdateSortMode, all: boolean, now = Date.now()): Item[] {
  if (mode === "dates") return sortLatestUpdates(items, all, now);
  return [...items].sort((a, b) => {
    const publication = timestamp(b.published_at) - timestamp(a.published_at);
    const primary = mode === "updated"
      ? (timestamp(b.updated_at) || timestamp(b.published_at)) - (timestamp(a.updated_at) || timestamp(a.published_at))
      : mode === "popular" ? (Number(b.views_count) || 0) - (Number(a.views_count) || 0) : publication;
    return primary || publication || a.id.localeCompare(b.id);
  });
}
