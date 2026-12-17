"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, RefreshIcon, Select } from "shivanya-ui";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { AdminLoadingSkeleton } from "../../../components/admin/AdminLoadingSkeleton";
import { StaffCategoryBadge, staffDate } from "../../../components/staff/StaffPostBadges";
import { adminFetch } from "../../admin/admin-utils";
import "../../../styles/legacy/app/admin/admin.css";

type Report = { start: string | null; end: string; views: number; visitor_identities: number; published_posts: number; categories: { category__slug: string; total: number }[] };
const periods = [{ value: "today", label: "Today" }, { value: "week", label: "This week" }, { value: "month", label: "This month" }, { value: "year", label: "This year" }, { value: "all", label: "All time" }];

export default function WebsiteStatisticsPage() {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <AdminLoadingSkeleton fullPage/>;
  if (!user || !isAuthenticated) return null;
  return <WebsiteStatistics key={String(user.id)}/>;
}
function WebsiteStatistics() {
  const router = useRouter();
  const [period, setPeriod] = useState("month");
  const [revision, refresh] = useState(0);
  const [result, setResult] = useState<{ key: string; report: Report | null; error: string } | null>(null);
  const key = period + ":" + revision;
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await adminFetch(API_URL + "/staff/website-statistics/?period=" + encodeURIComponent(period), { signal: controller.signal, cache: "no-store" });
        if (controller.signal.aborted) return;
        if (response.status === 401 || response.status === 403) { router.replace("/staff"); return; }
        if (!response.ok) throw new Error("Unable to load website statistics.");
        const report: Report = await response.json();
        if (!controller.signal.aborted) setResult({ key, report, error: "" });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ key, report: null, error: error instanceof Error ? error.message : "Unable to load statistics." });
      }
    }
    void load();
    return () => controller.abort();
  }, [key, period, router]);
  useEffect(() => {
    const reload = () => refresh(value => value + 1);
    window.addEventListener("focus", reload);
    const timer = window.setInterval(reload, 60000);
    return () => { window.removeEventListener("focus", reload); window.clearInterval(timer); };
  }, []);
  const current = result?.key === key ? result : null;
  const report = current?.report;
  return <main className="admin-page"><div className="admin-shell">
    <header className="admin-topbar"><h1>Website Statistics</h1><div className="admin-top-actions"><Link href="/staff" className="admin-secondary-button"><ArrowLeftIcon size={16}/> Back</Link><button type="button" className="admin-refresh-button admin-toolbar-icon-button" title="Refresh" aria-label="Refresh statistics" onClick={() => refresh(value => value + 1)}><RefreshIcon size={16}/></button></div></header>
    <section className="admin-post-panel" style={{marginBottom: 16}}><div className="admin-panel-heading"><div><h2>Website traffic</h2><p>{report ? (report.start ? staffDate(report.start) + " – " : "All history through ") + staffDate(report.end) + " IST" : "India Standard Time"}</p></div><Select size="sm" aria-label="Reporting period" value={period} options={periods} onChange={event => setPeriod(event.target.value)}/></div></section>
    {!current ? <AdminLoadingSkeleton/> : current.error ? <div className="admin-error" role="alert">{current.error}</div> : report && <>
      <section className="admin-stats" aria-label="Website totals">
        <article className="admin-stat-card admin-stat-website"><span>Recorded website views</span><strong>{report.views.toLocaleString("en-IN")}</strong></article>
        <article className="admin-stat-card admin-stat-users"><span>Recorded visitor identities</span><strong>{report.visitor_identities.toLocaleString("en-IN")}</strong></article>
        <article className="admin-stat-card admin-stat-posts"><span>Currently published posts</span><strong>{report.published_posts.toLocaleString("en-IN")}</strong></article>
      </section>
      <section className="admin-post-panel"><div className="admin-panel-heading"><div><h2>Published posts by category</h2><p>Current public content across all categories, independent of the traffic reporting period.</p></div></div><div className="admin-table-wrap"><table className="admin-post-table"><thead><tr><th>Category</th><th>Published posts</th></tr></thead><tbody>{report.categories.map(row => <tr key={row.category__slug}><td><StaffCategoryBadge category={row.category__slug}/></td><td>{row.total.toLocaleString("en-IN")}</td></tr>)}</tbody></table></div>{!report.categories.length && <div className="admin-empty">No published posts.</div>}</section>
      <p className="admin-footer">Read-only totals. Visitor identities are recorded browser/account identifiers, not a count of distinct people.</p>
    </>}
  </div></main>;
}
