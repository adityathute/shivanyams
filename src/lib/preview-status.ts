/** Preview status is independent of the live publication state of another revision. */
const labels: Record<string, string> = {
  draft: "Draft",
  edited: "Edited",
  pending_review: "Under Review",
  changes_requested: "Changes Requested",
  approved: "Approved",
  published: "Published",
  rejected: "Rejected",
  archived: "Archived",
  unpublished: "Unpublished Changes",
  historical: "Saved Version",
  unknown: "Unknown Status",
};

export function previewStatusBadges(status?: string, unpublished = false, historical = false) {
  const key = status && Object.hasOwn(labels, status) ? status : "unknown";
  const keys = historical ? ["historical", key] : [key];
  if (unpublished && !keys.includes("unpublished")) keys.push("unpublished");
  return keys.map(value => ({value, label: labels[value]}));
}

export type PreviewVersion = {
  id: number;
  version_number: number;
  is_published: boolean;
  published_at?: string | null;
  content_version?: string;
};

export function latestPendingPreviewVersion<T extends PreviewVersion>(versions: T[]): T | undefined {
  const published = Math.max(0, ...versions.filter(version => version.is_published).map(version => version.version_number));
  return versions.filter(version => !version.is_published && !version.published_at && version.version_number > published)
    .sort((a,b) => b.version_number - a.version_number)[0];
}
