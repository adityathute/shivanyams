/* File Location: shivanyams/src/app/admin/AdminCommandCenter.tsx
 * References: existing Portal layout; SDK UI 1.2.0 / Auth 1.1.0 (read-only).
 * Cleanup Status: Not Reviewed; existing dashboard modules retained; one app-local KPI row extracted.
 */
"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { BadgeIcon } from "shivanya-ui";
import { AdminLoadingSkeleton } from "@/components/admin/AdminLoadingSkeleton";
import { ResponsiveNumber } from "@/components/admin/ResponsiveNumber";
import { useAdminNotificationCounts, type AdminNotificationCounts } from "@/components/admin/AdminNotificationCount";
import { authenticatedFetch } from "@/lib/authenticated-fetch";
import { getPortalApiUrl } from "@/components/portal/category/CategoryGrid";
import AdminLiveHeader from "./AdminLiveHeader";
import AdminKpiRow, { type CommandSummary } from "./AdminKpiRow";
import { statisticsExplorerHref } from "./statistics/statistics-navigation";
import "./command-center.css";

type Summary = CommandSummary;
const number = (value: number | null | undefined) => typeof value === "number" && Number.isFinite(value) ? value.toLocaleString("en-IN") : "—";
const responsive = (value: number | null | undefined) => typeof value === "number" && Number.isFinite(value) ? <ResponsiveNumber value={value}/> : "—";
const timestamp = (value?: string | null) => value && Number.isFinite(Date.parse(value)) ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(value)) + " IST" : "—";
const periodLabels = [["today", "Today"], ["yesterday", "Yesterday"], ["7", "Last 7 days"], ["30", "Last 30 days"]] as const;

function useSummary(account: string | null) {
  const [snapshot, setSnapshot] = useState<{ account: string; data: Summary } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    if (!account) return;
    const controller = new AbortController();
    let running = false;
    async function load() {
      if (running || document.visibilityState !== "visible" || controller.signal.aborted) return;
      running = true;
      setRefreshing(true);
      try {
        const response = await authenticatedFetch(getPortalApiUrl("admin/command-summary/"), { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("Summary unavailable");
        const data = await response.json() as Summary;
        if (!data.inventory || !data.periods?.today || !Array.isArray(data.daily) || !data.checked_at) throw new Error("Invalid summary");
        if (!controller.signal.aborted) { setSnapshot({ account: account!, data }); setError(null); }
      } catch {
        if (!controller.signal.aborted) setError("Summary temporarily unavailable. Open Statistics or retry.");
      } finally {
        running = false;
        if (!controller.signal.aborted) setRefreshing(false);
      }
    }
    void load();
    const timer = window.setInterval(() => void load(), 60000);
    document.addEventListener("visibilitychange", load);
    return () => { controller.abort(); window.clearInterval(timer); document.removeEventListener("visibilitychange", load); };
  }, [account, revision]);
  return { summary: snapshot?.account === account ? snapshot.data : null, refreshing, error, refresh };
}

type ActionKey = "content" | "seo" | "staff" | "contact" | "comments" | "questions" | "reports";
const actionGroups: { label: string; items: { count: ActionKey; label: string; href: string }[] }[] = [
  { label: "Editorial queues", items: [
    { count: "content", label: "Content Hub", href: "/admin/notifications" },
    { count: "seo", label: "SEO reviews", href: "/admin/seo/review" },
    { count: "staff", label: "Staff reviews", href: "/admin/staff/review" },
  ] },
  { label: "Community inbox", items: [
    { count: "contact", label: "New contact messages", href: "/admin/contact-messages?status=new" },
    { count: "comments", label: "Pending comments", href: "/admin/comments?status=pending" },
    { count: "questions", label: "Unanswered questions", href: "/admin/questions?status=unanswered" },
    { count: "reports", label: "Open reports", href: "/admin/reports?status=open" },
  ] },
];
const validCount = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
function ActionCenter({ counts }: { counts: AdminNotificationCounts }) {
  const items = actionGroups.flatMap(group => group.items);
  const total = items.every(item=>validCount(counts[item.count])) ? items.reduce((sum,item)=>sum+counts[item.count]!,0) : null;
  return <section className="command-center-card command-action-center" id="command-actions">
    <div className="command-center-heading"><div><h2>Action center</h2><p>Pending queue items · not unique posts</p></div><strong className="command-center-number">{responsive(total)}</strong></div>
    <div className="command-action-groups">{actionGroups.map(group=><div key={group.label} className="command-action-group"><h3>{group.label}</h3><div className="command-center-links">{group.items.map(item=>{
      const count=counts[item.count];
      return <Link key={item.count} href={item.href} prefetch={false}><span>{item.label}</span><strong className="command-action-count" data-pending={validCount(count)&&count>0}>{validCount(count)?responsive(count):"—"}</strong><span aria-hidden="true">›</span></Link>;
    })}</div></div>)}</div>
    <div className="command-action-footer"><Link href="/admin/posts" prefetch={false}>Manage posts →</Link><small>Existing management tools remain available there.</small></div>
  </section>;
}

