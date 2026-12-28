"use client";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "shivanya-ui";
import { StatisticsAccess } from "../statistics/StatisticsAccess";
import { groups, runWebsiteAudit, applyExternalEvidence, type AuditReport } from "./website-audit";
import { SeoAuditChecks, SeoAuditSummary } from "../../../components/admin/SeoAuditPanel";
import { ExternalSeoMetrics, type WebsiteExternalEvidence } from "./ExternalSeoMetrics";

function SeoDashboard({accountId}:{accountId:string}) {
  const storageKey="shivanyams:website-audit:v2:"+accountId;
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
  const [external,setExternal]=useState<WebsiteExternalEvidence>({});
  const verifiedReport=report?applyExternalEvidence(report,external):null;
  const totalChecks=groups.reduce((sum,group)=>sum+group.rules.length,0);
  return <div className="seo-dashboard-layout website-seo-workspace">
    <header className="admin-topbar seo-flow-heading">
      <Link className="admin-secondary-button seo-heading-action seo-dashboard-back" href="/admin" aria-label="Back to Dashboard" title="Back to Dashboard"><ArrowLeftIcon size={16} decorative/><span>Back to Dashboard</span></Link>
      <span className="admin-eyebrow">SHIVANYAMS SEO MANAGEMENT</span><h1>Website SEO</h1><p>Read-only evidence-based website audit. Scores are advisory, not Google ranking scores.</p>
    </header>
    <section className="admin-post-panel seo-website-panel seo-compact-overview">
      <div className="admin-panel-heading seo-flow-heading"><button type="button" className="admin-secondary-button seo-heading-action seo-metric-load" aria-label="Refresh website audit" title="Refresh website audit" aria-busy={busy} disabled={busy||!restored} onClick={()=>void run()}><RefreshGlyph size={15} spinning={busy}/><span>Refresh</span></button><h2>Website audit overview</h2><p>Technical, content and indexing evidence from sampled public pages.</p></div>
      {error&&<p className="admin-error" role="alert">{error}</p>}
      {report?<div className="seo-compact-overview-grid"><SeoAuditSummary score={verifiedReport!.score} coverage={verifiedReport!.coverage} rows={verifiedReport!.rows}/>
        <div className="seo-website-facts">
          <div><small>Sampled pages</small><strong>{report.sampled}</strong></div>
          <div><small>Sitemap URLs</small><strong>{report.sitemapCount??"Unknown"}</strong></div>
          <div><small>Audit origin</small><strong>{report.origin}</strong></div>
          <div><small>Last checked</small><strong>{new Date(report.checkedAt).toLocaleString()}</strong><small>{saved?"Saved on this browser":"Current session only"}</small></div>
        </div></div>:<div className="seo-audit-note" role="status">{!restored?"Loading last saved audit…":busy?"Collecting website evidence…":"Refresh the website audit to evaluate "+totalChecks+" checks. No score is available yet."}</div>}
    <div className="seo-combined-checks">
      <div className="admin-panel-heading"><div><h2>Website audit checks</h2><p>Filter verified findings, improvements and checks requiring further evidence.</p></div></div>
      {report?<SeoAuditChecks rows={verifiedReport!.rows}/>:<div className="seo-website-facts">{groups.map(group=><div key={group.label}><small>{group.label}</small><strong>{group.rules.length} checks</strong></div>)}</div>}
    </div>
      <p className="seo-audit-note">Samples at most 21 public same-origin pages. This is not a complete crawl, Google ranking score or real-user performance measurement.</p>
    </section>
    <ExternalSeoMetrics onEvidence={setExternal} />

  </div>;
}

export default function SeoPage() {
  return <StatisticsAccess>{accountId => <SeoDashboard key={accountId} accountId={accountId} />}</StatisticsAccess>;
}
