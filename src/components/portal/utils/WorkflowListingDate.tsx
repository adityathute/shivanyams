/* File Location: shivanyams/src/components/portal/utils/WorkflowListingDate.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2), read-only.
 * Repository Commit: 8f28e806f2f29be88db93a681427ef8cb1d10bbb
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Native span/time date display reuses Jobs deadline styles; SDK UI: 0. Browser/build pending.
 */
import { formatJobApplicationDeadline, type WorkflowListingDate } from "./job-deadline";

export function WorkflowListingDateBadge({ value }: { value: WorkflowListingDate }) {
  return (
    <span className={`update-deadline-group update-workflow-date${value.badgeTone ? ` update-workflow-tone-${value.badgeTone}` : ""}`}>
      <span className={`update-deadline-extended${value.badgeTone
        ? ` update-workflow-badge-${value.badgeTone}`
        : value.status === "expired" ? " update-job-badge-closed"
        : value.status === "urgent" ? " update-job-badge-today"
        : value.extended ? " update-job-badge-extended"
        : value.status === "soon" ? " update-job-badge-soon"
        : value.status === "open" ? " update-job-badge-last-date"
        : value.status === "upcoming" ? " update-job-badge-upcoming" : ""}`}>{value.label}</span>
      {(value.date || value.displayDate) && <span className={`update-application-deadline deadline-${value.status}`}>
        {value.displayDate ? <span className="update-workflow-schedule">{value.displayDate}</span> : <>{value.start && <><time dateTime={value.start}>{formatJobApplicationDeadline(value.start)}</time><span className="update-workflow-date-separator"> – </span></>}
        <time dateTime={value.date}>{formatJobApplicationDeadline(value.date)}</time></>}
      </span>}
    </span>
  );
}
