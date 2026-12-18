"use client";

import "../../styles/legacy/app/admin/admin.css";

export function AdminLoadingSkeleton({ fullPage = false }: { fullPage?: boolean }) {
  const rows = <div className="admin-post-skeleton admin-generic-loading" role="status" aria-label="Loading management content" aria-busy="true">
    {Array.from({ length: 6 }, (_, index) => <div key={index} className="admin-generic-loading-row" aria-hidden="true">
      <span className="admin-post-placeholder" />
      <span className="admin-post-placeholder" />
      <span className="admin-post-placeholder" />
    </div>)}
  </div>;
  return fullPage ? <main className="admin-page"><div className="admin-shell"><div className="admin-post-skeleton admin-generic-loading-heading" aria-hidden="true"><span className="admin-post-placeholder" /></div><section className="admin-post-panel">{rows}</section></div></main> : rows;
}
