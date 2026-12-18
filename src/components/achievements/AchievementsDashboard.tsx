"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AdminNotificationCount, useAdminNotificationCounts } from "../admin/AdminNotificationCount";
import { ArrowLeftIcon, RefreshIcon, Select, Input } from "shivanya-ui";
import { getAchievements, refreshWebsiteAchievements, acknowledgeAchievements, exportAllAchievements } from "./achievements-api";
import { AchievementInbox } from "./AchievementInbox";
import { AchievementBadge } from "./AchievementBadge";
import { AchievementProgress } from "./AchievementProgress";
import { AchievementTimeline } from "./AchievementTimeline";
import { day, fmt, type Milestone, type Report, type Scope } from "./achievement-types";
import { downloadCertificate, download } from "./achievement-export";
import { AchievementAdminSettings } from "./AchievementAdminSettings";
import "./achievements.css";

export function AchievementsDashboard({accountId,admin,scopes=["website","team","personal"]}:{accountId:string;admin:boolean;scopes?:Scope[]}) {
  const notificationCounts=useAdminNotificationCounts(admin?accountId:null);
  const [scope,setScope]=useState<Scope>(scopes[0]??"personal");
  const [owner,setOwner]=useState("");
  const [category,setCategory]=useState("all");
  const [query,setQuery]=useState("");
  const [appliedQuery,setAppliedQuery]=useState("");
  const [status,setStatus]=useState("all");
  const [month,setMonth]=useState("");
  const [revision,setRevision]=useState(0);
  const [page,setPage]=useState(1);
  const [exporting,setExporting]=useState(false);
  const exportController=useRef<AbortController|null>(null);
  const [acknowledging,setAcknowledging]=useState(false);
  const ackController=useRef<AbortController|null>(null);
  const [result,setResult]=useState<{key:string;report?:Report;error?:string}|null>(null);
  const [selected,setSelected]=useState<Milestone|null>(null);
  const [refreshing,setRefreshing]=useState(false);
  const [refreshError,setRefreshError]=useState("");
  const refreshController=useRef<AbortController|null>(null);
  const key=[accountId,scope,owner,revision,page,category,appliedQuery,month].join(":");
  useEffect(()=>{
    const controller=new AbortController();
    getAchievements(scope,admin?owner:"",controller.signal,page,{category,q:appliedQuery,month}).then(report=>{
      if(!controller.signal.aborted)setResult({key,report});
    }).catch(error=>{
      if(!controller.signal.aborted)setResult({key,error:error instanceof Error?error.message:"Unable to load achievements."});
    });
    return ()=>controller.abort();
  },[key,scope,owner,admin,page,category,appliedQuery,month]);
  useEffect(()=>()=>{refreshController.current?.abort();ackController.current?.abort();exportController.current?.abort();},[]);
  useEffect(()=>{const timer=window.setInterval(()=>{if(document.visibilityState==="visible")setRevision(value=>value+1);},300000);return ()=>window.clearInterval(timer);},[]);
  const report=result?.key===key?result.report:undefined;
  const error=result?.key===key?result.error:undefined;
  const labels=useMemo(()=>Object.fromEntries((report?.metrics??[]).map(item=>[item.key,item.title])),[report]);
  const categories=Array.from(new Set((report?.metrics??[]).map(item=>item.category)));
  const matching=(text:string)=>text.toLocaleLowerCase().includes(appliedQuery.trim().toLocaleLowerCase());
  const metrics=(report?.metrics??[]).filter(item=>(category==="all"||item.category===category)&&matching(item.title)&&(status==="all"||(status==="unlocked"?item.highest_unlocked!==null:status==="unknown"?item.value===null:item.next!==null&&item.value!==null)));
  const history=report?.history??[];
  const latest=report?.latest;
  const celebration=report?.latest_unread;
  const switchScope=(next:Scope)=>{setScope(next);setPage(1);setOwner("");setCategory("all");setStatus("all");setQuery("");setAppliedQuery("");setMonth("");setSelected(null);};
  async function refresh(){
    if(refreshController.current)return;
    const controller=new AbortController();
    refreshController.current=controller;setRefreshing(true);setRefreshError("");
    try{await refreshWebsiteAchievements(controller.signal);if(!controller.signal.aborted)setRevision(value=>value+1);}
    catch(error){if(!controller.signal.aborted)setRefreshError(error instanceof Error?error.message:"Refresh unavailable.");}
    finally{if(refreshController.current===controller){refreshController.current=null;if(!controller.signal.aborted)setRefreshing(false);}}
  }
  async function acknowledge(ids:number[]){
    if(ackController.current||!ids.length)return;
    const controller=new AbortController();ackController.current=controller;setAcknowledging(true);setRefreshError("");
    try{await acknowledgeAchievements(ids,controller.signal);if(!controller.signal.aborted)setRevision(value=>value+1);}
    catch(error){if(!controller.signal.aborted)setRefreshError(error instanceof Error?error.message:"Acknowledgement unavailable.");}
    finally{if(ackController.current===controller){ackController.current=null;if(!controller.signal.aborted)setAcknowledging(false);}}
  }
  async function exportAll(format:"csv"|"json"){
    if(exportController.current)return;
    const controller=new AbortController();exportController.current=controller;setExporting(true);setRefreshError("");
    try{const blob=await exportAllAchievements(scope,admin?owner:"",{category,q:appliedQuery,month},format,controller.signal);if(!controller.signal.aborted)download(blob,"shivanyams-"+scope+"-achievements."+format);}
    catch(error){if(!controller.signal.aborted)setRefreshError(error instanceof Error?error.message:"Export unavailable.");}
    finally{if(exportController.current===controller){exportController.current=null;if(!controller.signal.aborted)setExporting(false);}}
  }
  return <div className="achievements-workspace">
    <header className="admin-topbar"><div><span className="admin-eyebrow">SHIVANYAMS · GROW TOGETHER</span><h1>Achievements</h1><p>Celebrate verified milestones and work towards the next goal.</p></div><div className="admin-top-actions"><AchievementInbox key={accountId+":"+revision} admin={admin} /><Link className="admin-secondary-button" href={admin?"/admin":"/staff"}><ArrowLeftIcon size={16}/><span>Back to dashboard</span></Link><button className="admin-secondary-button" type="button" onClick={()=>setRevision(value=>value+1)}><RefreshIcon size={16}/><span>Reload</span></button>{admin&&scope==="website"&&<button className="admin-primary-button" type="button" disabled={refreshing} onClick={()=>void refresh()}><RefreshIcon size={16}/><span>{refreshing?"Measuring…":"Refresh website totals"}</span></button>}</div></header>
    <nav className="achievement-tabs" aria-label="Achievement scope">{scopes.map(value=><button className="admin-secondary-button" type="button" key={value} aria-pressed={scope===value} onClick={()=>switchScope(value)}>{value==="website"?"Website":value==="team"?"Team":admin?"Personal / Staff":"My Achievements"}<AdminNotificationCount count={notificationCounts[value==="website"?"achievement_website":value==="team"?"achievement_team":"achievement_personal"]} label="unread achievements"/></button>)}</nav>
    {admin&&scope==="personal"&&<Select label="Contributor" value={owner} options={[{value:"",label:"My achievements"},...(report?.contributors??(result?.report?.contributors??[])).map(item=>({value:item.auth_user_id,label:item.display_name||item.auth_user_id}))]} onChange={event=>{setOwner(event.target.value);setPage(1);setCategory("all");setSelected(null);}}/>}
    {admin&&<AchievementAdminSettings onChange={()=>{setSelected(null);setRevision(value=>value+1);}}/>}
    {refreshError&&<p role="alert">{refreshError}</p>}
    {error?<section className="admin-post-panel" role="alert">{error}</section>:!report?<section className="admin-post-panel" role="status">Loading achievements…</section>:<>
      {!report.checked_at&&<section className="admin-post-panel" role="status">No verified measurements yet. An administrator or the scheduled reconciliation command must initialize this scope.</section>}
      {celebration&&<section className="admin-post-panel achievement-celebration" aria-label="New achievement" role="status"><AchievementBadge value={celebration.threshold}/><div><h2>Congratulations! Achievement unlocked</h2><p>{fmt(celebration.threshold)} · {labels[celebration.metric]??celebration.metric}</p><p>{fmt(report.unread_count)} unread achievements in this scope.</p><div className="achievement-tabs"><button className="admin-primary-button" type="button" disabled={acknowledging} onClick={()=>void acknowledge([celebration.id])}>Celebrate &amp; dismiss</button>{report.unread_ids.length>1&&<button className="admin-secondary-button" type="button" disabled={acknowledging} onClick={()=>void acknowledge(report.unread_ids)}>Mark {report.unread_ids.length} as read</button>}</div></div></section>}
      <section className="admin-post-panel achievement-hero">
        <div className="achievement-hero-highlight"><AchievementBadge value={latest?.threshold??1} locked={!latest}/><div><small>{latest?"Latest recorded milestone":"Your next chapter"}</small><h2>{latest?fmt(latest.threshold)+" "+(labels[latest.metric]??latest.metric):"Every verified contribution matters"}</h2><p>{latest?latest.achieved_date?"Retained crossing date: "+day(latest.achieved_date):"First observed: "+day(latest.observed_at):"Milestones will appear once source data is available."}</p></div></div>
        <div className="achievement-summary">{[{title:"Unlocked",value:fmt(report.unlocked)},{title:"Unread",value:fmt(report.unread_count)},{title:"Measured metrics",value:fmt(report.metrics.filter(item=>item.value!==null).length)},{title:"Available next targets",value:fmt(report.metrics.filter(item=>item.next!==null&&item.value!==null).length)},{title:"Snapshot date",value:day(report.checked_at)}].map(item=><div key={item.title}><small>{item.title}</small><strong>{item.value}</strong></div>)}</div>
      </section>
      <section className="admin-post-panel"><div className="admin-panel-heading"><h2>Progress and next milestones</h2></div>
        <div className="achievement-filters"><Input label="Search milestones" value={query} onChange={event=>setQuery(event.target.value.slice(0,120))} fullWidth/><button type="button" className="admin-secondary-button" onClick={()=>{setAppliedQuery(query);setPage(1);setSelected(null);}}>Apply search</button><Select label="Category" value={category} options={[{value:"all",label:"All categories"},...categories.map(value=>({value,label:value}))]} onChange={event=>{setCategory(event.target.value);setPage(1);setSelected(null);}}/><Select label="Status" value={status} options={[{value:"all",label:"All"},{value:"unlocked",label:"Has unlocked milestones"},{value:"upcoming",label:"Measured next target"},{value:"unknown",label:"Not measured"}]} onChange={event=>setStatus(event.target.value)}/></div>
        <div className="achievement-grid">{metrics.map(item=><AchievementProgress key={item.key} metric={item}/>)}</div>{!metrics.length&&<p>No matching metrics.</p>}
      </section>
      <section className="admin-post-panel"><div className="admin-panel-heading"><h2>Achievement timeline</h2><small>Page {report.page} · {fmt(report.history_total)} matching records</small></div><div className="achievement-tabs"><button type="button" className="admin-secondary-button" onClick={()=>void exportAll("csv")} disabled={exporting||!report.history_total}>Export all matching CSV</button><button type="button" className="admin-secondary-button" onClick={()=>void exportAll("json")} disabled={exporting||!report.history_total}>Export all matching JSON</button></div><label className="achievement-month">Filter by month <input type="month" value={month} onChange={event=>{setMonth(event.target.value);setPage(1);setSelected(null);}}/></label><AchievementTimeline rows={history} labels={labels} onOpen={setSelected}/>{!history.length&&<p>No matching verified achievements on this page.</p>}<div className="achievement-tabs"><button type="button" className="admin-secondary-button" disabled={page<=1} onClick={()=>{setPage(value=>value-1);setSelected(null);}}>Previous</button><button type="button" className="admin-secondary-button" disabled={page*report.page_size>=report.history_total} onClick={()=>{setPage(value=>value+1);setSelected(null);}}>Next</button></div><small>Search, category and month filters apply to all history records. Status filters apply to progress cards only.</small></section>
      <section className="admin-post-panel"><div className="admin-panel-heading"><h2>Achievement calendar</h2><small>Up to 366 most recent matching dates</small></div><div className="achievement-grid">{report.calendar.map(item=><button type="button" className="admin-secondary-button" key={item.display_date} onClick={()=>{setMonth(item.display_date.slice(0,7));setPage(1);setSelected(null);}}>{day(item.display_date)} · {fmt(item.total)}</button>)}</div>{!report.calendar.length&&<p>No recorded dates.</p>}<small>Uses retained crossing date, or first observed date where crossing is unknown.</small></section>
      {!!report.growth.length&&<section className="admin-post-panel"><h2>Milestone growth speed</h2>{report.growth.map(item=><article key={item.metric}><h3>{labels[item.metric]??item.metric}</h3><p>{fmt(item.previous.threshold)} ({day(item.previous.achieved_date)}) → {fmt(item.latest.threshold)} ({day(item.latest.achieved_date)})</p><p>Elapsed: {fmt(item.days_between)} calendar days · Rate: {fmt(item.rate_per_day)} per day</p><p>Estimated next milestone: {day(item.estimated_next_date)}</p><small>{item.forecast_basis}</small></article>)}</section>}
      {selected&&<section className="admin-post-panel achievement-detail" aria-label="Achievement details"><div className="admin-panel-heading"><h2>Achievement details</h2><button type="button" className="admin-secondary-button" onClick={()=>setSelected(null)}>Close</button></div><AchievementBadge value={selected.threshold}/><small>Record ID: {selected.id}</small><h3>{fmt(selected.threshold)} · {labels[selected.metric]??selected.metric}</h3><dl><dt>Measured total</dt><dd>{fmt(selected.measured_value)}</dd><dt>Retained crossing date</dt><dd>{day(selected.achieved_date)}</dd><dt>First observed</dt><dd>{day(selected.observed_at)}</dd><dt>Tracking start</dt><dd>{day(selected.tracking_start)}</dd><dt>Elapsed calendar days</dt><dd>{fmt(selected.elapsed_days)}</dd><dt>Evidence</dt><dd>{selected.evidence}</dd></dl><button type="button" className="admin-secondary-button" onClick={()=>{try{downloadCertificate(selected,labels[selected.metric]??selected.metric,scope);}catch(error){setRefreshError(error instanceof Error?error.message:"Certificate unavailable.");}}}>Download achievement certificate</button></section>}
      <p className="achievement-note">All dates use Asia/Kolkata. Historical dates are shown only when retained evidence supports them. Records are permanent; current totals can decrease. Forecasts are explicitly labeled estimates; milestone dates are never fabricated.</p>
    </>}
  </div>;
}
