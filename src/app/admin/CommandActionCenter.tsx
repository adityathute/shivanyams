"use client";

import Link from "next/link";
import { prepareFullExport, FULL_EXPORT_STEPS, type FullExportProgress } from "./full-export";
import { useProgressMotion } from "./use-progress-motion";
import { readReadyExport, rememberReadyExport, clearReadyExport, onceDownload, requestZipDownload } from "./ready-full-export";
import { useEffect, useRef, useState } from "react";
import { runContentAudit, auditSummary, loadAdsenseReport, downloadAdsenseReport, downloadJsonReport, auditWorkPercent, type AuditSummary, type AuditProgress } from "@/lib/admin-audit-actions";
import {
  PlusIcon, FileTextIcon, GridIcon, TagIcon,
  GlobeIcon, ClipboardIcon, SearchIcon, WalletIcon, MailIcon,
  MessagesIcon, QuestionMarkCircleIcon, ReportIcon, UsersIcon,
  StocksIcon, AnalyticsIcon, BadgeIcon, ServerIcon, ChevronRightIcon, DownloadIcon, CheckCircleIcon, CloseIcon,
} from "shivanya-ui";
import { ImportPostButton } from "@/components/admin/PostTransfer";
import { ExportManagerButton } from "@/components/admin/ExportManager";
import type { AdminNotificationCounts } from "@/components/admin/AdminNotificationCount";
import { CommandNumber } from "./CommandNumber";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
import { fetchStatisticsV2 } from "./statistics/statistics-api";
import type { CommandSummary } from "./AdminKpiRow";
import { recordHref, statisticsExplorerHref, statisticsHref } from "./statistics/statistics-navigation";
import "./command-action-center.css";

type ActionLink = {
  label: string;
  href: string;
  icon: typeof FileTextIcon;
  tone: "blue" | "green" | "purple" | "teal" | "amber" | "red" | "indigo" | "gold" | "slate";
  count?: keyof AdminNotificationCounts;
  pendingFilter?: string;
};

export const actionGroups: { label: string; items: ActionLink[] }[] = [
  { label: "Content management", items: [
    { label: "Add new post", href: "/admin/add-post", icon: PlusIcon, tone: "green" },
    { label: "Manage posts", href: "/admin/posts", icon: FileTextIcon, tone: "blue" },
    { label: "Content Hub", href: "/admin/notifications", icon: GridIcon, tone: "purple", count: "content" },
    { label: "Manage tags", href: "/admin/tags", icon: TagIcon, tone: "teal" },
  ] },
  { label: "SEO & Quality", items: [
    { label: "SEO overview", href: "/admin/seo", icon: GlobeIcon, tone: "blue" },
    { label: "Content audit", href: "/admin/seo/content-audit", icon: ClipboardIcon, tone: "amber" },
    { label: "SEO review", href: "/admin/seo/review", icon: SearchIcon, tone: "purple", count: "seo" },
    { label: "AdSense readiness", href: "/admin/seo/adsense-readiness", icon: WalletIcon, tone: "green" },
  ] },
  { label: "Community management", items: [
    { label: "Contact messages", href: "/admin/contact-messages", icon: MailIcon, tone: "blue", count: "contact", pendingFilter: "new" },
    { label: "Comments", href: "/admin/comments", icon: MessagesIcon, tone: "teal", count: "comments", pendingFilter: "pending" },
    { label: "Questions", href: "/admin/questions", icon: QuestionMarkCircleIcon, tone: "amber", count: "questions", pendingFilter: "unanswered" },
    { label: "Reports", href: "/admin/reports", icon: ReportIcon, tone: "red", count: "reports", pendingFilter: "open" },
  ] },
  { label: "Staff management", items: [
    { label: "Manage staff & roles", href: "/admin/staff", icon: UsersIcon, tone: "indigo" },
    { label: "Staff reviews", href: "/admin/staff/review", icon: ClipboardIcon, tone: "amber", count: "staff" },
    { label: "Staff statistics", href: "/admin/staff/statistics", icon: StocksIcon, tone: "teal" },
  ] },
  { label: "Analytics & System", items: [
    { label: "Website statistics", href: statisticsHref("overview", "30"), icon: StocksIcon, tone: "blue" },
    { label: "Analytics Explorer", href: statisticsExplorerHref("website", "30"), icon: AnalyticsIcon, tone: "purple" },
    { label: "Registered accounts", href: recordHref("auth-accounts", "all"), icon: UsersIcon, tone: "teal" },
    { label: "Achievements", href: "/admin/achievements", icon: BadgeIcon, tone: "gold", count: "achievements" },
    { label: "VPS Health", href: "/admin/vps-health", icon: ServerIcon, tone: "slate" },
  ] },
];

