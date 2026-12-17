export function PreviewOwnRowsSkeleton() {
  return <div role="status" aria-label="Loading your posts" aria-busy="true">
    {Array.from({length:3},(_,index)=><div className="preview-own-row" key={index} aria-hidden="true">
      <div className="preview-own-row-content">
        <span className="portal-post-skeleton-line preview-own-skeleton-title"/>
        <span className="portal-post-skeleton-line preview-own-skeleton-badge"/>
        <span className="portal-post-skeleton-line preview-own-skeleton-date"/>
      </div>
      <div className="preview-own-row-actions">
        <span className="portal-post-skeleton-line preview-own-skeleton-button"/>
        <span className="portal-post-skeleton-line preview-own-skeleton-button"/>
      </div>
    </div>)}
  </div>;
}

export function PreviewLoadingSkeleton() {
  return <main className="portal-post-detail" aria-busy="true" aria-label="Loading preview">
    <div className="portal-preview-banner" aria-hidden="true">
      <span className="portal-post-skeleton-line preview-loading-heading"/>
      <div className="preview-loading-toolbar">
        {Array.from({length:3},(_,index)=><span key={index} className="portal-post-skeleton-line"/>)}
      </div>
    </div>
    <div className="portal-post-detail-inner">
      <div className="content-layout has-sidebar post-sidebar-pending">
        <div className="post-detail-main">
          <div className="portal-post-skeleton" role="status" aria-label="Loading post content">
            {["meta","title","title-short","summary","summary-short"].map(name=><span key={name} className={"portal-post-skeleton-line portal-post-skeleton-"+name}/>)}
            {Array.from({length:2},(_,index)=><div className="portal-post-skeleton-block" key={index}>
              <span className="portal-post-skeleton-line"/>
              <span className="portal-post-skeleton-line"/>
              <span className="portal-post-skeleton-line portal-post-skeleton-line-short"/>
            </div>)}
          </div>
        </div>
        <aside className="right-column">
          <section className="panelin post-sidebar-category preview-own-posts">
            <div className="post-sidebar-category-heading preview-own-heading"><strong>My Posts</strong><span className="portal-post-skeleton-line preview-loading-heading"/></div>
            <PreviewOwnRowsSkeleton/>
          </section>
        </aside>
      </div>
    </div>
  </main>;
}
