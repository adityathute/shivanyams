"use client";

import { usePathname } from "next/navigation";
import { PostEditorSkeleton } from "@/components/admin/PostEditorSkeleton";

/** Lightweight server-renderable fallback. Contains no account data or actions. */
export default function AdminRouteLoading() {
  const pathname = usePathname();
  // The parent segment may render before the child route's loading boundary.
  // Use the identical editor skeleton for every Add New Post loading phase.
  if (pathname?.replace(/\/+$/, "") === "/admin/add-post") return <PostEditorSkeleton creating />;
  return <main className="admin-page" aria-busy="true" aria-label="Loading administration">
    <div className="admin-shell">
      <header className="admin-topbar"><div><span className="admin-eyebrow">SHIVANYAMS ADMINISTRATION</span><h1>Administration</h1><p role="status">Loading workspace…</p></div></header>
      <section className="admin-post-panel admin-post-skeleton" aria-hidden="true">
        <div className="admin-panel-heading"><div><span className="admin-post-placeholder" style={{display:"block",width:"120px",height:"16px"}}/></div></div>
        <div className="admin-generic-loading">{Array.from({length:5},(_,i)=><div className="admin-generic-loading-row" key={i}><span className="admin-post-placeholder"/><span className="admin-post-placeholder"/><span className="admin-post-placeholder"/></div>)}</div>
      </section>
    </div>
  </main>;
}
