import { previewStatusBadges } from "../../lib/preview-status";

export function PreviewStatusBadges({status, unpublished = false, historical = false, version, workingVersion}: {status?: string; unpublished?: boolean; historical?: boolean; version?: string; workingVersion?: string}) {
  return <span className="portal-preview-statuses">{previewStatusBadges(status, unpublished, historical).map(badge => {
    const value = badge.value === "unpublished" ? workingVersion : badge.value === "historical" ? undefined : version;
    return <span className={"portal-preview-status status-" + badge.value} key={badge.value}>{badge.label}{value ? " · v"+value : ""}</span>;
  })}</span>;
}
