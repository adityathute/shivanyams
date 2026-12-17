"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { StatisticsAccess } from "../statistics/StatisticsAccess";
import { groups, runWebsiteAudit, type AuditReport } from "./website-audit";
import { ExternalSeoMetrics } from "./ExternalSeoMetrics";

function SeoDashboard() {
  const [report, setReport] = useState<AuditReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function run() {
    if (controller.current) return;
    const current = new AbortController();
    controller.current = current;
    setBusy(true);
    setError("");
    try { const result = await runWebsiteAudit(current.signal); if (!current.signal.aborted) setReport(result); }
    catch (err) { if (!current.signal.aborted) setError(err instanceof Error ? err.message : "Audit unavailable."); }
    finally { if (controller.current === current) { controller.current = null; setBusy(false); } }
  }
  const critical = report?.rows.filter(row => row.status === "critical").length;
  return <>
    <header className="admin-topbar">
      <div><span className="admin-eyebrow">SHIVANYAMS SEO MANAGEMENT</span><h1>Website SEO</h1><p>Read-only evidence-based website audit. Scores are advisory, not Google ranking scores.</p></div>
      <div className="admin-top-actions"><Link className="admin-secondary-button" href="/admin">Admin Dashboard</Link><button type="button" className="admin-primary-button" onClick={() => void run()} disabled={busy}>{busy ? "Auditing…" : "Run website audit"}</button>{busy && <button type="button" className="admin-secondary-button" onClick={() => controller.current?.abort()}>Cancel</button>}</div>
    </header>
    <section className="admin-post-panel">
      <div className="admin-panel-heading"><h2>Website audit overview</h2></div>
      {error && <p role="alert">{error}</p>}
      <p role="status">{report ? "Provisional verified score: " + (report.score === null ? "Unavailable" : report.score + "/100") + " · Coverage: " + report.coverage + "% · Critical issues: " + critical : "Run the audit to collect evidence. No score is available yet."}</p>
      <p>{report ? "Origin: " + report.origin + " · Sampled pages: " + report.sampled + " · Sitemap URLs: " + (report.sitemapCount ?? "Unknown") + " · Checked: " + new Date(report.checkedAt).toLocaleString() : "The audit uses at most 21 public same-origin pages. It is not a complete crawl and does not measure Google indexing or real-user performance."}</p>
      <p>Unverified and non-applicable checks are excluded from the provisional score; coverage is shown separately. Critical issues need attention regardless of score.</p>
    </section>
    <ExternalSeoMetrics />
    {groups.map(group => <section className="admin-post-panel" key={group.label}>
      <div className="admin-panel-heading"><h2>{group.label}</h2><small>{group.rules.length} checks · {group.weight} weight</small></div>
      <div className="admin-table-wrap"><table className="admin-post-table"><thead><tr><th>Check</th><th>Status</th><th>Evidence</th></tr></thead><tbody>
        {group.rules.map(rule => { const row = report?.rows.find(item => item.id === rule.id); return <tr key={rule.id}><td>{rule.label}</td><td>{row?.status ?? "not verified"}</td><td>{row?.detail ?? "Audit not run."}</td></tr>; })}
      </tbody></table></div>
    </section>)}
  </>;
}

export default function SeoPage() {
  return <StatisticsAccess>{accountId => <SeoDashboard key={accountId} />}</StatisticsAccess>;
}
