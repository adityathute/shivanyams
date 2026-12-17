"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Select, Input } from "shivanya-ui";
import { getAchievements, refreshWebsiteAchievements } from "./achievements-api";
import { AchievementBadge } from "./AchievementBadge";
import { AchievementProgress } from "./AchievementProgress";
import { AchievementTimeline } from "./AchievementTimeline";
import { day, fmt, type Milestone, type Report, type Scope } from "./achievement-types";
import "./achievements.css";

export function AchievementsDashboard({accountId,admin}:{accountId:string;admin:boolean}) {
  const [scope,setScope]=useState<Scope>("website");
  const [owner,setOwner]=useState("");
  const [category,setCategory]=useState("all");
  const [query,setQuery]=useState("");
  const [status,setStatus]=useState("all");
  const [month,setMonth]=useState("");
  const [revision,setRevision]=useState(0);
  const [result,setResult]=useState<{key:string;report?:Report;error?:string}|null>(null);
  const [selected,setSelected]=useState<Milestone|null>(null);
  const [refreshing,setRefreshing]=useState(false);
  const [refreshError,setRefreshError]=useState("");
  const refreshController=useRef<AbortController|null>(null);
  const key=[accountId,scope,owner,revision].join(":");
  useEffect(()=>{
    const controller=new AbortController();
    getAchievements(scope,admin?owner:"",controller.signal).then(report=>{
      if(!controller.signal.aborted)setResult({key,report});
    }).catch(error=>{
      if(!controller.signal.aborted)setResult({key,error:error instanceof Error?error.message:"Unable to load achievements."});
    });
    return ()=>controller.abort();
  },[key,scope,owner,admin]);
  useEffect(()=>()=>refreshController.current?.abort(),[]);
  const report=result?.key===key?result.report:undefined;
  const error=result?.key===key?result.error:undefined;
  const labels=useMemo(()=>Object.fromEntries((report?.metrics??[]).map(item=>[item.key,item.title])),[report]);
  const categories=Array.from(new Set((report?.metrics??[]).map(item=>item.category)));
  const matching=(text:string)=>text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  const metrics=(report?.metrics??[]).filter(item=>(category==="all"||item.category===category)&&matching(item.title)&&(status==="all"||(status==="unlocked"?item.highest_unlocked!==null:status==="unknown"?item.value===null:item.next!==null&&item.value!==null)));
  const metricKeys=new Set(metrics.map(item=>item.key));
  const history=(report?.history??[]).filter(item=>metricKeys.has(item.metric)&&(!month||(item.achieved_date??item.observed_at.slice(0,10)).startsWith(month)));
  const latest=report?.history[0];
  const switchScope=(next:Scope)=>{setScope(next);setOwner("");setCategory("all");setStatus("all");setQuery("");setMonth("");setSelected(null);};
  async function refresh(){
    if(refreshController.current)return;
    const controller=new AbortController();
    refreshController.current=controller;setRefreshing(true);setRefreshError("");
    try{await refreshWebsiteAchievements(controller.signal);if(!controller.signal.aborted)setRevision(value=>value+1);}
    catch(error){if(!controller.signal.aborted)setRefreshError(error instanceof Error?error.message:"Refresh unavailable.");}
    finally{if(refreshController.current===controller){refreshController.current=null;if(!controller.signal.aborted)setRefreshing(false);}}
  }
  return <div className="achievements-workspace">
    <header className="admin-topbar"><div><span className="admin-eyebrow">SHIVANYAMS · GROW TOGETHER</span><h1>Achievements</h1><p>Celebrate verified milestones and work towards the next goal.</p></div><div className="admin-top-actions"><Link className="admin-secondary-button" href={admin?"/admin":"/staff"}>Dashboard</Link><button className="admin-secondary-button" type="button" onClick={()=>setRevision(value=>value+1)}>Reload</button>{admin&&scope==="website"&&<button className="admin-primary-button" type="button" disabled={refreshing} onClick={()=>void refresh()}>{refreshing?"Measuring…":"Refresh website totals"}</button>}</div></header>
    <nav className="achievement-tabs" aria-label="Achievement scope">{(["website","team","personal"] as const).map(value=><button className="admin-secondary-button" type="button" key={value} aria-pressed={scope===value} onClick={()=>switchScope(value)}>{value==="website"?"Website":value==="team"?"Team":admin?"Personal / Staff":"My Achievements"}</button>)}</nav>
    {admin&&scope==="personal"&&<Select label="Contributor" value={owner} options={[{value:"",label:"My achievements"},...(report?.contributors??(result?.report?.contributors??[])).map(item=>({value:item.auth_user_id,label:item.display_name||item.auth_user_id}))]} onChange={event=>{setOwner(event.target.value);setCategory("all");setSelected(null);}}/>}
    {refreshError&&<p role="alert">{refreshError}</p>}
    {error?<section className="admin-post-panel" role="alert">{error}</section>:!report?<section className="admin-post-panel" role="status">Loading achievements…</section>:<>
      {!report.checked_at&&<section className="admin-post-panel" role="status">No verified measurements yet. An administrator or the scheduled reconciliation command must initialize this scope.</section>}
      <section className="admin-post-panel achievement-hero">
        <div className="achievement-hero-highlight"><AchievementBadge value={latest?.threshold??1} locked={!latest}/><div><small>{latest?"Latest recorded milestone":"Your next chapter"}</small><h2>{latest?fmt(latest.threshold)+" "+(labels[latest.metric]??latest.metric):"Every verified contribution matters"}</h2><p>{latest?latest.achieved_date?"Retained crossing date: "+day(latest.achieved_date):"First observed: "+day(latest.observed_at):"Milestones will appear once source data is available."}</p></div></div>
        <div className="achievement-summary">{[{title:"Unlocked",value:fmt(report.unlocked)},{title:"Measured metrics",value:fmt(report.metrics.filter(item=>item.value!==null).length)},{title:"Available next targets",value:fmt(report.metrics.filter(item=>item.next!==null&&item.value!==null).length)},{title:"Snapshot date",value:day(report.checked_at)}].map(item=><div key={item.title}><small>{item.title}</small><strong>{item.value}</strong></div>)}</div>
      </section>
      <section className="admin-post-panel"><div className="admin-panel-heading"><h2>Progress and next milestones</h2></div>
        <div className="achievement-filters"><Input label="Search milestones" value={query} onChange={event=>setQuery(event.target.value)} fullWidth/><Select label="Category" value={category} options={[{value:"all",label:"All categories"},...categories.map(value=>({value,label:value}))]} onChange={event=>setCategory(event.target.value)}/><Select label="Status" value={status} options={[{value:"all",label:"All"},{value:"unlocked",label:"Has unlocked milestones"},{value:"upcoming",label:"Measured next target"},{value:"unknown",label:"Not measured"}]} onChange={event=>setStatus(event.target.value)}/></div>
        <div className="achievement-grid">{metrics.map(item=><AchievementProgress key={item.key} metric={item}/>)}</div>{!metrics.length&&<p>No matching metrics.</p>}
      </section>
      <section className="admin-post-panel"><div className="admin-panel-heading"><h2>Achievement timeline</h2><small>Latest {report.history.length} of {fmt(report.unlocked)} records</small></div><label className="achievement-month">Filter by month <input type="month" value={month} onChange={event=>setMonth(event.target.value)}/></label><AchievementTimeline rows={history} labels={labels} onOpen={setSelected}/>{!history.length&&<p>No matching verified achievements.</p>}</section>
      {selected&&<section className="admin-post-panel achievement-detail" aria-label="Achievement details"><div className="admin-panel-heading"><h2>Achievement details</h2><button type="button" className="admin-secondary-button" onClick={()=>setSelected(null)}>Close</button></div><AchievementBadge value={selected.threshold}/><h3>{fmt(selected.threshold)} · {labels[selected.metric]??selected.metric}</h3><dl><dt>Measured total</dt><dd>{fmt(selected.measured_value)}</dd><dt>Retained crossing date</dt><dd>{day(selected.achieved_date)}</dd><dt>First observed</dt><dd>{day(selected.observed_at)}</dd><dt>Tracking start</dt><dd>{day(selected.tracking_start)}</dd><dt>Elapsed calendar days</dt><dd>{fmt(selected.elapsed_days)}</dd><dt>Evidence</dt><dd>{selected.evidence}</dd></dl></section>}
      <p className="achievement-note">All dates use Asia/Kolkata. Historical dates are shown only when retained evidence supports them. Records are permanent; current totals can decrease. No estimated dates or fabricated milestones are displayed.</p>
    </>}
  </div>;
}
