import { previewStatusBadges } from "../../lib/preview-status";

export function PreviewStatusBadges({status, unpublished = false, historical = false}: {status?: string; unpublished?: boolean; historical?: boolean}) {
  return <span className="portal-preview-statuses">{previewStatusBadges(status, unpublished, historical).map(badge =>
    <span className={"portal-preview-status status-" + badge.value} key={badge.value}>{badge.label}</span>
  )}</span>;
}
