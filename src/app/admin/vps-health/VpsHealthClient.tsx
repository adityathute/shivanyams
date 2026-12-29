"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "shivanya-ui";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
import { getPortalApiUrl } from "@/components/portal/category/CategoryGrid";
import { adminFetch } from "../admin-utils";
import { StatisticsAccess } from "../statistics/StatisticsAccess";
import { HealthSkeleton } from "./HealthSkeleton";
import { hostResources, serviceRows, vpsIsStale, type VpsHealth } from "./vps-health-types";
import "./vps-health.css";

type Report = { configured:boolean; checked_at:string; snapshot:VpsHealth|null };
const date=(stamp:string)=>Number.isFinite(Date.parse(stamp))?new Date(stamp).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})+" IST":"—";
const format=(value:number)=>value.toLocaleString("en-IN",{maximumFractionDigits:1});
const usageTone=(value:number)=>value>=95?"critical":value>=80?"warning":"healthy";
const gib=(value:number|undefined)=>value==null?"—":format(value/1073741824)+" GiB";
const capacity=(used:number|undefined,total:number|undefined)=>used==null||total==null?"—":gib(used)+" / "+gib(total);
const rate=(bytes:number|undefined)=>bytes==null?"—":bytes>=1048576?format(bytes/1048576)+" MiB/s":format(bytes/1024)+" KiB/s";
const label=(value:string|undefined)=>value?value[0].toUpperCase()+value.slice(1):"—";
function Resource({id,label:heading,value,note,stale}:{id:string;label:string;value:number|null|undefined;note:string;stale:boolean}){
 const tone=value==null||stale?"neutral":usageTone(value);
 return <section id={id} className="statistics-definition-panel vps-health-resource"><h3>{heading}</h3><strong data-tone={tone}>{value==null?"—":format(value)+"%"}</strong><div className="vps-health-meter" data-tone={tone} role={value==null?undefined:"meter"} aria-label={heading} aria-valuemin={value==null?undefined:0} aria-valuemax={value==null?undefined:100} aria-valuenow={value??undefined}><span style={{width:(value??0)+"%"}}/></div><small>{note}</small></section>;
}
function HealthWorkspace(){
 const [report,setReport]=useState<Report|null>(null),[revision,refresh]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{
  const controller=new AbortController();let running=false;
  const load=async()=>{
   if(running||controller.signal.aborted||document.hidden)return;
   running=true;setLoading(true);setError("");
   try{
    const response=await adminFetch(getPortalApiUrl("admin/vps-health/"),{cache:"no-store",signal:controller.signal});
    if(!response.ok)throw new Error("Health snapshot unavailable ("+response.status+").");
    const data=await response.json() as Report;
    if(typeof data.configured!=="boolean"||!Number.isFinite(Date.parse(data.checked_at))||!Object.hasOwn(data,"snapshot"))throw new Error("Invalid health response.");
    if(!controller.signal.aborted)setReport(data);
   }catch(err){if(!controller.signal.aborted)setError(err instanceof Error?err.message:"Health snapshot unavailable.");}
   finally{running=false;if(!controller.signal.aborted)setLoading(false);}
  };
  void load();
  const timer=window.setInterval(()=>void load(),60000);
  document.addEventListener("visibilitychange",load);
  return()=>{controller.abort();window.clearInterval(timer);document.removeEventListener("visibilitychange",load);};
 },[revision]);
 const s=report?.snapshot,stale=!!s&&vpsIsStale(s),status=s?stale?"Stale":s.status:loading&&!report?"Loading…":report&&!report.configured?"Not connected":"Unavailable";
 const tone=status==="Healthy"?"healthy":status==="Critical"?"critical":status==="Warning"||status==="Stale"?"warning":"neutral";
 const uptime=s?Math.floor(s.uptime_seconds/86400)+"d "+Math.floor(s.uptime_seconds%86400/3600)+"h "+Math.floor(s.uptime_seconds%3600/60)+"m":"—";
 const swap=s?.swap_total_bytes==null||s.swap_used_bytes==null?null:s.swap_total_bytes===0?0:100*s.swap_used_bytes/s.swap_total_bytes;
 return <div className="statistics-dashboard vps-health-page">
  <header className="admin-topbar statistics-header management-compact-header"><div><span className="admin-eyebrow">SHIVANYAMS SYSTEM MONITORING</span><h1>VPS Health</h1><p>Host resources and service readiness.</p></div><div className="statistics-controls"><Link href="/admin" className="admin-secondary-button management-back-button management-icon-back" aria-label="Back to dashboard" title="Back to dashboard"><ArrowLeftIcon size={16}/><span className="management-back-full">Back to dashboard</span><span className="management-back-short">Back</span></Link></div></header>
  {loading&&!report?<HealthSkeleton/>:<>
   <section className="statistics-definition-panel vps-health-overview" aria-busy={loading}>
    <div className="vps-health-heading"><h2>System overview</h2><button type="button" className="admin-secondary-button workspace-panel-refresh" aria-label="Refresh health snapshot" title="Refresh health snapshot" disabled={loading} onClick={()=>refresh(n=>n+1)}><RefreshGlyph size={16} spinning={loading}/></button></div>
    <div className="vps-overview-values"><div><small>Overall status</small><strong data-tone={tone} role="status">{status}</strong></div><div><small>Host uptime</small><strong>{uptime}</strong></div><div><small>Last sample</small><strong className="vps-time">{s?date(s.checked_at):"—"}</strong></div><div><small>Last read</small><strong className="vps-time">{report?date(report.checked_at):"—"}</strong></div></div>
    {stale&&<p role="status">Saved sample is older than three minutes.</p>}
    {report&&!report.configured&&<p role="status">Host monitoring is not connected. Production setup pending.</p>}
    {report?.configured&&!s&&<p role="status">No valid snapshot available. This does not establish an outage.</p>}
    {error&&<p className="admin-error" role="alert">{error}{s?" Showing last successful sample.":""}</p>}
   </section>
   <h2>Host resources</h2><div className="vps-health-grid">
    {hostResources.map(item=><Resource key={item.id} id={item.id} label={item.label} value={s?.[item.field]} stale={stale} note={item.id==="cpu"?(s?.cpu_cores?s.cpu_cores+" logical CPUs":"CPU count unavailable"):item.id==="ram"?capacity(s?.ram_used_bytes,s?.ram_total_bytes):capacity(s?.disk_used_bytes,s?.disk_total_bytes)}/>)}
    <Resource id="swap" label="Swap usage" value={swap} stale={stale} note={s?.swap_total_bytes===0?"No swap configured":capacity(s?.swap_used_bytes,s?.swap_total_bytes)}/>
   </div>
   <div className="vps-health-grid vps-health-secondary">
    <section className="statistics-definition-panel vps-health-resource"><h3>Processor</h3><strong className="vps-model">{s?.cpu_model??"—"}</strong><small>{s?.cpu_cores==null?"—":s.cpu_cores+" logical CPUs"}</small></section>
    <section className="statistics-definition-panel vps-health-resource"><h3>Load average</h3><div className="vps-load-values">{[1,5,15].map((minute,i)=><div key={minute}><strong>{s?.load_average?.[i]==null?"—":format(s.load_average[i])}</strong><small>{minute} min</small></div>)}</div></section>
    <section className="statistics-definition-panel vps-health-resource"><h3>Network throughput</h3><div className="vps-network-values"><div><small>Download</small><strong>{rate(s?.network_rx_bps)}</strong></div><div><small>Upload</small><strong>{rate(s?.network_tx_bps)}</strong></div></div><small>{s?.network_interface??"Default route interface"} · sampled rate</small></section>
   </div>
   <section className="statistics-definition-panel vps-health-overview"><div className="vps-health-heading"><h2>Service health</h2><small>Local readiness</small></div><div className="vps-services-list">{serviceRows.map(item=>{
    const state=item.id==="portal_api"?(s?.api_status==="unreachable"?"unreachable":s?.services?.portal_api==="unhealthy"?"unhealthy":s?.services?.portal_api==="starting"?"starting":s?.api_status):item.id==="postgres"?s?.database_status:s?.services?.[item.id];
    const serviceTone=stale||!state?"neutral":state==="healthy"?"healthy":state==="unhealthy"||state==="unreachable"?"critical":"warning";
    return <div key={item.id} className="vps-service-row"><span>{item.label}</span><small>{item.id==="portal_api"?(s?.api_ms==null?"—":format(s.api_ms)+" ms")+" · Loopback"+(s?.services?.portal_api?" · Container: "+label(s.services.portal_api):""):item.id==="nginx"?"System service":"Container readiness"}</small><strong data-tone={serviceTone}>{label(state)}</strong></div>;
   })}</div></section>
   <details className="statistics-definition-panel vps-health-notes"><summary>Monitoring information</summary><p>CPU, RAM and disk: warning at 80%, critical at 95%; failed service is critical. Swap is advisory. Samples older than 180 seconds are stale. Host rates are sampled; local service readiness is not public uptime or database query performance. Refresh reads the snapshot only; no host commands run from the page.</p></details>
  </>}
 </div>;
}
export function VpsHealthClient(){return <StatisticsAccess loadingFallback={<HealthSkeleton fullPage/>}>{accountId=><HealthWorkspace key={accountId}/>}</StatisticsAccess>;}