// Keep the original queue total definition; unread achievements are separate.
const pendingKeys = ["content", "seo", "staff", "contact", "comments", "questions", "reports"] as const;
const validCount = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

export function CommandActionCenter({ account, counts, summary, onAuditComplete }: { account:string; counts: AdminNotificationCounts; summary:CommandSummary|null; onAuditComplete:(audit:AuditSummary)=>void }) {
  const controller=useRef<AbortController|null>(null);
  const [busy,setBusy]=useState<"audit"|"report"|"stats"|"all"|null>(null);
  const [progress,setProgress]=useState<AuditProgress|null>(null);
  const [bundleProgress,setBundleProgress]=useState<FullExportProgress|null>(null);
  const [bundleUrl,setBundleUrl]=useState<string|null>(null);
  const urlRef=useRef<string|null>(null);

  const [message,setMessage]=useState("");
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const cancel=()=>controller.current?.abort();
    const restore=()=>{if(controller.current?.signal.aborted){controller.current=null;setBusy(null);setProgress(null);setBundleProgress(null);setMessage("");}};
    window.addEventListener("pagehide",cancel);
    window.addEventListener("pageshow",restore);
    const restoreTimer=window.setTimeout(()=>{
      const blob=readReadyExport(account);
      if(blob){
        const url=URL.createObjectURL(blob);urlRef.current=url;setBundleUrl(url);
        setBundleProgress({stage:FULL_EXPORT_STEPS.length,fraction:1,overall:100,detail:"ZIP ready"});
        setMessage("Previous export ready for manual download.");
      }
    },0);
    return ()=>{
      window.clearTimeout(restoreTimer);
      window.removeEventListener("pagehide",cancel);
      window.removeEventListener("pageshow",restore);
      cancel();controller.current=null;
      if(urlRef.current){URL.revokeObjectURL(urlRef.current);urlRef.current=null;}
    };
  },[account]);
  const autoDismiss=Boolean(message&&!busy&&!failed&&!bundleProgress&&progress?.phase!=="complete");
  useEffect(()=>{
    if(!autoDismiss)return;
    const timer=window.setTimeout(()=>setMessage(""),5200);
    return ()=>window.clearTimeout(timer);
  },[autoDismiss,message]);
  function dismissStatus(){
    if(busy)return;
    clearReadyExport();
    setMessage("");setFailed(false);setProgress(null);setBundleProgress(null);setBundleUrl(null);
    if(urlRef.current){URL.revokeObjectURL(urlRef.current);urlRef.current=null;}
  }
  async function run(kind:"audit"|"report"|"stats"|"all"){
    if(controller.current)return;
    const current=new AbortController();
    const automaticDownload=onceDownload(()=>{if(urlRef.current)requestZipDownload(urlRef.current);});
    if(kind==="all")clearReadyExport();
    controller.current=current;setBusy(kind);setFailed(false);setMessage("");setProgress(null);setBundleProgress(null);setBundleUrl(null);if(urlRef.current){URL.revokeObjectURL(urlRef.current);urlRef.current=null;}
    try{
      if(kind==="all"){
        const blob=await prepareFullExport({signal:current.signal,onAudit:onAuditComplete,onScan:setProgress,onProgress:setBundleProgress});
        current.signal.throwIfAborted();
        if(controller.current!==current)return;
        rememberReadyExport(account,blob);
        const url=URL.createObjectURL(blob);urlRef.current=url;setBundleUrl(url);
        // Only the original explicit run may initiate one automatic download.
        const sent=document.visibilityState==="visible"&&automaticDownload();
        setMessage(sent?"Full export download started.":"Full export ready for manual download.");
      }else if(kind==="audit"){
        const report=await runContentAudit(current.signal,value=>{if(!current.signal.aborted)setProgress(value);});
        if(current.signal.aborted)return;
        onAuditComplete(auditSummary(report));
        setMessage("Audit completed · "+report.compared_published_posts.toLocaleString("en-IN")+" posts reviewed.");
      }else if(kind==="report"){
        const report=await loadAdsenseReport(current.signal);
        if(current.signal.aborted)return;
        downloadAdsenseReport(report);
        setMessage("Full AdSense JSON report download started.");
      }else{
        const report=await fetchStatisticsV2("all",current.signal);
        if(current.signal.aborted)return;
        downloadJsonReport({exported_at:new Date().toISOString(),scope:"All-time website statistics and saved dashboard summary",limitations:"Aggregates and API-limited rankings; not individual visitor records or unconnected revenue data.",statistics:report,command_center:summary},"shivanyams-statistics");
        setMessage("Statistics JSON report download started.");
      }
    }catch(error){
      if(!current.signal.aborted){setProgress(null);setFailed(true);setMessage(error instanceof Error?error.message:"Request failed. Please retry.");}
    }finally{
      if(controller.current===current){controller.current=null;setBusy(null);if(current.signal.aborted){setProgress(null);setBundleProgress(null);setMessage("");}}
    }
  }
  function downloadAll(){
    if(controller.current)return;
    if(urlRef.current){requestZipDownload(urlRef.current);return;}
    const blob=readReadyExport(account);
    if(!blob){void run("all");return;}
    const url=URL.createObjectURL(blob);urlRef.current=url;setBundleUrl(url);
    setFailed(false);setProgress(null);
    setBundleProgress({stage:FULL_EXPORT_STEPS.length,fraction:1,overall:100,detail:"ZIP ready"});
    setMessage("Previous export ready for manual download.");
    requestZipDownload(url);
  }
  const total = pendingKeys.every(key => validCount(counts[key]))
    ? pendingKeys.reduce((sum, key) => sum + counts[key]!, 0)
    : null;

  return <section className="command-center-card command-action-center" id="command-actions" aria-labelledby="command-action-title">
    <div className="command-center-heading command-action-heading">
      <div><h2 id="command-action-title">Action center</h2><p>Administration &amp; management</p></div>
      <div className="command-action-total" title="Pending queue items, not unique posts. Excludes unread achievements.">
        <strong className="command-center-number">{total === null ? "—" : <CommandNumber value={total}/>}</strong>
      </div>
    </div>
    <div className="command-action-primary">
      <ExportManagerButton disabled={busy!==null}/>
      <ImportPostButton disabled={busy!==null}/>
      <button type="button" className="command-bundle-trigger" disabled={busy!==null} aria-busy={busy==="all"} title={bundleUrl?"Download prepared ZIP manually":"Download all published posts, schemas and reports in one ZIP"} onClick={downloadAll}><DownloadIcon size={14}/><span>Download All</span></button>
      <button type="button" className="command-audit-trigger" disabled={busy!==null} aria-busy={busy==="audit"} aria-label="Refresh Content Audit" title="Refresh Content Audit" onClick={()=>void run("audit")}><RefreshGlyph size={14} spinning={busy==="audit"}/><span>Refresh Audit</span></button>
      <button type="button" className="command-report-trigger" disabled={busy!==null} aria-busy={busy==="report"} title="Download full AdSense Readiness JSON" onClick={()=>void run("report")}><DownloadIcon size={14}/><span>AdSense JSON</span></button>
      <button type="button" className="command-stats-trigger" disabled={busy!==null} aria-busy={busy==="stats"} title="Download full statistics report JSON" onClick={()=>void run("stats")}><DownloadIcon size={14}/><span>Stats Report</span></button>
    </div>
    {(busy||message)&&<div className="command-audit-status">
      {bundleProgress?<FullExportPanel progress={bundleProgress} scan={progress} failed={failed} message={message} url={bundleUrl} onNewExport={()=>void run("all")} onDismiss={!busy?dismissStatus:undefined}/>:busy==="audit"||progress?.phase==="complete"?<AuditProgressPanel progress={progress} running={busy==="audit"} onDismiss={!busy?dismissStatus:undefined}/>:<ActionNotice tone={failed?"error":busy?"processing":"success"} title={failed?"Unable to complete action":busy?"Preparing report":"Download started"} message={busy==="report"?"Preparing full AdSense JSON report…":busy==="stats"?"Preparing statistics JSON report…":message} autoDismiss={autoDismiss} onDismiss={!busy?dismissStatus:undefined}/>}
    </div>}
    <div className="command-action-groups">
      {actionGroups.map(group => <div key={group.label} className="command-action-group">
        <h3>{group.label}</h3>
        <div className="command-action-rows">
          {group.items.map(item => {
            const count = item.count ? counts[item.count] : undefined;
            const pending = validCount(count) && count > 0;
            const href = item.pendingFilter && pending ? item.href + "?status=" + item.pendingFilter : item.href;
            const Icon = item.icon;
            return <Link key={item.label} href={href} prefetch={false} className="command-action-link" data-tone={item.tone} title={item.label}>
              <span className="command-action-icon" aria-hidden="true"><Icon size={16}/></span>
              <span className="command-action-label">{item.label}</span>
              {item.count && <strong className="command-action-count" data-pending={pending} aria-label={validCount(count) ? String(count) + (item.count === "achievements" ? " unread" : " pending") : "Count unavailable"}>{validCount(count) ? <CommandNumber value={count}/> : "—"}</strong>}
              <span className="command-action-arrow" aria-hidden="true"><ChevronRightIcon size={14}/></span>
            </Link>;
          })}
        </div>
      </div>)}
    </div>
  </section>;
}

