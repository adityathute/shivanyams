import type { ReactNode } from "react";

export function PostVersionBadge({ status, label, version, title }: { status: string; label: ReactNode; version?: string | null; title?: string }) {
  return <span className={"admin-status status-" + status} title={title}>{label}{version && <span className="admin-status-version"><span className="admin-status-version-dot" aria-hidden="true"/>v{version}</span>}</span>;
}
