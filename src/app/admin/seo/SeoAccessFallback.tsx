"use client";
import { useSyncExternalStore } from "react";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
import { WebsiteSeoSkeleton } from "./WebsiteSeoSkeleton";
import { hasVisitedSeo } from "./seo-session-cache";

const subscribeVisit=()=>()=>{};
export function SeoAccessFallback() {
  // Never show private cached data before the existing admin authorization gate.
  const visited=useSyncExternalStore(subscribeVisit,hasVisitedSeo,()=>true);
  return visited?<main className="admin-page statistics-workspace" aria-busy="true"><div className="admin-shell"><header className="admin-topbar"><div><span className="admin-eyebrow">SHIVANYAMS SEO MANAGEMENT</span><h1>Website SEO</h1><p>Read-only evidence-based website audit. Scores are advisory, not Google ranking scores.</p></div></header><section className="admin-post-panel seo-warm-loading" role="status"><div className="admin-panel-heading"><div><h2>Website audit overview</h2><p>Restoring saved reports…</p></div><RefreshGlyph size={18} spinning/></div></section></div></main>:<WebsiteSeoSkeleton/>;
}