type NoticeTone="success"|"processing"|"error"|"audit";
function NoticeIcon({tone}:{tone:NoticeTone}){
  return <span className="command-notice-icon" aria-hidden="true">{(tone==="processing"||tone==="audit")?<RefreshGlyph size={16} spinning/>:tone==="success"?<CheckCircleIcon size={18}/>:<ReportIcon size={18}/>}</span>;
}
function NoticeClose({onDismiss}:{onDismiss:()=>void}){
  return <button type="button" className="command-notice-close" aria-label="Dismiss notification" title="Dismiss notification" onClick={onDismiss}><CloseIcon size={16}/></button>;
}
function ActionNotice({tone,title,message,autoDismiss=false,onDismiss}:{tone:NoticeTone;title:string;message:string;autoDismiss?:boolean;onDismiss?:()=>void}){
  return <div className="command-action-notice" data-tone={tone} data-auto-dismiss={autoDismiss} role={tone==="error"?"alert":"status"}>
    <NoticeIcon tone={tone}/><div className="command-notice-copy"><strong>{title}</strong><span>{message}</span></div>
    {onDismiss&&<NoticeClose onDismiss={onDismiss}/>}
  </div>;
}
function ProgressValue({value,decimals=0,suffix=""}:{value:number|null;decimals?:number;suffix?:string}){
  return <>{value===null?"—"+suffix:value.toLocaleString("en-IN",{minimumFractionDigits:decimals,maximumFractionDigits:decimals})+suffix}</>;
}

