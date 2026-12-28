import { PostTableSkeleton } from "@/components/admin/PostManagementTable";

export function AdminSelectionSkeleton() {
  return <div className="admin-toolbar-actions admin-bulk-activity admin-selection-toolbar admin-post-skeleton" data-has-selection="false" aria-hidden="true">
    <div className="admin-mobile-selection"><div className="admin-mobile-selection-control"><span className="admin-post-placeholder admin-post-placeholder-check"/><span className="admin-post-placeholder admin-selection-placeholder-count"/><span className="admin-post-placeholder admin-skeleton-selection-arrow"/></div></div>
    <div className="admin-selection-control admin-desktop-selection"><span className="admin-post-placeholder admin-post-placeholder-check"/><span className="admin-post-placeholder admin-skeleton-selection-arrow"/></div>
    <span className="admin-desktop-selection-count"><span className="admin-post-placeholder admin-selection-placeholder-count"/></span>
  </div>;
}

export function AdminInitialSkeleton() {
  return <main className="admin-page" aria-busy="true" aria-label="Checking access">
    <div className="admin-shell admin-post-skeleton">
      <header className="admin-topbar">
        <div><span className="admin-post-placeholder admin-auth-eyebrow" /><span className="admin-post-placeholder admin-auth-title" /><span className="admin-post-placeholder admin-auth-description" /></div>
        <div className="admin-top-actions admin-posts-header-actions">{Array.from({ length: 4 }, (_, index) => <span key={index} className="admin-post-placeholder admin-selection-placeholder-button" />)}</div>
      </header>
      <section className="admin-post-panel">
        <div className="admin-panel-heading"><span className="admin-post-placeholder admin-auth-title" /></div>
        <div className="admin-filters">{Array.from({ length: 6 }, (_, index) => <span key={index} className="admin-post-placeholder admin-selection-placeholder-filter" />)}</div>
        <AdminSelectionSkeleton />
        <PostTableSkeleton selectable pageSize={15} />
      </section>
    </div>
  </main>;
}