export default function AdminCommandCenter() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const isAdmin = user?.roles?.includes("admin") === true;
  const account = isAdmin && user?.id != null ? String(user.id) : null;
  const counts = useAdminNotificationCounts(account);
  const { summary, refreshing, error } = useSummary(account);
  useEffect(() => { if (!loading && !isAdmin) router.replace("/"); }, [loading, isAdmin, router]);
  if (loading) return <AdminLoadingSkeleton fullPage />;
  if (!isAdmin || !account) return null;
  const maxViews = Math.max(1, ...(summary?.daily.map(row => row.views) ?? []));
  return <main className="admin-page"><div className="admin-shell command-center">
    <AdminLiveHeader key={account} account={account}/>
    {error && <p className="command-center-error" role="status">{error}{summary ? " Showing last successful snapshot." : ""}</p>}
    <AdminKpiRow summary={summary} refreshing={refreshing} error={Boolean(error)}/>
    <div className="command-center-main">
      <section className="command-center-card command-center-traffic">
        <div className="command-center-heading"><div><h2>Traffic intelligence</h2><p>Public website activity · IST</p></div><Link href="/admin/statistics?section=overview&period=7" prefetch={false}>Full statistics →</Link></div>
        <div className="command-center-traffic-totals">{(["visitors","website"] as const).map(source=><Link key={source} href={statisticsExplorerHref(source,"7",summary?.checked_at)} prefetch={false}><small>{source==="visitors"?"Visitors":"Views"} · last 7 days</small><strong>{responsive(summary?.periods["7"][source==="visitors"?"visitors":"views"])}</strong></Link>)}</div>
        <div className="command-center-chart" role="group" aria-label="Page views for the last seven calendar dates, including today">
          {summary?.daily.map(row => <div key={row.day} className="command-center-chart-column" title={`${row.day}: ${number(row.views)} views`}><small>{responsive(row.views)}</small><div className="command-center-chart-track"><div style={{ height: `${row.views / maxViews * 100}%` }} className="command-center-chart-bar"/></div><small>{row.day.slice(-2)}</small></div>)}
          {!summary && <p>{refreshing ? "Loading traffic…" : "Traffic data unavailable"}</p>}
        </div>
        <small>Last 7 calendar dates · today is partial · Updated {timestamp(summary?.checked_at)}</small>
        <table className="command-center-table"><thead><tr><th>Period</th><th>Visitors</th><th>Views</th></tr></thead><tbody>{periodLabels.map(([key,label]) => <tr key={key}><th scope="row">{label}</th><td>{summary?<Link href={statisticsExplorerHref("visitors",key,summary.checked_at)} prefetch={false} aria-label={label+" visitors"}>{responsive(summary.periods[key].visitors)}</Link>:"—"}</td><td>{summary?<Link href={statisticsExplorerHref("website",key,summary.checked_at)} prefetch={false} aria-label={label+" website views"}>{responsive(summary.periods[key].views)}</Link>:"—"}</td></tr>)}</tbody></table>
      </section>
      <ActionCenter counts={counts}/>
    </div>
    <div className="command-center-insights">
      <section className="command-center-card"><div className="command-center-heading"><h2>Content health</h2><Link href="/admin/seo/content-audit" prefetch={false}>Audit →</Link></div><p>Saved audit · {timestamp(summary?.audit?.checked_at)}</p><div className="command-center-quality">{(["No flags", "Review", "High"] as const).map(priority => <div key={priority} data-priority={priority}><small>{priority}</small><strong>{summary?.audit ? responsive(summary.audit.priorities[priority] ?? 0) : "—"}</strong></div>)}</div><p>{responsive(summary?.audit?.compared)} posts compared. Saved findings are advisory, not proof of content accuracy.</p><div className="command-center-quick"><Link href="/admin/seo" prefetch={false}>SEO overview</Link><Link href="/admin/seo/adsense-readiness" prefetch={false}>AdSense readiness</Link></div></section>
      <section className="command-center-card"><div className="command-center-heading"><h2>Revenue intelligence</h2><BadgeIcon size={18}/></div><p>Future AdSense integration</p><div className="command-center-quality">{["Today", "This month", "Lifetime"].map(label => <div key={label}><small>{label}</small><strong>—</strong></div>)}</div><p>No earnings data connected. No requests are made for revenue.</p><Link href="/admin/seo/adsense-readiness" prefetch={false}>View AdSense readiness →</Link></section>
    </div>
  </div></main>;
}
