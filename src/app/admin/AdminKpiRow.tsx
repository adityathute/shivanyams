/* File Location: shivanyams/src/app/admin/AdminKpiRow.tsx
 * References: shivanya-sdk (sdk-dev, UI 1.2.0), shivanya-auth (auth-dev), read-only.
 * Cleanup Status: Not Reviewed; app-local KPI layout, SDK icons and AnimatedNumber reused.
 */
"use client";

import Link from "next/link";
import { statisticsExplorerHref, statisticsHref, commandMetricLinks, auditPriorityHref } from "./statistics/statistics-navigation";
import type { ReactNode } from "react";
import { ResponsiveNumber } from "@/components/admin/ResponsiveNumber";
import { EyeIcon, UsersIcon, TrendingUpIcon, LayersIcon, ShieldCheckIcon, SearchIcon, ServerIcon, WalletIcon } from "shivanya-ui";
import { AnimatedNumber } from "@/components/admin/AnimatedNumber";

type Audience = { checked_at: string; visitors: number; previous_visitors: number; returning_percent: number | null; subscribers: number; registered_users: number | null; registered_checked_at: string | null };
type Search = { clicks: number | null; impressions: number | null; ctr: number | null; position: number | null; start: string | null; end: string | null; checked_at: string | null };
type VpsHealth = { checked_at: string; status: "Healthy" | "Warning" | "Critical" | "Stale"; cpu_percent: number; ram_percent: number; disk_percent: number; uptime_seconds: number; api_status: "healthy" | "unreachable"; database_status: "healthy" | "unhealthy" | "starting" | "unknown"; api_ms: number | null };
export type CommandSummary = {
  checked_at: string;
  inventory: { total: number; published: number; drafts: number; pending?: number; edited?: number };
  periods: Record<"today" | "yesterday" | "7" | "30", { views: number; visitors: number }>;
  daily: { day: string; views: number }[];
  active_last_5_minutes: number;
  audit: { checked_at: string | null; version: string | number; compared: number; priorities: Record<string, number> } | null;
  post_views_today?: number;
  yesterday_same_time?: { views: number; visitors: number };
  audience?: Audience;
  google_search?: Search | null;
  google_coverage?: { indexed: number; not_indexed: number; report_date: string; retrieved_at: string; property: string } | null;
  vps_health?: VpsHealth | null;
};

type Detail = { label: string; href?: string; value: number | string | null | undefined; tone?: "good" | "warning" | "poor"; title?: string };
type Card = { label: string; value?: number | string | null; icon: typeof EyeIcon; href?: string; sub: ReactNode; details: Detail[]; note: string; updated?: string | null; delta?: number | null; deltaTitle?: string; percent?: number | null; tone?: Detail["tone"]; extra?: string };
const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
const display = (n: Detail["value"]) => typeof n === "string" ? n : finite(n) ? n.toLocaleString("en-IN", { maximumFractionDigits: 1 }) : "—";
const pct = (n: number | null | undefined) => finite(n) ? display(n) + "%" : "—";
const time = (stamp?: string | null) => stamp && Number.isFinite(Date.parse(stamp)) ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date(stamp)) + " IST" : "Not available";
const old = (stamp?: string | null, age = 120000) => !stamp || !Number.isFinite(Date.parse(stamp)) || Date.now() - Date.parse(stamp) > age;
const change = (current: number | undefined, previous: number | undefined) => finite(current) && finite(previous) && previous > 0 ? (current - previous) / previous * 100 : null;

function KpiCard({ card, loading, stale }: { card: Card; loading: boolean; stale: boolean }) {
  const classes = "command-center-card command-center-metric";
  const primary = <>
    <div className="command-kpi-top"><span>{card.label}</span><span className="command-center-metric-icon"><card.icon size={19}/></span></div>
    <div className="command-kpi-value">
        <strong className="command-center-number" data-tone={card.tone}>{loading ? <span className="command-kpi-placeholder"/> : finite(card.value) && Number.isSafeInteger(card.value) ? <AnimatedNumber value={card.value} fromCurrent/> : finite(card.value) ? <ResponsiveNumber value={card.value}/> : display(card.value)}</strong>
        {!loading && card.delta != null && <small data-tone={card.delta < 0 ? "poor" : card.delta > 0 ? "good" : undefined} title={card.deltaTitle ?? "Compared with the previous seven-day window"}>{card.delta > 0 ? "+" : ""}{card.delta.toLocaleString("en-IN", { maximumFractionDigits: 1 })}%</small>}
        {!loading && card.percent != null && <small data-tone="good" title="Share of audited posts without scoring flags">{pct(card.percent)}</small>}
    </div>
  </>;
  const title = card.note + (card.updated ? " · Updated " + time(card.updated) : "");
  return <section className={classes} title={title}>
    {card.href ? <Link href={card.href} prefetch={false} className="command-kpi-primary" aria-label={"Open " + card.label}>{primary}</Link> : <div className="command-kpi-primary">{primary}</div>}
    <small className="command-kpi-sub">{card.sub}</small>
    <div className="command-kpi-details" data-single={card.details.length === 1}>{card.details.map(item => {
      const body = <><small>{item.label}</small><strong data-tone={item.tone}>{loading ? <span className="command-kpi-placeholder"/> : finite(item.value) ? <ResponsiveNumber value={item.value}/> : display(item.value)}</strong></>;
      const canOpen = !loading && item.href && (finite(item.value) || (typeof item.value === "string" && item.value !== "—"));
      return canOpen ? <Link key={item.label} href={item.href!} prefetch={false} className="command-kpi-detail-link" title={item.title ?? "Open " + item.label}>{body}</Link> : <div key={item.label} title={item.title ?? item.label}>{body}</div>;
    })}</div>
    <small className="command-kpi-extra" title={card.extra}>{card.extra ?? "\u00a0"}</small>
    <small className="command-kpi-freshness" data-tone={stale ? "warning" : undefined}>{loading ? "Loading…" : stale ? "Saved · " + time(card.updated) : card.updated ? time(card.updated) : "No snapshot"}</small>
  </section>;
}

