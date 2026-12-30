/* File Location: shivanyams/src/components/portal/utils/SidebarListingBadge.tsx
 * Shared homepage and post-detail sidebar date/status display.
 */
import type { Item } from "../data/portal-data";
import { formatJobApplicationDeadline, getJobApplicationDeadline, getJobListingBadge, getWorkflowListingDate } from "./job-deadline";
import { FreshPostBadge } from "./FreshPostBadge";

export function SidebarListingBadge({ item, language }: { item: Item; language: string }) {
  const fresh = <FreshPostBadge item={item} language={language} />;
  if (item.type === "job") {
    const date = getJobApplicationDeadline(item);
    const badge = getJobListingBadge(item, language);
    return (
      <>
        {fresh}
        {date && badge ? (
          <span className="post-sidebar-deadline-group post-sidebar-status post-sidebar-status-compact">
            <span className={`post-sidebar-status-badge post-sidebar-status-${badge.status}`}>{badge.label}</span>
            <time className={`post-sidebar-job-deadline post-sidebar-status-date post-sidebar-status-${badge.status}`} dateTime={date}>
              {formatJobApplicationDeadline(date)}
            </time>
          </span>
        ) : null}
      </>
    );
  }
  const value = getWorkflowListingDate(item, language);
  const tone = value?.badgeTone || (value?.status === "expired" ? "secondary" : value?.status === "urgent" ? "danger" : value?.status === "soon" ? "warning" : value?.status === "open" ? "success" : value?.status === "upcoming" ? "info" : "secondary");
  return (
    <>
      {fresh}
      {value ? (
        <span className={`post-sidebar-deadline-group post-sidebar-status${item.type === "admit" ? " post-sidebar-status-schedule" : " post-sidebar-status-compact"} post-sidebar-tone-${tone}`}>
          <span className={`post-sidebar-status-badge post-sidebar-tone-${tone}`}>{value.label}</span>
          <span className={`post-sidebar-status-date post-sidebar-tone-${tone}${value.status === "expired" ? " is-expired" : ""}`}>
            {value.displayDate || formatJobApplicationDeadline(value.date)}
          </span>
        </span>
      ) : null}
    </>
  );
}
