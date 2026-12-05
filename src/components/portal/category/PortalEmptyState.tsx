/* File Location: shivanyams/src/components/portal/category/PortalEmptyState.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: c87bbeb129090e52aa887ecf5ad735b7fb8816c9
 * Both repositories are read-only references.
 * Cleanup Status: Clean
 * Cleanup Info: Batch 13 audit. UI Audit: 0 SDK components; 1 app-local presentational PortalEmptyState component. 0 CSS imports; selector styles are provided by caller. Props and status semantics reviewed. Backward-compatible ReactNode icon and optional action slot support existing SDK sidebar icons and guest login action. Default icon and existing markup preserved. Browser/build pending.
 */
"use client";

import type { ReactNode } from "react";

export function PortalEmptyState({
  title,
  description,
  icon = "✦",
  children,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="portal-empty-state" role="status">
      <span className="portal-empty-state-icon" aria-hidden="true">{icon}</span>
      <h3>{title}</h3>
      {description ? <p>{description}</p> : null}
      {children}
    </div>
  );
}
