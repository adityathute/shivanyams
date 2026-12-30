/*
 * File Location: shivanyams/src/components/portal/utils/sidebar-smart-sort.ts
 * Smart Sidebar V4: deadline urgency, bounded today expansion and measured popularity.
 */
import type { Item } from "../data/portal-data";
import { sortLatestUpdates } from "./latest-updates-sort";
import { getJobApplicationDeadline, isHomepagePostVisible } from "./job-deadline";

const IST = 19_800_000;
const DAY = 86_400_000;
const WORKFLOW = new Set(["jobs", "schemes", "exams", "admit-cards", "results"]);

function dateDay(value?: string | null): number | null {
  const date = (value || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const time = Date.parse(date + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date ? time / DAY : null;
}
function effectiveDate(row: NonNullable<Item["important_dates"]>[number]): number | null {
  if (row.date_format === "revised" || row.date_format === "revised_with_time") return dateDay(row.new_date);
  if (row.date_format === "range") return dateDay(row.end_date);
  return row.date_format === "single" ? dateDay(row.date) : null;
}
function isToday(item: Item, slug: string, today: number): boolean {
  if (slug === "jobs" || slug === "schemes" || slug === "exams") return dateDay(getJobApplicationDeadline(item)) === today;
  if (slug === "admit-cards") {
    const dates = (item.important_dates || []).filter(row =>
      ["exam_date", "preliminary_exam", "main_exam", "other_exam"].includes(row.date_type));
    return dates.length ? dates.some(row => {
      const end = effectiveDate(row);
      const start = row.date_format === "range" ? dateDay(row.start_date) : end;
      return start !== null && end !== null && start <= today && today <= end;
    }) : dateDay(item.admit_card_details?.examination_date || item.event_date) === today;
  }
  if (slug === "results") {
    const declared = Boolean(item.result_details?.result_url || item.result_details?.merit_list_url ||
      item.result_details?.scorecard_url || item.result_details?.cut_off_url);
    const dates = (item.important_dates || []).filter(row => row.date_type === "result");
    return declared && (dates.some(row => effectiveDate(row) === today) ||
      (!dates.length && dateDay(item.result_details?.result_date) === today));
  }
  return false;
}
function popularity(item: Item, now: number): number {
  const views = Math.max(0, Number(item.views_count) || 0);
  const published = Date.parse(item.published_at || item.date || "");
  const age = Number.isFinite(published) ? Math.max(0, (now - published) / DAY) : Infinity;
  // Logarithmic views avoid permanently locking out new content. No fabricated recent-view metrics.
  return Math.log1p(views) * 10 + (age <= 7 ? 25 : age <= 30 ? 12 : age <= 90 ? 4 : 0);
}
export function selectSmartSidebarPosts(items: readonly Item[], slug: string, now = Date.now()): Item[] {
  const eligible = items.filter(item => isHomepagePostVisible(item, now));
  if (WORKFLOW.has(slug)) {
    const today = Math.floor((now + IST) / DAY);
    const sorted = sortLatestUpdates(eligible, false, now);
    const urgent = sorted.filter(item => isToday(item, slug, today));
    const urgentIds = new Set(urgent.map(item => item.id));
    const ordered = [...urgent, ...sorted.filter(item => !urgentIds.has(item.id))];
    return ordered.slice(0, Math.min(10, Math.max(5, urgent.length)));
  }
  const limit = slug === "tools" ? 7 : 5;
  return [...eligible].sort((a, b) => popularity(b, now) - popularity(a, now) ||
    (b.published_at || b.date || "").localeCompare(a.published_at || a.date || "") ||
    String(a.id).localeCompare(String(b.id))).slice(0, limit);
}
