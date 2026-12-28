"use client";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "shivanya-ui";
import { StatisticsAccess } from "../statistics/StatisticsAccess";
import { groups, runWebsiteAudit, applyExternalEvidence, type AuditReport, type AuditMode, type AuditProgress } from "./website-audit";
import { SeoAuditChecks, SeoAuditSummary } from "../../../components/admin/SeoAuditPanel";
import { ExternalSeoMetrics, type WebsiteExternalEvidence } from "./ExternalSeoMetrics";
import { AuditOverviewSkeleton, AuditChecksSkeleton, WebsiteSeoSkeleton } from "./WebsiteSeoSkeleton";
import { hasVisitedSeo, markSeoVisited } from "./seo-session-cache";

function readSavedAudit(storageKey:string):AuditReport|null {
  try {
    const raw=localStorage.getItem(storageKey);
    if(!raw)return null;
    const value=JSON.parse(raw) as AuditReport;
    if(value.origin===location.origin&&Array.isArray(value.rows)&&value.rows.length===groups.reduce((sum,group)=>sum+group.rules.length,0)&&Number.isFinite(Date.parse(value.checkedAt)))return value;
  }catch{/* Storage may be disabled; the audit remains usable. */}
  return null;
}

const subscribeVisit=()=>()=>{};
function SeoAccessFallback() {
  // Never show private cached data before the existing admin authorization gate.
  const visited=useSyncExternalStore(subscribeVisit,hasVisitedSeo,()=>true);
  return visited?<main className="admin-page statistics-workspace" aria-busy="true"><div className="admin-shell"><header className="admin-topbar"><div><span className="admin-eyebrow">SHIVANYAMS SEO MANAGEMENT</span><h1>Website SEO</h1><p>Read-only evidence-based website audit. Scores are advisory, not Google ranking scores.</p></div></header><section className="admin-post-panel seo-warm-loading" role="status"><div className="admin-panel-heading"><div><h2>Website audit overview</h2><p>Restoring saved reports…</p></div><RefreshGlyph size={18} spinning/></div></section></div></main>:<WebsiteSeoSkeleton/>;
}

function SeoDashboard({accountId}:{accountId:string}) {
  const storageKey="shivanyams:website-audit:v4:"+accountId;
  const [report, setReport] = useState<AuditReport | null>(()=>readSavedAudit(storageKey));
  const [mode,setMode]=useState<AuditMode>(()=>report?.mode??"quick");
  const [progress,setProgress]=useState<AuditProgress>({completed:0,total:0,phase:"Preparing audit"});
  const [saved,setSaved]=useState(()=>report!==null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(()=>{markSeoVisited();},[]);
  async function run() {
    if (controller.current) return;
    const current = new AbortController();
    controller.current = current;
    setBusy(true);
    setError("");
    try { const result = await runWebsiteAudit(current.signal,mode,setProgress); if (!current.signal.aborted) {setReport(result);try{localStorage.setItem(storageKey,JSON.stringify(result));setSaved(true);}catch{setSaved(false);}} }
    catch (err) { if (!current.signal.aborted) setError(err instanceof Error ? err.message : "Audit unavailable."); }
    finally { if (controller.current === current) { controller.current = null; setBusy(false); } }
  }
  const [external,setExternal]=useState<WebsiteExternalEvidence>({});
  const verifiedReport=report?applyExternalEvidence(report,external):null;
  const totalChecks=groups.reduce((sum,group)=>sum+group.rules.length,0);
  return <div className="seo-dashboard-layout website-seo-workspace">
    <header className="admin-topbar seo-flow-heading">
      <Link className="admin-secondary-button seo-heading-action seo-dashboard-back" href="/admin" aria-label="Back to Dashboard" title="Back to Dashboard"><ArrowLeftIcon size={16} decorative/><span>Back to Dashboard</span></Link>
      <span className="admin-eyebrow">SHIVANYAMS SEO MANAGEMENT</span><h1>Website SEO</h1><p>Read-only evidence-based website audit. Scores are advisory, not Google ranking scores.</p>
    </header>
    <section className="admin-post-panel seo-website-panel seo-compact-overview">
      <div className="admin-panel-heading seo-flow-heading"><button type="button" className="admin-secondary-button seo-heading-action seo-metric-load" aria-label="Refresh website audit" title="Refresh website audit" aria-busy={busy} disabled={busy} onClick={()=>void run()}><RefreshGlyph size={15} spinning={busy}/><span>Refresh</span></button><h2>Website audit overview</h2><p>Technical, content and indexing evidence from public pages.</p></div>
      <div className="seo-audit-mode" role="group" aria-label="Audit mode">{(["quick","full"] as const).map(item=><button key={item} type="button" className="admin-secondary-button" aria-pressed={mode===item} disabled={busy} onClick={()=>setMode(item)}>{item==="quick"?"Quick audit":"Full website audit"}</button>)}</div>
      {busy&&<div className="seo-audit-running" role="status"><div className="seo-audit-running-line"><RefreshGlyph size={20} spinning/><div><strong>Collecting website evidence…</strong><small>{progress.phase}</small></div><span>{progress.total?progress.completed+" / "+progress.total:"Preparing"}</span><button type="button" className="admin-secondary-button" onClick={()=>controller.current?.abort()}>Stop</button></div>{progress.total?<progress max={progress.total} value={progress.completed} aria-label="Pages attempted"/>:<progress aria-label="Preparing audit"/>}{report&&<small>Previous report remains visible until the new audit completes.</small>}</div>}
      {error&&<p className="admin-error" role="alert">{error}</p>}
      {report?<div className="seo-compact-overview-grid"><SeoAuditSummary score={verifiedReport!.score} coverage={verifiedReport!.coverage} rows={verifiedReport!.rows}/>
        <div className="seo-website-facts">
          <div><small>{report.mode==="full"?"Sitemap pages checked":"Sampled pages"}</small><strong>{report.sampled} / {report.planned}</strong></div>
          <div><small>Sitemap URLs</small><strong>{report.sitemapCount??"Unknown"}</strong></div>
          <div><small>Audit origin</small><strong>{report.origin}</strong></div>
          <div><small>Last checked</small><strong>{new Date(report.checkedAt).toLocaleString()}</strong><small>{saved?"Saved on this browser":"Current session only"}</small></div>
        </div></div>:busy?<AuditOverviewSkeleton/>:<div className="seo-audit-note" role="status">{"Refresh the website audit to evaluate "+totalChecks+" checks. No score is available yet."}</div>}
    <div className="seo-combined-checks">
      <div className="admin-panel-heading"><div><h2>Website audit checks</h2><p>Filter verified findings, improvements and checks requiring further evidence.</p></div></div>
      {report?<SeoAuditChecks rows={verifiedReport!.rows}/>:busy?<AuditChecksSkeleton/>:<div className="seo-audit-category-preview">{groups.map(group=><div key={group.label}><span>{group.label}</span><strong>{group.rules.length}</strong></div>)}</div>}
    </div>
      <p className="seo-audit-note">{mode==="quick"?"Quick audit samples up to 21 public pages.":"Full audit attempts every eligible same-origin URL listed in the sitemap (up to 2,000), two requests at a time. Keep this page open."} Neither mode proves sitemap completeness, live rendering, real-user performance or editorial accuracy.</p>
    </section>
    <ExternalSeoMetrics accountId={accountId} onEvidence={setExternal} />

  </div>;
}

export default function SeoPage() {
  return <StatisticsAccess loadingFallback={<SeoAccessFallback/>}>{accountId => <SeoDashboard key={accountId} accountId={accountId} />}</StatisticsAccess>;
}