function ProgressTrack({target,display,running,label}:{target:number|null;display:number|null;running:boolean;label:string}){
  return <div className="command-audit-track" data-running={running} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={target??undefined}>
    {target===null?<span className="command-audit-indeterminate"/>:<span className="command-audit-fill" style={{width:(display??0)+"%"}}/>}
    {running&&target!==null&&<span className="command-progress-heartbeat" aria-hidden="true"/>}
  </div>;
}

function AuditProgressPanel({progress,running,onDismiss,inBundle=false}:{progress:AuditProgress|null;running:boolean;onDismiss?:()=>void;inBundle?:boolean}){
  const total=progress?.total??null,processed=progress?.processed??0;
  const complete=progress?.phase==="complete"&&!running;
  const measured=auditWorkPercent(progress);
  const percentage=measured===null?null:complete?100:Math.min(99,measured);
  const shown=useProgressMotion(percentage,complete);
  const scanned=useProgressMotion(total===null?null:processed,complete);
  const shownCount=scanned===null?null:Math.min(processed,Math.floor(scanned));
  const label=complete?"Audit completed":progress?.phase==="comparing"?"Comparing post fingerprints…":progress?.phase==="finalizing"?"Finalizing audit rows…":progress?.phase==="saving"||progress?.phase==="complete"?"Saving audit report…":progress?.phase==="failed"?"Audit request finishing…":total===null?"Preparing published catalogue…":"Scanning published posts…";
  const tone=complete?"success":inBundle?"processing":"audit";
  return <div className="command-audit-detail command-progress-notice" data-tone={tone} data-complete={complete}>
    <div className="command-audit-detail-heading"><NoticeIcon tone={tone}/><strong>{label}</strong><strong className="command-progress-percent"><ProgressValue value={shown} decimals={1} suffix="%"/></strong>{onDismiss&&<NoticeClose onDismiss={onDismiss}/>}</div>
    <ProgressTrack target={percentage} display={shown} running={running} label="Weighted audit work completed"/>
    <div className="command-audit-counts">{[["Scanned",shownCount],["Remaining",total===null||shownCount===null?null:Math.max(0,total-shownCount)],["Total posts",total]].map(([name,value])=><div key={String(name)}><small>{name}</small><strong><ProgressValue value={typeof value==="number"?value:null}/></strong></div>)}</div>
    {running&&<AuditElapsed/>}
    {running&&progress?.phase==="comparing"&&progress.phase_total!=null&&<small>{progress.phase_processed??0} / {progress.phase_total} comparison units checked</small>}
    {complete&&<small role="status">{processed.toLocaleString("en-IN")} posts successfully audited.</small>}
    {running&&total!==null&&processed===total&&<small>Post scan complete; finishing comparison and saving.</small>}
  </div>;
}

