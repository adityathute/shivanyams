"use client";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "shivanya-ui";
import { StatisticsAccess } from "../statistics/StatisticsAccess";
import { groups, runWebsiteAudit, type AuditReport } from "./website-audit";
import { SeoAuditChecks, SeoAuditSummary } from "../../../components/admin/SeoAuditPanel";
import { AdminNotificationCount, useAdminNotificationCounts } from "../../../components/admin/AdminNotificationCount";
import { ExternalSeoMetrics } from "./ExternalSeoMetrics";

function SeoDashboard({accountId}:{accountId:string}) {
  const counts=useAdminNotificationCounts(accountId);
  const storageKey="shivanyams:website-audit:v1:"+accountId;
  const [restored,setRestored]=useState(false);
  const [saved,setSaved]=useState(false);
  const [report, setReport] = useState<AuditReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(()=>{
    const timer=window.setTimeout(()=>{
      try{
        const raw=localStorage.getItem(storageKey);
        if(raw){
          const value=JSON.parse(raw) as AuditReport;
          if(value.origin===location.origin&&Array.isArray(value.rows)&&value.rows.length===groups.reduce((sum,group)=>sum+group.rules.length,0)&&Number.isFinite(Date.parse(value.checkedAt))){
            setReport(value);setSaved(true);
          }
        }
      }catch{/* Storage may be disabled; the audit remains usable. */}
      setRestored(true);
    },0);
    return()=>window.clearTimeout(timer);
  },[storageKey]);
  async function run() {
    if (controller.current) return;
    const current = new AbortController();
    controller.current = current;
    setBusy(true);
    setError("");
    try { const result = await runWebsiteAudit(current.signal); if (!current.signal.aborted) {setReport(result);try{localStorage.setItem(storageKey,JSON.stringify(result));setSaved(true);}catch{setSaved(false);}} }
    catch (err) { if (!current.signal.aborted) setError(err instanceof Error ? err.message : "Audit unavailable."); }
    finally { if (controller.current === current) { controller.current = null; setBusy(false); } }
  }
  const totalChecks=groups.reduce((sum,group)=>sum+group.rules.length,0);
  return <div className="seo-dashboard-layout">
    <header className="admin-topbar">
      <div><span className="admin-eyebrow">SHIVANYAMS SEO MANAGEMENT</span><h1>Website SEO</h1><p>Read-only evidence-based website audit. Scores are advisory, not Google ranking scores.</p></div>
      <div className="admin-top-actions seo-header-actions" data-busy={busy}><Link className="admin-secondary-button management-back-button" href="/admin"><ArrowLeftIcon size={16} decorative/><span className="management-back-full">Back to dashboard</span><span className="management-back-short">Back</span></Link><Link className="admin-secondary-button" href="/admin/seo/content-audit">Content Audit</Link><Link className="admin-secondary-button seo-queue-link" href="/admin/seo/review"><span>SEO Review Queue</span><AdminNotificationCount count={counts.seo} label="pending SEO reviews"/></Link><button type="button" className="admin-primary-button" onClick={() => void run()} disabled={busy||!restored}><RefreshGlyph size={16} spinning={busy}/><span>{busy ? "Auditing…" : "Run website audit"}</span></button>{busy && <button type="button" className="admin-secondary-button seo-cancel-audit" onClick={() => controller.current?.abort()}>Cancel</button>}</div>
    </header>
    <section className="admin-post-panel seo-website-panel">
      <div className="admin-panel-heading"><div><h2>Website audit overview</h2><p>Technical, content and indexing evidence from sampled public pages.</p></div></div>
      {error&&<p className="admin-error" role="alert">{error}</p>}
      {report?<><SeoAuditSummary score={report.score} coverage={report.coverage} rows={report.rows}/>
        <div className="seo-website-facts">
          <div><small>Sampled pages</small><strong>{report.sampled}</strong></div>
          <div><small>Sitemap URLs</small><strong>{report.sitemapCount??"Unknown"}</strong></div>
          <div><small>Audit origin</small><strong>{report.origin}</strong></div>
          <div><small>Last checked</small><strong>{new Date(report.checkedAt).toLocaleString()}</strong><small>{saved?"Saved on this browser":"Current session only"}{busy?" · Refreshing…":""}</small></div>
        </div></>:<div className="seo-audit-note" role="status">{!restored?"Loading last saved audit…":busy?"Collecting website evidence…":"Run the website audit to evaluate "+totalChecks+" checks. No score is available yet."}</div>}
      <p className="seo-audit-note">Samples at most 21 public same-origin pages. This is not a complete crawl, Google ranking score or real-user performance measurement.</p>
    </section>
    <ExternalSeoMetrics />
    <section className="admin-post-panel seo-website-panel">
      <div className="admin-panel-heading"><div><h2>Website audit checks</h2><p>Filter verified findings, improvements and checks requiring further evidence.</p></div></div>
      {report?<SeoAuditChecks rows={report.rows}/>:<div className="seo-website-facts">{groups.map(group=><div key={group.label}><small>{group.label}</small><strong>{group.rules.length} checks</strong></div>)}</div>}
    </section>
  </div>;
}

export default function SeoPage() {
  return <StatisticsAccess>{accountId => <SeoDashboard key={accountId} accountId={accountId} />}</StatisticsAccess>;
}
