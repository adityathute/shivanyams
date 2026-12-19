"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, RefreshIcon, Select, ChevronLeftIcon, ChevronRightIcon, StocksIcon } from "shivanya-ui";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { AdminLoadingSkeleton } from "../../../components/admin/AdminLoadingSkeleton";
import { StaffCategoryBadge, staffDate } from "../../../components/staff/StaffPostBadges";
import { adminFetch } from "../../admin/admin-utils";
import "../../../styles/legacy/app/admin/admin.css";
import "../../admin/statistics/statistics.css";
import { StatisticsCardGrid } from "../../admin/statistics/StatisticsCardGrid";
import { AudienceStatistics } from "../../admin/statistics/AudienceStatistics";
import { AdminBarChart } from "../../../components/admin/AdminBarChart";

type Distribution<K extends string> = (Record<K,string>&{views:number})[];
type Report = { start: string | null; end: string; views: number; visitor_identities: number; published_posts: number; categories: { category__slug: string; total: number }[]; timeline:{granularity:"day"|"month";rows:{bucket:string;views:number}[]}; category_views:Distribution<"post__category__slug">; most_viewed_posts:{post_id:number;post__title_en:string;post__category__slug:string;views:number}[]; devices:Distribution<"device">;browsers:Distribution<"browser">;languages:Distribution<"language">;operating_systems:Distribution<"operating_system">;sources:Distribution<"source">;geography:{available:boolean;countries:Distribution<"country">;regions:Distribution<"region">} };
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
  return <main className="admin-page statistics-workspace staff-website-statistics"><div className="admin-shell statistics-dashboard">
    <header className="admin-topbar statistics-header"><div><span className="admin-eyebrow">SHIVANYAMS WEBSITE ANALYTICS</span><h1><StocksIcon size={24}/> Website Statistics</h1><p>Monitor aggregate public website traffic and content performance.</p></div><div className="statistics-controls"><Link href="/staff" className="admin-secondary-button" aria-label="Back to Manage Site" title="Back to Manage Site"><ArrowLeftIcon size={16}/></Link><Select size="sm" aria-label="Reporting period" value={period} options={periods} onChange={event=>setPeriod(event.target.value)}/><button type="button" className="admin-refresh-button statistics-refresh" aria-label="Refresh statistics" title="Refresh statistics" disabled={!current} onClick={()=>refresh(value=>value+1)}><RefreshIcon size={16}/></button></div></header>
    <div className="statistics-period-status" role="status"><span>Reporting period · {report?(report.start?staffDate(report.start)+" – ":"All history through ")+staffDate(report.end)+" IST":"India Standard Time"}</span><small>{!current?"Updating…":report?"Read-only website analytics":""}</small></div>
    {!current?<AdminLoadingSkeleton/>:current.error?<div className="statistics-error" role="alert">{current.error}<button type="button" className="admin-secondary-button" onClick={()=>refresh(value=>value+1)}>Retry</button></div>:report&&<div className="statistics-stack">
      <h2>Main Statistics</h2><StatisticsCardGrid className="statistics-metric-grid" label="Website totals">
        {[["Recorded website views",report.views,"Selected reporting period"],["Recorded visitor identities",report.visitor_identities,"Distinct recorded identifiers, not people"],["Currently published posts",report.published_posts,"Current public content"]].map(([label,value,note])=><article key={label} className={"statistics-metric statistics-metric-"+(label==="Currently published posts"?"posts":label==="Recorded visitor identities"?"users":"website")}><div className="statistics-metric-body"><span className="statistics-card-label">{label}</span><strong className="statistics-card-value">{value.toLocaleString("en-IN")}</strong><small className="statistics-card-note">{note}</small></div></article>)}
      </StatisticsCardGrid>
      <TrafficHistory key={period} report={report}/>
      <h2>Content Statistics</h2>
      <div className="statistics-chart-grid staff-website-charts">
        <AggregateChart title="Published posts by category" note="Current public content, independent of reporting period." rows={report.categories.map(row=>({id:row.category__slug,label:row.category__slug.replaceAll("-"," "),value:row.total}))}/>
        <AggregateChart title="Post views by category" note="Recorded post views for currently public posts during the period." rows={report.category_views.map(row=>({id:row.post__category__slug,label:row.post__category__slug.replaceAll("-"," "),value:row.views}))}/>
      </div>
      <section className="admin-stat-card"><div className="admin-panel-heading"><div><h2>Most viewed posts</h2><p>Top 10 currently public posts by recorded views.</p></div></div>{report.most_viewed_posts.length?<div className="statistics-table-scroll" role="region" aria-label="Most viewed posts" tabIndex={0}><table className="statistics-table staff-website-ranking"><thead><tr><th>Post</th><th>Category</th><th>Views</th></tr></thead><tbody>{report.most_viewed_posts.map(row=><tr key={row.post_id}><td>{row.post__title_en}</td><td><StaffCategoryBadge category={row.post__category__slug}/></td><td>{row.views.toLocaleString("en-IN")}</td></tr>)}</tbody></table></div>:<div className="admin-empty">No recorded post views.</div>}</section>
      <AudienceStatistics dashboard={report}/>
      <div className="statistics-chart-grid staff-website-charts">
        <AggregateChart title="Operating systems" rows={report.operating_systems.map(row=>({id:row.operating_system,label:row.operating_system||"Unknown",value:row.views}))}/>
        <AggregateChart title="Traffic sources" note="Recorded referrer types, not session acquisition. No referrer does not prove direct traffic." rows={report.sources.map(row=>({id:row.source,label:row.source,value:row.views}))}/>
      </div>
      <h2>Geographic Statistics</h2>
      <p className="admin-statistics-note">{report.geography.available?"Approximate country and region from local GeoIP data. Groups below five views are combined.":"Local GeoIP data is unavailable. Locations cannot be verified."}</p>
      <div className="statistics-chart-grid staff-website-charts">
        <AggregateChart title="Countries" rows={report.geography.countries.map(row=>({id:row.country,label:row.country,value:row.views}))}/>
        <AggregateChart title="States / regions" rows={report.geography.regions.map(row=>({id:row.region,label:row.region,value:row.views}))}/>
      </div>
      <p className="admin-statistics-note">Read-only aggregate reports. Website views and post views are separate event sources. No individual visitor records, IP addresses or administrator analytics controls are exposed.</p>
    </div>}
  </div></main>;
}
function AggregateChart({title,note,rows}:{title:string;note?:string;rows:{id:string;label:string;value:number}[]}) {
  return <section className="admin-stat-card"><div className="admin-panel-heading"><div><h2>{title}</h2>{note&&<p>{note}</p>}</div></div><div className="statistics-chart-body">{rows.length?<AdminBarChart data={rows} direction="horizontal" showValues animate={false} aria-label={title}/>:<p className="admin-statistics-note">No recorded data.</p>}</div></section>;
}
function TrafficHistory({report}:{report:Report}){
  const [page,setPage]=useState(0);
  const rows=report.timeline.rows;
  const pages=Math.max(1,Math.ceil(rows.length/14));
  const current=Math.min(page,pages-1);
  const end=rows.length-current*14;
  const visible=rows.slice(Math.max(0,end-14),end).map(row=>({id:row.bucket,label:row.bucket.slice(0,report.timeline.granularity==="month"?7:10),value:row.views}));
  return <section className="admin-stat-card"><div className="admin-panel-heading"><div><h2>Website Traffic</h2><p>{report.timeline.granularity==="month"?"Monthly":"Daily"} recorded website views · IST</p></div></div><div className="statistics-chart-body">{visible.length?<AdminBarChart data={visible} direction="horizontal" showValues animate={false} aria-label="Website traffic"/>:<p className="admin-statistics-note">No recorded traffic.</p>}{pages>1&&<div className="admin-top-actions"><button type="button" className="admin-secondary-button" disabled={current>=pages-1} onClick={()=>setPage(current+1)}><ChevronLeftIcon size={14}/>Older</button><small>{current+1} / {pages}</small><button type="button" className="admin-secondary-button" disabled={current===0} onClick={()=>setPage(current-1)}>Newer<ChevronRightIcon size={14}/></button></div>}</div></section>;
}