function AuditElapsed(){
  const [start]=useState(()=>Date.now());
  const [seconds,setSeconds]=useState(0);
  useEffect(()=>{const id=window.setInterval(()=>setSeconds(Math.floor((Date.now()-start)/1000)),1000);return()=>window.clearInterval(id);},[start]);
  return <small>Processing · {Math.floor(seconds/60)}m {seconds%60}s · waiting for verified updates</small>;
}

function FullExportPanel({progress,scan,failed,message,url,onDismiss,onNewExport}:{progress:FullExportProgress;scan:AuditProgress|null;failed:boolean;message:string;url:string|null;onDismiss?:()=>void;onNewExport:()=>void}){
  const done=!failed&&progress.stage===FULL_EXPORT_STEPS.length&&!!url;
  const percent=done?100:Math.min(99.9,progress.overall);
  const shown=useProgressMotion(percent,done||failed);
  const tone=failed?"error":done?"success":"processing";
  return <div className="command-audit-detail command-full-export command-progress-notice" data-tone={tone} data-complete={done}>
    <div className="command-audit-detail-heading"><NoticeIcon tone={tone}/><strong>{failed?"Export failed":done?"Full export completed":"Preparing full export…"}</strong><strong className="command-progress-percent"><ProgressValue value={shown} decimals={1} suffix="%"/></strong>{onDismiss&&<NoticeClose onDismiss={onDismiss}/>}</div>
    <ProgressTrack target={percent} display={shown} running={!done&&!failed} label="Overall export progress"/>
    {FULL_EXPORT_STEPS.map((label,i)=>{
      const complete=i<progress.stage,active=i===progress.stage&&!failed&&!done;
      return <div className="command-export-step" key={label} data-active={active} data-complete={complete}>
        <div className="command-export-step-label"><span>{complete?"✓":active?<RefreshGlyph size={14} spinning/>:"○"}</span><strong>{label}</strong><small>{complete?"Done":active?progress.fraction===null?"Working…":<StepPercent value={progress.fraction*100}/>:"Pending"}</small></div>
        {active&&<><small>{progress.detail}</small><StepTrack fraction={progress.fraction}/>{i===0&&<AuditProgressPanel progress={scan} running inBundle/>}</>}
      </div>;
    })}
    {failed&&<p role="alert">{message}</p>}
    {!done&&!failed&&<AuditElapsed/>}
    {done&&<><small role="status">{message||"Full export ready for manual download."}</small><button type="button" className="admin-secondary-button" onClick={()=>requestZipDownload(url!)}>Download ZIP again</button><button type="button" className="admin-secondary-button" onClick={onNewExport}>Prepare new export</button></>}
  </div>;
}

function StepPercent({value}:{value:number}){
  return <ProgressValue value={useProgressMotion(value)} decimals={1} suffix="%"/>;
}
function StepTrack({fraction}:{fraction:number|null}){
  const target=fraction===null?null:fraction*100;
  const shown=useProgressMotion(target);
  return <ProgressTrack target={target} display={shown} running label="Current export stage"/>;
}
