"use client";
import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AdminNotificationCount, useAdminNotificationCounts } from "../admin/AdminNotificationCount";
import { ArrowLeftIcon, Select, ChevronDownIcon, ChevronRightIcon, DownloadIcon, ChartBarIcon, HistoryIcon, GlobeIcon, UsersIcon, UserIcon, ShieldCheckIcon, BellIcon, SparklesIcon } from "shivanya-ui";
import { getAchievements, refreshWebsiteAchievements, acknowledgeAchievements, exportAllAchievements } from "./achievements-api";
import { AchievementBadge } from "./AchievementBadge";
import { AchievementCelebrationDialog } from "./AchievementCelebrationDialog";
import { achievementTier, achievementTierLabel } from "./achievement-medal";
import { AchievementProgress } from "./AchievementProgress";
import { AchievementGrowth } from "./AchievementGrowth";
import { AchievementTimeline } from "./AchievementTimeline";
import { day, fmt, type Milestone, type Report, type Scope } from "./achievement-types";
import { downloadCertificate, download } from "./achievement-export";
import { ModalCloseButton } from "../admin/ModalCloseButton";
import { AchievementAdminSettings } from "./AchievementAdminSettings";
import { AchievementLoadingSkeleton } from "./AchievementLoadingSkeleton";
import "@/components/admin/ManagementSegmentedTabs.css";
import "./achievements.css";

const mobileQuery="(max-width: 620px)";
function subscribeMobile(callback:()=>void){const query=window.matchMedia(mobileQuery);query.addEventListener("change",callback);return()=>query.removeEventListener("change",callback);}
function mobileSnapshot(){return window.matchMedia(mobileQuery).matches;}
function serverSnapshot(){return false;}

