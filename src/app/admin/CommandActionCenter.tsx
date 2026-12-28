"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { runContentAudit, auditSummary, loadAdsenseReport, downloadAdsenseReport, type AuditSummary } from "@/lib/admin-audit-actions";
import {
  PlusIcon, FileTextIcon, GridIcon, TagIcon,
  GlobeIcon, ClipboardIcon, SearchIcon, WalletIcon, MailIcon,
  MessagesIcon, QuestionMarkCircleIcon, ReportIcon, UsersIcon,
  StocksIcon, AnalyticsIcon, BadgeIcon, ServerIcon, ChevronRightIcon, RefreshIcon, DownloadIcon,
} from "shivanya-ui";
import { ImportPostButton } from "@/components/admin/PostTransfer";
import { ExportManagerButton } from "@/components/admin/ExportManager";
import type { AdminNotificationCounts } from "@/components/admin/AdminNotificationCount";
import { CommandNumber } from "./CommandNumber";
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

const actionGroups: { label: string; items: ActionLink[] }[] = [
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

export function CommandActionCenter({ counts, onAuditComplete }: { counts: AdminNotificationCounts; onAuditComplete:(audit:AuditSummary)=>void }) {
  const controller=useRef<AbortController|null>(null);
  const [busy,setBusy]=useState<"audit"|"report"|null>(null);
  const [message,setMessage]=useState("");
  const [failed,setFailed]=useState(false);
  useEffect(()=>()=>controller.current?.abort(),[]);
  async function run(kind:"audit"|"report"){
    if(controller.current)return;
    const current=new AbortController();
    controller.current=current;setBusy(kind);setFailed(false);setMessage("");
    try{
      if(kind==="audit"){
        const report=await runContentAudit(current.signal);
        if(current.signal.aborted)return;
        onAuditComplete(auditSummary(report));
        setMessage("Audit completed · "+report.compared_published_posts.toLocaleString("en-IN")+" posts reviewed.");
      }else{
        const report=await loadAdsenseReport(current.signal);
        if(current.signal.aborted)return;
        downloadAdsenseReport(report);
        setMessage("Full AdSense JSON report download started.");
      }
    }catch(error){
      if(!current.signal.aborted){setFailed(true);setMessage(error instanceof Error?error.message:"Request failed. Please retry.");}
    }finally{
      if(controller.current===current){controller.current=null;if(!current.signal.aborted)setBusy(null);}
    }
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
      <ExportManagerButton/>
      <ImportPostButton/>
      <button type="button" className="command-audit-trigger" disabled={busy!==null} aria-busy={busy==="audit"} aria-label={busy==="audit"?"Auditing published posts":"Refresh Content Audit"} onClick={()=>void run("audit")}><span className="command-audit-spin" data-spinning={busy==="audit"}><RefreshIcon size={14} decorative/></span><span>Refresh Content Audit</span></button>
      <button type="button" className="command-report-trigger" disabled={busy!==null} aria-busy={busy==="report"} onClick={()=>void run("report")}><DownloadIcon size={14}/><span>AdSense Report JSON</span></button>
    </div>
    {(busy||message)&&<div className="command-audit-status" role={failed?"alert":"status"} data-error={failed}>{busy==="audit"?<>Auditing published posts…<span className="command-audit-progress" aria-hidden="true"/></>:busy==="report"?"Preparing full report…":message}</div>}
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
