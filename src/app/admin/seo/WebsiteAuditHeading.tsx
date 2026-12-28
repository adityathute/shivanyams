"use client";

import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
import type { AuditMode } from "./website-audit";

export function WebsiteAuditHeading({mode="quick",busy=false,disabled=false,onMode,onRefresh}:{mode?:AuditMode;busy?:boolean;disabled?:boolean;onMode?:(mode:AuditMode)=>void;onRefresh?:()=>void}={}){
  return <div className="seo-audit-overview-heading">
    <div className="admin-panel-heading seo-flow-heading seo-audit-heading-copy"><h2>Website audit overview</h2><p>Technical, content and indexing evidence from public pages.</p></div>
    <div className="seo-audit-mode" role="group" aria-label="Audit mode">{(["quick","full"] as const).map(item=><button key={item} type="button" className="admin-secondary-button" aria-pressed={mode===item} disabled={busy||disabled} onClick={()=>onMode?.(item)}>{item==="quick"?"Quick audit":"Full website audit"}</button>)}</div>
    <button type="button" className="admin-secondary-button seo-metric-load seo-audit-overview-refresh" aria-label="Refresh website audit" title="Refresh website audit" aria-busy={busy} disabled={busy||disabled} onClick={onRefresh}><RefreshGlyph size={15} spinning={busy}/><span>Refresh</span></button>
  </div>;
}