export function AchievementsDashboard({accountId,admin,scopes=["website","team","personal"]}:{accountId:string;admin:boolean;scopes?:Scope[]}) {
  const notificationCounts=useAdminNotificationCounts(admin?accountId:null);
  const [scope,setScope]=useState<Scope>(()=>!admin&&scopes.includes("personal")?"personal":scopes[0]??"personal");
  const [owner,setOwner]=useState("");
  const [category,setCategory]=useState("all");
  const [query,setQuery]=useState("");
  const [appliedQuery,setAppliedQuery]=useState("");
  const [status,setStatus]=useState("measured");
  const [metricLimit,setMetricLimit]=useState(8);
  const [showCalendar,setShowCalendar]=useState(false);
  const [showGrowth,setShowGrowth]=useState(false);
  const [historyChoice,setHistoryChoice]=useState<boolean|null>(null);
  const mobile=useSyncExternalStore(subscribeMobile,mobileSnapshot,serverSnapshot);
  const showHistory=historyChoice??!mobile;
  const [month,setMonth]=useState("");
  const [revision,setRevision]=useState(0);
  const [page,setPage]=useState(1);
  const [pageSize,setPageSize]=useState(15);
  const [exporting,setExporting]=useState(false);
  const exportController=useRef<AbortController|null>(null);
  const [acknowledging,setAcknowledging]=useState(false);
  const ackController=useRef<AbortController|null>(null);
  const [result,setResult]=useState<{key:string;report?:Report;error?:string}|null>(null);
  const [selected,setSelected]=useState<Milestone|null>(null);
  const [celebrating,setCelebrating]=useState<{record:Milestone;title:string;scope:Scope}|null>(null);
  const detailDialog=useRef<HTMLDialogElement>(null);
  const [certificateBusy,setCertificateBusy]=useState(false);
  const certificatePending=useRef(false);
  const [certificateError,setCertificateError]=useState<{id:number;message:string}|null>(null);
  async function saveCertificate(){
    if(!selected||certificatePending.current)return;
    const record=selected;
    certificatePending.current=true;setCertificateBusy(true);setCertificateError(null);
    try{const svg=detailDialog.current?.querySelector<SVGSVGElement>(".achievement-detail-highlight .achievement-medal svg");if(!svg)throw new Error("Achievement trophy is unavailable.");await downloadCertificate(record,labels[record.metric]??record.metric,scope,svg);}
    catch(error){setCertificateError({id:record.id,message:error instanceof Error?error.message:"Certificate unavailable."});}
    finally{certificatePending.current=false;setCertificateBusy(false);}
  }
  useEffect(()=>{const dialog=detailDialog.current;if(!dialog)return;if(selected&&!dialog.open)dialog.showModal();else if(!selected&&dialog.open)dialog.close();},[selected]);
  const [refreshing,setRefreshing]=useState(false);
  const [refreshError,setRefreshError]=useState("");
  const refreshController=useRef<AbortController|null>(null);
  const key=[accountId,scope,owner,revision,page,pageSize,category,appliedQuery,month].join(":");
  useEffect(()=>{
    const controller=new AbortController();
    getAchievements(scope,admin?owner:"",controller.signal,page,{category,q:appliedQuery,month},pageSize).then(report=>{
      if(!controller.signal.aborted)setResult({key,report});
    }).catch(error=>{
      if(!controller.signal.aborted)setResult({key,error:error instanceof Error?error.message:"Unable to load achievements."});
    });
    return ()=>controller.abort();
  },[key,scope,owner,admin,page,pageSize,category,appliedQuery,month]);
  useEffect(()=>()=>{refreshController.current?.abort();ackController.current?.abort();exportController.current?.abort();},[]);
  useEffect(()=>{const timer=window.setInterval(()=>{if(document.visibilityState==="visible")setRevision(value=>value+1);},300000);return ()=>window.clearInterval(timer);},[]);
  const report=result?.key===key?result.report:undefined;
  const error=result?.key===key?result.error:undefined;
  const labels=useMemo(()=>Object.fromEntries((report?.metrics??[]).map(item=>[item.key,item.title])),[report]);
  const categories=Array.from(new Set((report?.metrics??[]).map(item=>item.category)));
  const matching=(text:string)=>text.toLocaleLowerCase().includes(appliedQuery.trim().toLocaleLowerCase());
  const metrics=(report?.metrics??[]).filter(item=>(category==="all"||item.category===category)&&matching(item.title)&&(status==="all"||(status==="measured"?item.value!==null:status==="unlocked"?item.highest_unlocked!==null:status==="unknown"?item.value===null:item.next!==null&&item.value!==null)));
  const history=report?.history??[];
  const latest=report?.latest;
  const applySearch=()=>{setAppliedQuery(query.trim());setPage(1);setMetricLimit(8);setSelected(null);};
  const celebration=report?.latest_unread;
  const switchScope=(next:Scope)=>{setScope(next);setPage(1);setOwner("");setCategory("all");setStatus("measured");setMetricLimit(8);setShowCalendar(false);setShowGrowth(false);setHistoryChoice(null);setQuery("");setAppliedQuery("");setMonth("");setSelected(null);};
  async function refresh(){
    if(!admin||scope!=="website"||refreshController.current)return;
    const controller=new AbortController();
    refreshController.current=controller;setRefreshing(true);setRefreshError("");
    try{await refreshWebsiteAchievements(controller.signal);if(!controller.signal.aborted)setRevision(value=>value+1);}
    catch(error){if(!controller.signal.aborted)setRefreshError(error instanceof Error?error.message:"Refresh unavailable.");}
    finally{if(refreshController.current===controller){refreshController.current=null;if(!controller.signal.aborted)setRefreshing(false);}}
  }
  async function acknowledge(ids:number[]){
    if(ackController.current||!ids.length)return false;
    const controller=new AbortController();ackController.current=controller;setAcknowledging(true);setRefreshError("");
    try{await acknowledgeAchievements(ids,controller.signal);if(controller.signal.aborted)return false;setRevision(value=>value+1);return true;}
    catch(error){if(!controller.signal.aborted)setRefreshError(error instanceof Error?error.message:"Acknowledgement unavailable.");return false;}
    finally{if(ackController.current===controller){ackController.current=null;if(!controller.signal.aborted)setAcknowledging(false);}}
  }
  async function exportAll(format:"csv"|"json"){
    if(exportController.current)return;
    const controller=new AbortController();exportController.current=controller;setExporting(true);setRefreshError("");
    try{const blob=await exportAllAchievements(scope,admin?owner:"",{category,q:appliedQuery,month},format,controller.signal);if(!controller.signal.aborted)download(blob,"shivanyams-"+scope+"-achievements."+format);}
    catch(error){if(!controller.signal.aborted)setRefreshError(error instanceof Error?error.message:"Export unavailable.");}
    finally{if(exportController.current===controller){exportController.current=null;if(!controller.signal.aborted)setExporting(false);}}
  }
  return <div className="achievements-workspace achievement-compact-dashboard">
    <header className={"admin-topbar"+(admin?" management-compact-header":"")}><div><span className="admin-eyebrow">SHIVANYAMS · GROW TOGETHER</span><h1>{!admin&&scopes.length===1&&scopes[0]==="personal"?"My Achievements":"Achievements"}</h1><p>Celebrate progress. Reach your next milestone.</p></div><div className="admin-top-actions"><Link className="admin-secondary-button management-back-button management-icon-back" aria-label={admin?"Back to dashboard":"Back to Manage Site"} title={admin?"Back to dashboard":"Back to Manage Site"} href={admin?"/admin":"/staff"}><ArrowLeftIcon size={16}/><span className="management-back-full">{admin?"Back to dashboard":"Back to Manage Site"}</span><span className="management-back-short">Back</span></Link></div></header>
    {scopes.length>1&&<nav className="management-segmented-tabs achievement-scope-tabs" aria-label="Achievement scope">{scopes.map(value=>{const Icon=value==="website"?GlobeIcon:value==="team"?UsersIcon:UserIcon;const label=value==="website"?"Website":value==="team"?"Team":admin?"Personal / Staff":"My Achievements";return <button type="button" key={value} aria-label={label} aria-pressed={scope===value} onClick={()=>switchScope(value)}><Icon size={16}/><span className="segment-label-full">{label}</span><span className="segment-label-short">{value==="personal"?(admin?"Personal":"My Achievements"):label}</span><AdminNotificationCount count={notificationCounts[value==="website"?"achievement_website":value==="team"?"achievement_team":"achievement_personal"]} label="unread achievements"/></button>;})}</nav>}
    {admin&&scope==="personal"&&<Select label="Contributor" value={owner} options={[{value:"",label:"My achievements"},...(report?.contributors??(result?.report?.contributors??[])).map(item=>({value:item.auth_user_id,label:item.display_name||item.auth_user_id}))]} onChange={event=>{setOwner(event.target.value);setPage(1);setCategory("all");setSelected(null);}}/>}
    {refreshError&&<p className="admin-error achievement-error" role="alert">{refreshError}</p>}
    {error?<section className="admin-post-panel" role="alert">{error}</section>:!report?<AchievementLoadingSkeleton admin={admin} showWebsiteRefresh={admin&&scope==="website"}/>:<>
      {!report.checked_at&&<section className="admin-post-panel achievement-initialize" role="status"><div><h2>Measurements not initialized</h2><p>{admin?"Initialize retained website, team and personal data with the reconciliation command. Website totals can also be refreshed here.":"Your achievements will appear after an administrator initializes the measurements."}</p>{admin&&<code>python manage.py rebuild_achievements</code>}</div></section>}
      <section className="admin-post-panel achievement-hero"><div className="admin-panel-heading achievement-overview-heading"><div className="achievement-overview-copy"><h2>Achievement overview</h2><small className="achievement-snapshot">Snapshot: {day(report.checked_at)}</small></div><div className="achievement-overview-actions">{admin&&scope==="website"?<button className="admin-primary-button achievement-refresh-website" aria-label="Refresh website totals" title="Refresh website totals" type="button" disabled={refreshing} onClick={()=>void refresh()}><RefreshGlyph size={16} spinning={refreshing}/><span className="achievement-refresh-label"><span className="achievement-refresh-desktop">Refresh website totals</span><span className="achievement-refresh-mobile">Refresh</span></span></button>:<button className="admin-secondary-button achievement-reload" aria-label="Reload achievements" title="Reload achievements" type="button" disabled={result?.key!==key} onClick={()=>setRevision(value=>value+1)}><RefreshGlyph size={16} spinning={result?.key!==key}/><span className="achievement-refresh-label">Reload</span></button>}</div></div>
        <div className="achievement-summary">{[{title:"Unlocked",value:fmt(report.unlocked),tone:"green",Icon:ShieldCheckIcon},{title:"Unread",value:fmt(report.unread_count),tone:"red",Icon:BellIcon},{title:"Measured metrics",value:fmt(report.metrics.filter(item=>item.value!==null).length),tone:"blue",Icon:ChartBarIcon},{title:"Next targets",value:fmt(report.metrics.filter(item=>item.next!==null&&item.value!==null).length),tone:"purple",Icon:SparklesIcon}].map(({title,value,tone,Icon})=><div key={title} data-tone={tone}><Icon size={19}/><small>{title}</small><strong data-tone={tone}>{value}</strong></div>)}</div>
      </section>
      {celebration&&<section className="admin-post-panel achievement-celebration" aria-label="New achievement" role="status"><AchievementBadge value={celebration.threshold}/><div className="achievement-celebration-copy"><h2>New achievement unlocked</h2><p><strong>{fmt(celebration.threshold)} · {labels[celebration.metric]??celebration.metric}</strong></p><small>{fmt(report.unread_count)} unread achievements in this scope</small></div><div className="achievement-celebration-actions"><button className="admin-primary-button" type="button" disabled={acknowledging} aria-label="Celebrate achievement" onClick={()=>{setRefreshError("");setCelebrating({record:celebration,title:labels[celebration.metric]??celebration.metric,scope});}}><SparklesIcon size={15}/><span>Celebrate</span></button>{report.unread_ids.length>1&&<button className="admin-secondary-button" type="button" disabled={acknowledging} aria-label={"Mark "+report.unread_ids.length+" achievements as read"} onClick={()=>void acknowledge(report.unread_ids)}><span className="achievement-action-full">Mark {report.unread_ids.length} as read</span><span className="achievement-action-short">Mark all as read</span></button>}</div></section>}
      <section className="admin-post-panel achievement-latest"><AchievementBadge value={latest?.threshold??1} locked={!latest}/><div className="achievement-latest-text"><small data-tone={latest?"green":"gray"}>{latest?(latest.historical?"Latest historical milestone":"Latest unlocked"):"Your next chapter"}</small><h2>{latest?fmt(latest.threshold)+" · "+(labels[latest.metric]??latest.metric):"Every verified contribution matters"}</h2><p>{latest?latest.achieved_date?"Retained crossing: "+day(latest.achieved_date):"First observed: "+day(latest.observed_at):"Milestones will appear once source data is available."}</p></div>{latest&&<button className="admin-secondary-button achievement-details-button" type="button" aria-label="View latest achievement details" title="View achievement details" onClick={()=>setSelected(latest)}><span>Details</span><ChevronRightIcon size={16}/></button>}</section>
      <section className="admin-post-panel"><div className="admin-panel-heading"><div><h2 className="achievement-section-title"><ChartBarIcon size={17}/> Progress and next milestones</h2><p>Showing {Math.min(metricLimit,metrics.length)} of {fmt(metrics.length)} matching metrics</p></div></div>
        <div className="achievement-filters"><ManagementSearch label="Search milestones" placeholder="Search milestones..." value={query} onValueChange={value=>setQuery(value.slice(0,120))} onSearch={applySearch}/><Select label="Category" value={category} options={[{value:"all",label:"All categories"},...categories.map(value=>({value,label:value}))]} onChange={event=>{setCategory(event.target.value);setPage(1);setMetricLimit(8);setSelected(null);}}/><Select label="Status" value={status} options={[{value:"measured",label:"Measured metrics"},{value:"all",label:"All metrics"},{value:"unlocked",label:"Has unlocked milestones"},{value:"upcoming",label:"Measured next target"},{value:"unknown",label:"Not measured"}]} onChange={event=>{setStatus(event.target.value);setMetricLimit(8);}}/></div>
        <div className="achievement-grid">{metrics.slice(0,metricLimit).map(item=><AchievementProgress key={item.key} metric={item}/>)}</div>{!metrics.length&&<div className="admin-empty achievement-empty">{report.checked_at?"No matching metrics. Try another filter.":"No measured metrics yet. Initialize measurements first, or select All metrics to browse definitions."}</div>}{metrics.length>8&&<div className="achievement-more">{metricLimit<metrics.length&&<button className="admin-secondary-button" type="button" onClick={()=>setMetricLimit(value=>value+8)}><ChevronDownIcon size={16}/><span>Show more ({metrics.length-metricLimit} remaining)</span></button>}{metricLimit>8&&<button className="admin-secondary-button" type="button" onClick={()=>setMetricLimit(8)}>Show fewer</button>}</div>}
      </section>
      <section className="admin-post-panel achievement-history-panel"><div className="admin-panel-heading"><div><h2 className="achievement-section-title"><HistoryIcon size={17}/> Achievement history</h2><small>{fmt(report.history_total)} matching records</small></div><button type="button" className="admin-secondary-button achievement-expand" aria-expanded={showHistory} onClick={()=>setHistoryChoice(!showHistory)}><span>{showHistory?"Hide history":"Show history"}</span><ChevronDownIcon size={16}/></button></div>{showHistory&&<><div className="achievement-history-toolbar"><div className="achievement-history-exports"><button type="button" className="admin-secondary-button" onClick={()=>void exportAll("csv")} disabled={exporting||!report.history_total}><DownloadIcon size={14}/><span>Export CSV</span></button><button type="button" className="admin-secondary-button" onClick={()=>void exportAll("json")} disabled={exporting||!report.history_total}><DownloadIcon size={14}/><span>Export JSON</span></button></div><label className="achievement-month">Filter by month <input type="month" value={month} onChange={event=>{setMonth(event.target.value);setPage(1);setSelected(null);}}/></label></div><AchievementTimeline rows={history} labels={labels} onOpen={setSelected}/>{!history.length&&<div className="admin-empty achievement-empty">No matching verified achievements.</div>}<div className="admin-table-footer"><span>{report.history_total?(report.page-1)*report.page_size+1:0}–{Math.min(report.page*report.page_size,report.history_total)} of {report.history_total} results</span><div className="admin-pagination"><ManagementPageSize value={report.page_size} options={[10,15,25,30,50,100]} onChange={size=>{setPageSize(size);setPage(1);setSelected(null);}}/><ManagementPaginationNav page={report.page} pages={Math.max(1,Math.ceil(report.history_total/report.page_size))} onPage={next=>{setPage(next);setSelected(null);}}/></div></div><small>Search, category and month filters apply to all history records. Status filters apply to progress cards only.</small></>}</section>
      {!!report.growth.length&&<section className="admin-post-panel achievement-growth"><div className="admin-panel-heading"><div><h2 className="achievement-section-title"><ChartBarIcon size={17}/> Milestone growth speed</h2><p>Progress rate and estimated milestones</p></div><button type="button" className="admin-secondary-button achievement-expand" aria-expanded={showGrowth} onClick={()=>setShowGrowth(value=>!value)}><span>{showGrowth?"Hide growth":"Show growth"}</span><ChevronDownIcon size={16}/></button></div>{showGrowth&&<AchievementGrowth rows={report.growth} labels={labels}/>}</section>}
      <section className="admin-post-panel"><div className="admin-panel-heading"><div><h2>Achievement calendar</h2><p>Up to 366 most recent matching dates</p></div><button type="button" className="admin-secondary-button achievement-expand" aria-expanded={showCalendar} onClick={()=>setShowCalendar(value=>!value)}>{showCalendar?"Hide calendar":"Show calendar"}<ChevronDownIcon size={16}/></button></div>{showCalendar&&<><div className="achievement-calendar-grid">{report.calendar.map(item=><button type="button" className="admin-secondary-button" key={item.display_date} onClick={()=>{setMonth(item.display_date.slice(0,7));setPage(1);setSelected(null);setHistoryChoice(true);}}><span>{day(item.display_date)}</span><strong>{fmt(item.total)}</strong></button>)}</div>{!report.calendar.length&&<p>No recorded dates.</p>}<small>Uses retained crossing date, or first observed date where crossing is unknown.</small></>}</section>
      <p className="achievement-note">All dates use Asia/Kolkata. Historical dates are shown only when retained evidence supports them. Records are permanent; current totals can decrease. Forecasts are explicitly labeled estimates; milestone dates are never fabricated.</p>
    </>}
    {admin&&<AchievementAdminSettings onChange={()=>{setSelected(null);setRevision(value=>value+1);}}/>}
    {celebrating&&<AchievementCelebrationDialog key={celebrating.record.id} record={celebrating.record} title={celebrating.title} scope={celebrating.scope} busy={acknowledging} error={refreshError} onDismiss={async()=>{if(await acknowledge([celebrating.record.id]))setCelebrating(null);}}/>}
    <dialog ref={detailDialog} className="achievement-detail-dialog" aria-labelledby="achievement-detail-title" onClose={()=>setSelected(null)} onCancel={()=>setSelected(null)}>{selected&&<><header><h2 id="achievement-detail-title">Achievement details</h2><ModalCloseButton onClick={()=>setSelected(null)}/></header><div className="achievement-detail-body"><div className="achievement-detail-highlight achievement-detail-tier" data-tier={achievementTier(selected.threshold)}><AchievementBadge value={selected.threshold}/><div><small className="achievement-detail-tier-label">{achievementTierLabel(selected.threshold)} Achievement</small><strong className="achievement-detail-threshold">{fmt(selected.threshold)}</strong><h3>{labels[selected.metric]??selected.metric}</h3><small className="achievement-detail-record"><ShieldCheckIcon size={13}/>{selected.historical?"Historical":"Unlocked"} · Record #{selected.id}</small></div></div><dl><div><dt>Measured total</dt><dd data-tone="blue">{fmt(selected.measured_value)}</dd></div><div><dt>First observed</dt><dd data-tone="green">{day(selected.observed_at)}</dd></div><div><dt>Retained crossing date</dt><dd data-tone={selected.achieved_date?undefined:"gray"}>{day(selected.achieved_date)}</dd></div><div><dt>Tracking start</dt><dd data-tone={selected.tracking_start?undefined:"gray"}>{day(selected.tracking_start)}</dd></div><div className="achievement-detail-elapsed"><dt>Elapsed calendar days</dt><dd data-tone={selected.elapsed_days===null?"gray":undefined}>{fmt(selected.elapsed_days)}</dd></div></dl><div className="achievement-detail-evidence"><strong><ShieldCheckIcon size={15}/> Measurement evidence</strong><p>{selected.evidence}</p></div>{certificateError?.id===selected.id&&<p role="alert" className="admin-error">{certificateError.message}</p>}</div><footer><button type="button" className="admin-primary-button achievement-certificate-download" disabled={certificateBusy} aria-busy={certificateBusy} onClick={()=>void saveCertificate()}>{certificateBusy?<RefreshGlyph size={16} spinning/>:<DownloadIcon size={16}/>}<span>{certificateBusy?"Preparing certificate…":"Download certificate"}</span></button></footer></>}</dialog>
  </div>;
}
