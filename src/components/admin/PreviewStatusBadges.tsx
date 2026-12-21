import { previewStatusBadges } from "../../lib/preview-status";

export function PreviewStatusBadges({status, unpublished = false, historical = false, version, workingVersion, liveVersion}: {status?: string; unpublished?: boolean; historical?: boolean; version?: string; workingVersion?: string; liveVersion?: string | null}) {
  return <span className="portal-preview-statuses">{previewStatusBadges(status, unpublished, historical).map(badge => {
    const value = badge.value === "unpublished" ? workingVersion : badge.value === "historical" ? undefined : version;
    return <span className={"portal-preview-status status-" + (badge.value === "edited" ? "draft" : badge.value)} key={badge.value}>{badge.label}{value ? " · v"+value : ""}</span>;
  })}{liveVersion && (status !== "published" || liveVersion !== version || historical) && <span className="portal-preview-status status-published">Live · v{liveVersion}</span>}</span>;
}
