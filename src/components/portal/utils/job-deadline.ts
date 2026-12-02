/*
 * File Location: shivanyams/src/components/portal/utils/job-deadline.ts
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 2b01d36fe9054fdbcde1b20a36da6bfe4d36a21a
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared job deadline helpers; India calendar comparison, unknown month-only and incomplete revised/range deadlines remain unclassified. UI/CSS: 0; browser integration pending.
 */
import type { Item } from "../data/portal-data";

export type JobDeadlineStatus = "urgent" | "soon" | "open" | "expired";

export function isJobDeadlineRevised(item: Item): boolean {
  const applicationEnd = item.important_dates?.find(
    (entry) => entry.date_type === "application_end",
  );
  return applicationEnd?.date_format === "revised" ||
    applicationEnd?.date_format === "revised_with_time";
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

export function formatJobApplicationDeadline(dateValue: string): string {
  const [year, month, day] = dateValue.slice(0, 10).split("-");
  return year && month && day ? [day, month, year].join("/") : "";
}
