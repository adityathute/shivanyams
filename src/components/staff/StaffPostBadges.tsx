const types: Record<string, string> = { jobs: "job", schemes: "scheme", exams: "exam", "admit-cards": "admit", results: "result", guides: "guide", videos: "video", tools: "tool" };

export function staffLabel(value: string) {
  if (value === "pending_review") return "Under Review";
  return value.replaceAll("_", " ").replaceAll("-", " ").replace(/\b\w/g, letter => letter.toUpperCase());
}
export function StaffCategoryBadge({ category }: { category: string }) {
  return <span className={"admin-category-badge " + (types[category] ?? "tool")}>{staffLabel(category)}</span>;
}
export function StaffStatusBadge({ status, version, liveVersion, outdated = false }: { status: string; version?: string; liveVersion?: string | null; outdated?: boolean }) {
  const showLive = liveVersion && (status !== "published" || liveVersion !== version);
  return <span className="staff-version-status-stack">
    <span className={"admin-status status-" + status} title={status === "approved" ? "Approved by administrator. Awaiting publication." : undefined}>{staffLabel(status)}{version ? <span className="admin-status-version"><span className="admin-status-version-dot"/>v{version}</span> : null}</span>
    {showLive && <span className="admin-status status-published">Live<span className="admin-status-version"><span className="admin-status-version-dot"/>v{liveVersion}</span></span>}
    {outdated && <span className="admin-status status-changes_requested">{status==="approved"||status==="pending_review"?"Review Required":"Outdated Draft"}</span>}
    {status === "approved" && !outdated && <span className="staff-version-status-note">Awaiting publication</span>}
  </span>;
}
export function staffDate(value: string | null | undefined) {
  return value ? new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : "—";
}
