export function PortalSidebarSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? "portal-sidebar-skeleton compact" : "portal-sidebar-skeleton"} role="status" aria-label="Loading sidebar" aria-busy="true">
      {Array.from({ length: compact ? 1 : 3 }, (_, index) => (
        <section className="portal-sidebar-skeleton-panel" key={index} aria-hidden="true">
          <span className="portal-post-skeleton-line portal-sidebar-skeleton-heading" />
          {Array.from({ length: compact ? 2 : 4 }, (_, row) => (
            <span className="portal-post-skeleton-line" key={row} style={{ width: row % 2 ? "72%" : "100%" }} />
          ))}
        </section>
      ))}
    </div>
  );
}
