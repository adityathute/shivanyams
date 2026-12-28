"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { GridIcon, GlobeIcon, UsersIcon, MessagesIcon, StocksIcon, BadgeIcon } from "shivanya-ui";
import { AdminLoadingSkeleton } from "@/components/admin/AdminLoadingSkeleton";
import { AdminNotificationCount, useAdminNotificationCounts, type AdminNotificationCounts } from "@/components/admin/AdminNotificationCount";
import { authenticatedFetch } from "@/lib/authenticated-fetch";
import { getPortalApiUrl } from "@/components/portal/category/CategoryGrid";
import AdminLiveHeader from "./AdminLiveHeader";
import "./command-center.css";

type Summary = {
  checked_at: string;
  inventory: { total: number; published: number; drafts: number };
  periods: Record<"today" | "yesterday" | "7" | "30", { views: number; visitors: number }>;
  daily: { day: string; views: number }[];
  active_last_5_minutes: number;
  audit: { checked_at: string | null; version: string | number; compared: number; priorities: Record<string, number> } | null;
};
const number = (value: number | null | undefined) => typeof value === "number" && Number.isFinite(value) ? value.toLocaleString("en-IN") : "—";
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

type Item = { label: string; href: string; count?: keyof AdminNotificationCounts };
const groups: { title: string; icon: typeof GridIcon; links: Item[] }[] = [
  { title: "Content studio", icon: GridIcon, links: [
    { label: "All posts", href: "/admin/posts" },
    { label: "Add new post", href: "/admin/add-post" },
    { label: "Content Hub", href: "/admin/notifications", count: "content" },
    { label: "Tags", href: "/admin/tags" },
    { label: "Import / Export Manager", href: "/admin/posts" },
  ] },
  { title: "Quality center", icon: GlobeIcon, links: [
    { label: "SEO overview", href: "/admin/seo" },
    { label: "Content audit", href: "/admin/seo/content-audit" },
    { label: "SEO review", href: "/admin/seo/review", count: "seo" },
    { label: "AdSense readiness", href: "/admin/seo/adsense-readiness" },
  ] },
  { title: "Audience center", icon: StocksIcon, links: [
    { label: "Full statistics", href: "/admin/statistics" },
    { label: "Traffic", href: "/admin/statistics?section=traffic&period=7" },
    { label: "Audience and retention", href: "/admin/statistics?section=retention&period=7" },
    { label: "Achievements", href: "/admin/achievements", count: "achievements" },
  ] },
  { title: "Team management", icon: UsersIcon, links: [
    { label: "Staff / roles / permissions", href: "/admin/staff" },
    { label: "Staff reviews", href: "/admin/staff/review", count: "staff" },
    { label: "Staff statistics", href: "/admin/staff/statistics" },
  ] },
  { title: "Community inbox", icon: MessagesIcon, links: [
    { label: "Contact messages", href: "/admin/contact-messages", count: "contact" },
    { label: "Comments", href: "/admin/comments", count: "comments" },
    { label: "Questions", href: "/admin/questions", count: "questions" },
    { label: "Reports", href: "/admin/reports", count: "reports" },
  ] },
];

