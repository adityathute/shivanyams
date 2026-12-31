"use client";

import { Skeleton } from "shivanya-ui";
import "../../styles/legacy/components/admin/PostEditor.css";

export function PostEditorSkeleton({ isTools = false, creating = false }: { isTools?: boolean; creating?: boolean } = {}) {
  const field = (height = 32) => (
    <div style={{ display: "grid", gap: 5, minWidth: 0 }}>
      <Skeleton width="42%" height={11} />
      <Skeleton variant="rounded" width="100%" height={height} borderRadius={6} />
    </div>
  );
  return (
    <main className="post-editor-page" role="status" aria-label="Loading post editor" aria-busy="true">
      <div className="post-editor-shell" aria-hidden="true">
        <header className="post-editor-header">
          <div style={{ display: "grid", gap: 8, minWidth: 0, width: "min(100%, 420px)" }}>
            {creating ? <span className="post-editor-eyebrow">CONTENT MANAGEMENT</span> : <Skeleton width={140} height={10} />}
            {creating ? <h1>Add New Post</h1> : <Skeleton width={140} height={30} />}
            <Skeleton width="90%" height={13} />
          </div>
          <div className="post-editor-header-actions">
            <div className="post-editor-status-row"><Skeleton width={110} height={12}/><Skeleton width={96} height={24} borderRadius={6}/></div>
            <div className="post-editor-history-controls"><Skeleton width={142} height={34} borderRadius={7}/><Skeleton width={90} height={34} borderRadius={7}/></div>
          </div>
        </header>
        <div className="post-editor-form">
          <section>
            {creating ? <h2>Post Information</h2> : <Skeleton width={132} height={16} />}
            <div className="post-editor-grid post-editor-meta-row">
              {Array.from({ length: isTools ? 2 : 4 }, (_, index) => <div key={index}>{field()}</div>)}
            </div>
            {(isTools ? [0, 1] : [0, 1, 2]).map((index) => (
              <div className="post-editor-translation-group" key={index}>
                <div className="post-editor-translation-heading">
                  <Skeleton width={index === 1 ? 115 : 80} height={12} />
                  <Skeleton width={130} height={29} borderRadius={6} />
                </div>
                <div className={`post-editor-grid ${index === 0 ? "post-editor-title-grid" : "post-editor-single-column"}`}>
                  {field(index === 0 ? 32 : index === 1 ? 98 : 188)}
                  {index === 0 && field()}
                </div>
              </div>
            ))}
            <div className="post-editor-grid post-editor-single-column">{field()}</div>
          </section>
        </div>
      </div>
    </main>
  );
}
