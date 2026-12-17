const types: Record<string, string> = { jobs: "job", schemes: "scheme", exams: "exam", "admit-cards": "admit", results: "result", guides: "guide", videos: "video", tools: "tool" };

export function staffLabel(value: string) {
  if (value === "pending_review") return "Under review";
  return value.replaceAll("_", " ").replaceAll("-", " ").replace(/\b\w/g, letter => letter.toUpperCase());
}
export function StaffCategoryBadge({ category }: { category: string }) {
  return <span className={"admin-category-badge " + (types[category] ?? "tool")}>{staffLabel(category)}</span>;
}
export function StaffStatusBadge({ status, version }: { status: string; version?: string }) {
  return <span className={"admin-status status-" + status}>{staffLabel(status)}{version ? <span className="admin-status-version"><span className="admin-status-version-dot"/>v{version}</span> : null}</span>;
}
export function staffDate(value: string | null | undefined) {
  return value ? new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : "—";
}
