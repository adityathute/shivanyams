"use client";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
import { HealthSkeleton, resources } from "./HealthSkeleton";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "shivanya-ui";
import { getPortalApiUrl } from "@/components/portal/category/CategoryGrid";
import { adminFetch } from "../admin-utils";
import { StatisticsAccess } from "../statistics/StatisticsAccess";
import { vpsIsStale, type VpsHealth } from "./vps-health-types";
import "./vps-health.css";

type Report = { configured: boolean; checked_at: string; snapshot: VpsHealth | null };
const date = (stamp: string) => Number.isFinite(Date.parse(stamp)) ? new Date(stamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST" : "—";
const format = (value: number) => value.toLocaleString("en-IN", { maximumFractionDigits: 1 });
const usageTone = (value: number) => value >= 95 ? "critical" : value >= 80 ? "warning" : "healthy";
function HealthWorkspace() {
  const [report, setReport] = useState<Report | null>(null);
  const [revision, refresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true); setError(""); setReport(null);
      try {
        const response = await adminFetch(getPortalApiUrl("admin/vps-health/"), { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Health snapshot unavailable (" + response.status + ").");
        const data = await response.json() as Report;
        if (typeof data.configured !== "boolean" || !Number.isFinite(Date.parse(data.checked_at)) || !Object.hasOwn(data, "snapshot")) throw new Error("Invalid health response.");
        if (!controller.signal.aborted) setReport(data);
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Health snapshot unavailable.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [revision]);
  const snapshot = report?.snapshot;
  const stale = snapshot ? vpsIsStale(snapshot) : false;
  const status = snapshot ? stale ? "Stale" : snapshot.status : loading ? "Loading…" : !report || report.configured ? "Unavailable" : "Not connected";
  const tone = status === "Healthy" ? "healthy" : status === "Critical" ? "critical" : status === "Warning" || status === "Stale" ? "warning" : "neutral";
  const uptime = snapshot ? Math.floor(snapshot.uptime_seconds/86400)+"d "+Math.floor(snapshot.uptime_seconds%86400/3600)+"h "+Math.floor(snapshot.uptime_seconds%3600/60)+"m" : "—";
  return <div className="statistics-dashboard vps-health-page">
    <header className="admin-topbar statistics-header management-compact-header">
      <div><span className="admin-eyebrow">SHIVANYAMS SYSTEM MONITORING</span><h1>VPS Health</h1><p>Read-only host snapshot · no host commands or external probes from this page.</p></div>
      <div className="statistics-controls"><Link href="/admin" className="admin-secondary-button management-back-button management-icon-back" aria-label="Back to dashboard" title="Back to dashboard"><ArrowLeftIcon size={16}/><span className="management-back-full">Back to dashboard</span><span className="management-back-short">Back</span></Link></div>
    </header>
    {loading&&!report?<HealthSkeleton/>:<>
    <section className="statistics-definition-panel vps-health-overview" aria-busy={loading}>
      <div className="vps-health-heading"><div><small>Overall status</small><h2 data-tone={tone} role="status">{status}</h2></div><div><small>Host uptime</small><strong>{uptime}</strong></div><button type="button" className="admin-secondary-button workspace-panel-refresh" aria-label="Refresh health snapshot" title="Refresh health snapshot" disabled={loading} onClick={()=>refresh(value=>value+1)}><RefreshGlyph size={16} spinning={loading}/></button></div>
      <p>Sample: {snapshot?date(snapshot.checked_at):"—"} · Last read: {report?date(report.checked_at):"—"}</p>
      {stale&&<p role="status">Saved sample is older than three minutes. These values do not represent current health.</p>}
      {report&&!report.configured&&<p>Host monitoring is not configured. Activation is a separate production operation.</p>}
      {report?.configured&&!snapshot&&<p>No readable, valid snapshot is available. This does not establish a VPS outage.</p>}
      {error&&<p className="admin-error" role="alert">{error}</p>}
    </section>
    <h2>Host resources</h2>
    <div className="vps-health-grid">
      {resources.map(resource=>{
        const value = snapshot?.[resource.field];
        return <section key={resource.id} id={resource.id} className="statistics-definition-panel vps-health-resource">
          <h3>{resource.label}</h3><strong data-tone={value==null||stale?"neutral":usageTone(value)}>{value==null?"—":format(value)+"%"}</strong>
          {value!=null&&<div className="vps-health-meter" role="meter" aria-label={resource.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} data-tone={stale?"neutral":usageTone(value)}><span style={{width:value+"%"}}/></div>}
          <small>{resource.note}{stale?" · Stale sample":""}</small>
        </section>;
      })}
    </div>
    <h2>Service health</h2>
    <div className="vps-health-grid vps-health-services">
      <section className="statistics-definition-panel vps-health-resource"><h3>Portal API</h3><strong>{snapshot?snapshot.api_status==="healthy"?"Healthy":"Unreachable":"—"}</strong><small>Loopback liveness latency: {snapshot?.api_ms==null?"—":format(snapshot.api_ms)+" ms"}{stale?" · Stale sample":""}</small></section>
      <section className="statistics-definition-panel vps-health-resource"><h3>PostgreSQL</h3><strong>{snapshot?.database_status??"—"}</strong><small>Optional Docker readiness status, not query performance.{stale?" · Stale sample":""}</small></section>
    </div>
    <section className="statistics-definition-panel"><dl>
      <div><dt>Health thresholds</dt><dd>Warning at 80% resource usage or unknown/starting database. Critical at 95% or failed API/database. A sample older than 180 seconds is stale.</dd></div>
      <div><dt>Measurement limitations</dt><dd>Only the latest saved host snapshot is available. No historical charts, public uptime SLA, process-level usage, or database query metrics are collected. Refresh reads the file; it does not start the collector.</dd></div>
    </dl></section>
    </>}
  </div>;
}
export function VpsHealthClient() {
  return <StatisticsAccess loadingFallback={<HealthSkeleton fullPage/>}>{accountId=><HealthWorkspace key={accountId}/>}</StatisticsAccess>;
}