export default function AdminKpiRow({ summary, refreshing, error }: { summary: CommandSummary | null; refreshing: boolean; error: boolean }) {
  const a = summary?.audience, audit = summary?.audit, search = summary?.google_search, vps = summary?.vps_health, coverage = summary?.google_coverage;
  const vpsStale = !!vps && (vps.status === "Stale" || old(vps.checked_at, 180000));
  const uptime = vps ? Math.floor(vps.uptime_seconds / 86400) + "d " + Math.floor(vps.uptime_seconds % 86400 / 3600) + "h" : "—";
  const usageTone = (n: number | undefined): Detail["tone"] => n == null ? undefined : n >= 95 ? "poor" : n >= 80 ? "warning" : "good";
  const priorities = audit ? ["No flags", "Review", "High"].map(key => audit.priorities[key] ?? 0) : [];
  const validAudit = !!audit && finite(audit.compared) && audit.compared > 0 && priorities.every(finite) && priorities.reduce((sum, n) => sum + n, 0) === audit.compared;
  const noFlagsPercent = validAudit && audit ? priorities[0] / audit.compared * 100 : undefined;
  const links = commandMetricLinks(summary?.checked_at);
  const cards: Card[] = [
    { label:"Website views today", value:summary?.periods.today.views, icon:EyeIcon, href:statisticsExplorerHref("website", "today", summary?.checked_at), sub:summary ? <Link href={links.yesterdayViews} prefetch={false} className="command-kpi-sub-link">Yesterday · <ResponsiveNumber value={summary.periods.yesterday.views}/></Link> : "Yesterday · —", delta:change(summary?.periods.today.views,summary?.yesterday_same_time?.views), deltaTitle:"Compared with yesterday at the same IST time", details:[{label:"Post views",value:summary?.post_views_today,href:links.postViews},{label:"Last 7 days",value:summary?.periods["7"].views,href:links.weekViews,title:"Website views, rolling seven days"}], extra:"Growth vs yesterday · same time", updated:summary?.checked_at, note:"Public website and post events are separate. Yesterday is the full day; growth compares equal elapsed IST windows. A zero comparison baseline has no percentage." },
    { label:"Visitors today", value:summary?.periods.today.visitors, icon:UsersIcon, href:statisticsExplorerHref("visitors", "today", summary?.checked_at), sub:summary ? <Link href={links.yesterdayVisitors} prefetch={false} className="command-kpi-sub-link">Yesterday · <ResponsiveNumber value={summary.periods.yesterday.visitors}/></Link> : "Yesterday · —", delta:change(summary?.periods.today.visitors,summary?.yesterday_same_time?.visitors), deltaTitle:"Compared with yesterday at the same IST time", details:[{label:"Active · 5 min",value:summary?.active_last_5_minutes,href:links.activeVisitors,tone:"good"},{label:"Last 7 days",value:summary?.periods["7"].visitors,href:links.weekVisitors,title:"Resolved unique website visitors, rolling seven days"}], extra:"Growth vs yesterday · same time", updated:summary?.checked_at, note:"Resolved unique public website visitors; active means recorded activity, not online presence. Yesterday is the full day; growth compares equal elapsed IST windows. A zero baseline has no percentage." },
    { label:"Audience growth", value:a?.visitors, delta:change(a?.visitors,a?.previous_visitors), icon:TrendingUpIcon, href:statisticsHref("retention", "7"), sub:"Visitors · Last 7 days", details:[{label:"Accounts",value:a?.registered_users,href:links.accounts,title:"Saved Auth account total · "+time(a?.registered_checked_at)},{label:"Subscribers",value:a?.subscribers,href:links.subscribers},{label:"Returning",value:pct(a?.returning_percent),href:statisticsHref("retention", "7"),title:"Share also seen in the preceding seven-day window"}], updated:a?.checked_at, note:"Seven-day visitor growth vs preceding seven days; accounts use the saved Auth aggregate, not website visitor identities." },
    { label:"Published posts", value:summary?.inventory.published, icon:LayersIcon, href:"/admin/posts?scope=all&status=published&active=active", sub:"Active published · All categories", details:[{label:"Drafts",value:summary?.inventory.drafts,title:"Combined Admin and Staff drafts; matching combined records are not yet available."},{label:"Pending",value:summary?.inventory.pending,tone:"warning",title:"Combined Admin and Staff review records; matching combined records are not yet available."},{label:"Edited",value:summary?.inventory.edited,title:"Distinct active published posts with open Admin versions or Staff proposals; matching combined records are not yet available."}], updated:summary?.checked_at, note:"All admin and staff new-post drafts including changes requested; pending review records; distinct published posts with open edit versions or proposals. Pending and Edited can overlap." },
    { label:"Content health", value:audit?.compared, percent:noFlagsPercent, icon:ShieldCheckIcon, href:"/admin/seo/content-audit", sub:"Posts in saved audit", details:[{label:"No flags",value:audit?priorities[0]:null,href:auditPriorityHref("No flags"),tone:"good"},{label:"Review",value:audit?priorities[1]:null,href:auditPriorityHref("Review"),tone:"warning"},{label:"High",value:audit?priorities[2]:null,href:auditPriorityHref("High"),tone:"poor"}], updated:audit?.checked_at, note:"Saved internal audit, not a Google quality score. No new audit is run." },
    { label:"Google Search", value:search?.clicks, icon:SearchIcon, href:search?links.search:links.indexing, sub:coverage?(search?"30d clicks · Manual index":"Manual indexing report"):(search?"Clicks · Finalized 30 days":"Refresh in SEO overview"),extra:"CTR "+pct(search?.ctr==null?null:search.ctr*100)+" · Pos. "+display(search?.position), details:[{label:"Impressions",value:search?.impressions,href:links.search},{label:"Indexed",value:coverage?.indexed,href:links.indexing,title:coverage?"Manual GSC report · "+coverage.report_date:"No saved sitewide indexing report"},{label:"Not indexed",value:coverage?.not_indexed,href:links.indexing,title:coverage?"Manual GSC report · "+coverage.report_date:"No saved sitewide indexing report"}], updated:search?.checked_at??coverage?.retrieved_at, note:"Finalized report "+(search?.start??"—")+" to "+(search?.end??"—")+" Pacific time · CTR "+pct(search?.ctr==null?null:search.ctr*100)+" · Avg position "+display(search?.position)+". Indexing counts: "+(coverage?"manual all-known-pages report for "+coverage.property+" · "+coverage.report_date:"no saved report")+". Not indexed includes legitimate exclusions. Open SEO overview to update." },
    { label:"VPS Health", value:vpsStale?"Stale":vps?.status, tone:vpsStale?"warning":vps?.status==="Healthy"?"good":vps?.status==="Critical"?"poor":vps?.status==="Warning"?"warning":undefined, icon:ServerIcon, sub:"Uptime · "+uptime+(vps?"":" · Not connected"), extra:vps?"DB "+vps.database_status+" · API "+(vps.api_status==="unreachable"?"unreachable":display(vps.api_ms)+"ms"):"DB — · API —", details:[{label:"CPU",value:pct(vps?.cpu_percent),tone:vpsStale?undefined:usageTone(vps?.cpu_percent)},{label:"RAM",value:pct(vps?.ram_percent),tone:vpsStale?undefined:usageTone(vps?.ram_percent)},{label:"Disk",value:pct(vps?.disk_percent),tone:vpsStale?undefined:usageTone(vps?.disk_percent)}], updated:vps?.checked_at, note:"Host CPU usage over a one-second sample, memory availability, configured filesystem usage and uptime. API loopback liveness latency, optional Docker PostgreSQL healthcheck. Warning at 80%, critical at 95% or failed service; stale after three minutes. Not an external uptime monitor." },
    { label:"Revenue today", value:null, icon:WalletIcon, href:"/admin/seo/adsense-readiness", sub:"AdSense earnings not connected", details:[{label:"Month",value:null},{label:"Lifetime",value:null},{label:"Page RPM",value:null}], note:"AdSense ad-serving configuration is not an earnings integration." },
  ];
  return <div className="command-center-metrics" tabIndex={0} aria-label="Key metrics, scroll horizontally if needed" aria-busy={refreshing}>
    {cards.map((card,i) => <KpiCard key={card.label} card={card} loading={!summary && !error} stale={!!card.updated && (error || (i===2 ? old(card.updated, 600000) : i===4 ? false : i===5 ? old(card.updated, 86400000) : i===6 ? old(card.updated,180000) : old(card.updated)))}/>)}
  </div>;
}