const pendingItems: Item[] = groups.flatMap(group => group.links).filter(item => "count" in item && item.count !== "achievements");
const filters: Partial<Record<keyof AdminNotificationCounts, string>> = { contact: "new", comments: "pending", questions: "unanswered", reports: "open" };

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
  const pending = pendingItems.every(item => item.count && typeof counts[item.count] === "number")
    ? pendingItems.reduce((sum, item) => sum + (item.count ? counts[item.count] ?? 0 : 0), 0) : null;
  function renderLink(item: Item) {
    const count = item.count ? counts[item.count] : undefined;
    const filter = item.count ? filters[item.count] : undefined;
    const href = count && filter ? item.href + "?status=" + filter : item.href;
    return <Link key={item.label} href={href} prefetch={false}><span>{item.label}</span><AdminNotificationCount count={count} label="pending items"/><span aria-hidden="true">›</span></Link>;
  }
  const metrics = [
    { label: "Published posts", value: summary?.inventory.published, note: `${number(summary?.inventory.total)} total · ${number(summary?.inventory.drafts)} drafts`, href: "/admin/posts", icon: GridIcon },
    { label: "Visitors today", value: summary?.periods.today.visitors, note: "Resolved public identities", href: "/admin/statistics?section=audience&period=today", icon: UsersIcon },
    { label: "Views today", value: summary?.periods.today.views, note: "Public website views", href: "/admin/statistics?section=traffic&period=today", icon: StocksIcon },
    { label: "Active last 5 min", value: summary?.active_last_5_minutes, note: "Recorded activity, not live presence", href: "/admin/statistics?section=overview&period=24h", icon: GlobeIcon },
    { label: "Pending actions", value: pending, note: "Across management modules", href: "#command-actions", icon: MessagesIcon },
  ];
  const maxViews = Math.max(1, ...(summary?.daily.map(row => row.views) ?? []));
  return <main className="admin-page"><div className="admin-shell command-center">
    <AdminLiveHeader key={account} account={account}/>
    {error && <p className="command-center-error" role="status">{error}{summary ? " Showing last successful snapshot." : ""}</p>}
    <div className="command-center-metrics" aria-label="Key metrics" aria-busy={refreshing}>
      {metrics.map(metric => <Link key={metric.label} href={metric.href} prefetch={false} className="command-center-card command-center-metric"><span className="command-center-metric-icon"><metric.icon size={20}/></span><span>{metric.label}</span><strong className="command-center-number">{number(metric.value)}</strong><small>{metric.note}</small></Link>)}
      <section className="command-center-card command-center-metric"><span className="command-center-metric-icon"><BadgeIcon size={20}/></span><span>Revenue today</span><strong className="command-center-number">—</strong><small>AdSense not connected</small></section>
    </div>
    <div className="command-center-main">
      <section className="command-center-card command-center-traffic">
        <div className="command-center-heading"><div><h2>Traffic intelligence</h2><p>Public website activity · IST</p></div><Link href="/admin/statistics?section=traffic&period=7" prefetch={false}>Full statistics →</Link></div>
        <div className="command-center-traffic-totals"><div><small>Visitors · last 7 days</small><strong>{number(summary?.periods["7"].visitors)}</strong></div><div><small>Views · last 7 days</small><strong>{number(summary?.periods["7"].views)}</strong></div></div>
        <div className="command-center-chart" role="group" aria-label="Page views for the last seven calendar dates, including today">
          {summary?.daily.map(row => <div key={row.day} className="command-center-chart-column" title={`${row.day}: ${number(row.views)} views`}><small>{number(row.views)}</small><div className="command-center-chart-track"><div style={{ height: `${row.views / maxViews * 100}%` }} className="command-center-chart-bar"/></div><small>{row.day.slice(-2)}</small></div>)}
          {!summary && <p>{refreshing ? "Loading traffic…" : "Traffic data unavailable"}</p>}
        </div>
        <small>Last 7 calendar dates · today is partial</small>
        <table className="command-center-table"><thead><tr><th>Period</th><th>Visitors</th><th>Views</th></tr></thead><tbody>{periodLabels.map(([key,label]) => <tr key={key}><th scope="row">{label}</th><td>{number(summary?.periods[key]?.visitors)}</td><td>{number(summary?.periods[key]?.views)}</td></tr>)}</tbody></table>
      </section>
      <section className="command-center-card" id="command-actions"><div className="command-center-heading"><h2>Action center</h2><strong className="command-center-number">{number(pending)}</strong></div><p>Pending actionable items</p><div className="command-center-links">{pendingItems.map(renderLink)}</div></section>
    </div>
    <div className="command-center-insights">
      <section className="command-center-card"><div className="command-center-heading"><h2>Content health</h2><Link href="/admin/seo/content-audit" prefetch={false}>Audit →</Link></div><p>Saved audit · {timestamp(summary?.audit?.checked_at)}</p><div className="command-center-quality">{(["No flags", "Review", "High"] as const).map(priority => <div key={priority} data-priority={priority}><small>{priority}</small><strong>{summary?.audit ? number(summary.audit.priorities[priority] ?? 0) : "—"}</strong></div>)}</div><p>{number(summary?.audit?.compared)} posts compared. Saved findings are advisory, not proof of content accuracy.</p><div className="command-center-quick"><Link href="/admin/seo" prefetch={false}>SEO overview</Link><Link href="/admin/seo/adsense-readiness" prefetch={false}>AdSense readiness</Link></div></section>
      <section className="command-center-card"><div className="command-center-heading"><h2>Revenue intelligence</h2><BadgeIcon size={18}/></div><p>Future AdSense integration</p><div className="command-center-quality">{["Today", "This month", "Lifetime"].map(label => <div key={label}><small>{label}</small><strong>—</strong></div>)}</div><p>No earnings data connected. No requests are made for revenue.</p><Link href="/admin/seo/adsense-readiness" prefetch={false}>View AdSense readiness →</Link></section>
    </div>
    <h2 className="command-center-workspace-title">Management workspace</h2>
    <div className="command-center-grid" aria-label="Management workspace">
      {groups.map(group => <section key={group.title} className="command-center-card"><h2><group.icon size={18}/>{group.title}</h2><div className="command-center-links">{group.links.map(renderLink)}</div></section>)}

    </div>
  </div></main>;
}
