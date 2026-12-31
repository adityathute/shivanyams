"use client";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";

import { statisticsLabel } from "../../../lib/statistics-labels";
import { ResponsiveNumber } from "../../../components/admin/ResponsiveNumber";
import { AnalyticsExplorer } from "../../../components/admin/AnalyticsExplorer";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, Select, ChevronLeftIcon, ChevronRightIcon, StocksIcon } from "shivanya-ui";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { StaffReportSkeleton } from "../../../components/admin/AdminLoadingSkeleton";
import { StaffWebsiteStatisticsSkeleton } from "../../../components/admin/StaffRouteSkeletons";
import { StaffCategoryBadge, staffDate } from "../../../components/staff/StaffPostBadges";
import { adminFetch } from "../../admin/admin-utils";
import "../../../styles/legacy/app/admin/admin.css";
import "../../admin/statistics/statistics.css";
import { StatisticsCardGrid } from "../../admin/statistics/StatisticsCardGrid";
import { AudienceStatistics } from "../../admin/statistics/AudienceStatistics";
import { AdminBarChart } from "../../../components/admin/AdminBarChart";

type Distribution<K extends string> = (Record<K,string>&{views:number})[];
type Standard = { previous:{views:number;visitor_identities:number}|null; engagement:Record<string,number>; category_engagement:Record<string,Record<string,number>>; popular_pages:Distribution<"path">; detailed_sources:Distribution<"source"> };
type Advanced = {anonymous_visitors:number;registered_users:number|null;new_registrations:number|null;newsletter_subscribers:number|null;retention:{day:number;eligible:number;returned:number;percentage:number|null}[];quality:Record<string,number>;anomaly:{baseline:number;yesterday:number;alert:string};windows:Record<string,number>;activity:Record<string,number|null|string>;registered_visitors:number;recent_visitors:number};
type Report = { advanced?:Advanced; statistics_level?:number; standard?:Standard; start: string | null; end: string; views: number; visitor_identities: number; published_posts: number; categories: { category__slug: string; total: number }[]; timeline:{granularity:"day"|"month";rows:{bucket:string;views:number}[]}; category_views:Distribution<"post__category__slug">; most_viewed_posts:{post_id:number;post__title_en:string;post__category__slug:string;views:number}[]; devices:Distribution<"device">;browsers:Distribution<"browser">;languages:Distribution<"language">;operating_systems:Distribution<"operating_system">;sources:Distribution<"source">;geography:{available:boolean;countries:Distribution<"country">;regions:Distribution<"region">} };
const periods = [{ value: "today", label: "Today" }, { value: "yesterday", label: "Yesterday" }, { value: "24h", label: "Last 24 Hours" }, { value: "week", label: "This week" }, { value: "month", label: "This month" }, { value: "year", label: "This year" }, { value: "all", label: "All time" }];

export default function WebsiteStatisticsPage() {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <StaffWebsiteStatisticsSkeleton/>;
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
  const current = result?.key === key ? result : null;
  const report = current?.report;
  const [section,setSection]=useState("Overview");
  const [explorerSource,setExplorerSource]=useState<"website"|"visitors">("website");
  const navigationReport = report ?? result?.report;
  const extended=(navigationReport?.statistics_level??0)>=2;
  const advanced=(report?.statistics_level??0)>=3?report?.advanced:undefined;
  const tabs = ["Overview","Explorer",...((navigationReport?.statistics_level??0)>=2?["Traffic","Content","Audience","Engagement"]:[]),...((navigationReport?.statistics_level??0)>=3?["Behaviour","Retention","Usage","Data Quality"]:[])];
  const activeSection = tabs.includes(section) ? section : "Overview";
  const show = (name:string) => activeSection !== "Explorer" && (!extended || activeSection === name);
  return <main className="admin-page statistics-workspace staff-website-statistics"><div className="admin-shell statistics-dashboard">
    <header className="admin-topbar statistics-header"><div><span className="admin-eyebrow">SHIVANYAMS WEBSITE ANALYTICS</span><h1><StocksIcon size={24}/> Website Statistics</h1><p>Monitor aggregate public website traffic and content performance.</p></div><div className="statistics-controls"><Link href="/staff" className="admin-secondary-button management-back-button management-back-icon-desktop" aria-label="Back to Manage Site" title="Back to Manage Site"><ArrowLeftIcon size={16}/><span className="management-back-short">Back</span></Link><Select size="sm" aria-label="Reporting period" value={period} options={periods} onChange={event=>setPeriod(event.target.value)}/><button type="button" className="admin-refresh-button statistics-refresh" aria-label="Refresh statistics" title="Refresh statistics" disabled={!current} onClick={()=>refresh(value=>value+1)}><RefreshGlyph size={16} spinning={!current}/></button></div></header>
    <div className="statistics-period-status" role="status"><span>Reporting period · {report?(report.start?staffDate(report.start)+" – ":"All history through ")+staffDate(report.end)+" IST":"India Standard Time"}</span><small>{!current?"Updating…":report?"Calendar periods · IST · Public traffic only":""}</small></div>
    {navigationReport&&<nav className="statistics-nav" aria-label="Statistics sections">{tabs.map(name=><a key={name} href={"#stats-"+name.toLowerCase().replaceAll(" ","-")} aria-current={activeSection===name?"page":undefined} onClick={event=>{event.preventDefault();setSection(name);}}>{name}</a>)}</nav>}
    {!current?<StaffReportSkeleton kind="website"/>:current.error?<div className="statistics-error" role="alert">{current.error}<button type="button" className="admin-secondary-button" onClick={()=>refresh(value=>value+1)}>Retry</button></div>:report&&<div className="statistics-stack">
      {activeSection==="Explorer"&&<AnalyticsExplorer key={period+":"+report.statistics_level+":"+explorerSource} staffLevel={report.statistics_level??1} initialPeriod={period} initialCutoff={report.end} initialSource={explorerSource}/>}
      {show("Overview")&&<><h2 id="stats-overview">Main Statistics</h2><StatisticsCardGrid className="statistics-metric-grid staff-compact-overview" label="Website totals">
        {[["Recorded website views",report.views,"Selected reporting period"],["Recorded visitor identities",report.visitor_identities,"Resolved browser/account identities, not people"],["Currently published posts",report.published_posts,"Current public content"]].map(([label,value,note])=><article key={label} className={"statistics-metric statistics-metric-"+(label==="Currently published posts"?"posts":label==="Recorded visitor identities"?"users":"website")}><div className="statistics-metric-body"><span className="statistics-card-label">{label}</span><strong className="statistics-card-value">{typeof value==="number"?<ResponsiveNumber value={value}/>:String(value??"N/A")}</strong><small className="statistics-card-note">{note}</small>{label!=="Currently published posts"&&<button type="button" className="statistics-card-action staff-stat-card-action" onClick={()=>{setExplorerSource(label==="Recorded visitor identities"?"visitors":"website");setSection("Explorer");}}>{label==="Recorded visitor identities"?"Explore visitors":"Explore traffic"} <span aria-hidden="true">→</span></button>}</div></article>)}
      </StatisticsCardGrid></>}
      {show("Traffic")&&<div id="stats-traffic"><TrafficHistory key={period} report={report}/></div>}
      {(report.statistics_level??0)>=2&&report.standard&&<StandardAnalytics report={report} data={report.standard} section={activeSection}/>}
      {show("Content")&&<><h2 id="stats-content">Content Statistics</h2>
      <div className="statistics-chart-grid staff-website-charts">
        <AggregateChart title="Published posts by category" note="Current public content, independent of reporting period." rows={report.categories.map(row=>({id:row.category__slug,label:row.category__slug.replaceAll("-"," "),value:row.total}))}/>
        <AggregateChart title="Post views by category" note="Recorded post views for currently public posts during the period." rows={report.category_views.map(row=>({id:row.post__category__slug,label:row.post__category__slug.replaceAll("-"," "),value:row.views}))}/>
      </div>
      <PostRanking key={period} report={report}/></>}
      {show("Audience")&&<><div id="stats-audience"><AudienceStatistics dashboard={report}/></div>
      <div className="statistics-chart-grid staff-website-charts">
        <AggregateChart title="Operating systems" rows={report.operating_systems.map(row=>({id:row.operating_system,label:row.operating_system||"Unknown",value:row.views}))}/>
        <AggregateChart title="Traffic sources" note="Recorded referrer types, not session acquisition. No referrer does not prove direct traffic." rows={report.sources.map(row=>({id:row.source,label:row.source,value:row.views}))}/>
      </div>
      <h2>Geographic Statistics</h2>
      <p className="admin-statistics-note">{report.geography.available?"Approximate country and region from local GeoIP data. Groups below five views are combined.":"Local GeoIP data is unavailable. Locations cannot be verified."}</p>
      <div className="statistics-chart-grid staff-website-charts">
        <AggregateChart title="Countries" rows={report.geography.countries.map(row=>({id:row.country,label:statisticsLabel(row.country,"country"),value:row.views}))}/>
        <AggregateChart title="States / regions" rows={report.geography.regions.map(row=>({id:row.region,label:row.region,value:row.views}))}/>
      </div>
      </>}
      {advanced&&<AdvancedAnalytics data={advanced} section={activeSection}/>}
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

function PostRanking({report}:{report:Report}){
  const extended=(report.statistics_level??0)>=2&&!!report.standard;
  const [search,setSearch]=useState("");
  const [sort,setSort]=useState("views");
  const [page,setPage]=useState(1);
  const rows=report.most_viewed_posts.filter(row=>!extended||row.post__title_en.toLowerCase().includes(search.toLowerCase())).sort((a,b)=>extended&&sort==="title"?a.post__title_en.localeCompare(b.post__title_en):b.views-a.views);
  const pages=Math.max(1,Math.ceil(rows.length/10));
  const current=extended?Math.min(page,pages):1;
  return <section className="admin-stat-card"><div className="admin-panel-heading"><div><h2>Most viewed posts</h2><p>Top {extended?50:10} currently public posts by recorded views.</p></div></div>
    {extended&&<div className="statistics-record-filters staff-ranking-filters"><label><input aria-label="Search posts" placeholder="Search posts..." value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/></label><Select aria-label="Sort posts" value={sort} options={[{value:"views",label:"Most viewed"},{value:"title",label:"Title A–Z"}]} onChange={e=>{setSort(e.target.value);setPage(1);}}/></div>}
    <div className="statistics-table-scroll" role="region" aria-label="Most viewed posts" tabIndex={0}><table className="statistics-table"><thead><tr><th>Post</th><th>Category</th><th>Views</th></tr></thead><tbody>{rows.slice((current-1)*10,current*10).map(row=><tr key={row.post_id}><td>{row.post__title_en}</td><td><StaffCategoryBadge category={row.post__category__slug}/></td><td>{<ResponsiveNumber value={row.views}/>}</td></tr>)}{!rows.length&&<tr><td colSpan={3}>No matching posts.</td></tr>}</tbody></table></div>
    {extended&&<div className="statistics-pagination"><span>Page {current} of {pages}</span><div><button type="button" className="admin-secondary-button" disabled={current<=1} onClick={()=>setPage(current-1)}>Previous</button><button type="button" className="admin-secondary-button" disabled={current>=pages} onClick={()=>setPage(current+1)}>Next</button></div></div>}</section>;
}
function StandardAnalytics({report,data,section}:{report:Report;data:Standard;section:string}){
  const growth=(value:number,previous:number|undefined)=>previous?((value-previous)*100/previous).toFixed(1)+"% vs preceding equal-duration period":"No comparable previous period";
  const cards:[string,number,string][]=[["Website views",report.views,growth(report.views,data.previous?.views)],["Visitor identities",report.visitor_identities,growth(report.visitor_identities,data.previous?.visitor_identities)],...Object.entries(data.engagement).map(([key,value]):[string,number,string]=>[key,value,"Retained records created in selected period"])];
  function exportReport(){
    const rows=[["Metric","Value"],["Start",report.start??"All history"],["End",report.end],...cards.map(([label,value])=>[label,String(value)]),...data.detailed_sources.map(row=>["Source: "+row.source,String(row.views)]),...data.popular_pages.map(row=>["Page: "+row.path,String(row.views)]),...Object.entries(data.category_engagement).flatMap(([category,values])=>Object.entries(values).map(([metric,value])=>[category+" "+metric,String(value)]))];
    const csv=rows.map(row=>row.map(value=>'"'+value.replaceAll('"','""')+'"').join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const link=document.createElement("a");link.href=url;link.download="website-statistics.csv";link.click();URL.revokeObjectURL(url);
  }
  return <>{section==="Engagement"&&<><h2 id="stats-engagement">Standard Analytics</h2><StatisticsCardGrid className="statistics-metric-grid" label="Period comparison and engagement">{cards.map(([label,value,note])=><article key={label} className="statistics-metric statistics-metric-content"><div className="statistics-metric-body"><span className="statistics-card-label">{label}</span><strong className="statistics-card-value">{typeof value==="number"?<ResponsiveNumber value={value}/>:String(value??"N/A")}</strong><small className="statistics-card-note">{note}</small></div></article>)}</StatisticsCardGrid></>}
  {section==="Traffic"&&<>{data.previous&&<AggregateChart title="Website traffic comparison" note="Current and preceding equal-duration periods" rows={[{id:"current",label:"Current period",value:report.views},{id:"previous",label:"Previous period",value:data.previous.views}]}/>}<div className="statistics-chart-grid"><AggregateChart title="Detailed referral sources" rows={data.detailed_sources.map(row=>({id:row.source,label:row.source,value:row.views}))}/></div></>}{section==="Content"&&<div className="statistics-chart-grid"><AggregateChart title="Popular public pages" rows={data.popular_pages.slice(0,10).map(row=>({id:row.path,label:row.path,value:row.views}))}/></div>}
  {section==="Engagement"&&<section className="admin-stat-card"><div className="admin-panel-heading"><h2>Category engagement</h2><button type="button" className="admin-secondary-button" onClick={exportReport}>Export CSV</button></div><div className="statistics-table-scroll"><table className="statistics-table"><thead><tr><th>Category</th>{Object.keys(data.engagement).map(key=><th key={key}>{key}</th>)}</tr></thead><tbody>{Object.entries(data.category_engagement).map(([category,values])=><tr key={category}><td>{category}</td>{Object.keys(data.engagement).map(key=><td key={key}>{<ResponsiveNumber value={values[key]??0}/>}</td>)}</tr>)}</tbody></table></div></section>}</>;
}

function AdvancedAnalytics({data,section}:{data:Advanced;section:string}){
 const groups:[string,string,[string,number|null|string|undefined][]][]=[
 ["behaviour","Measured visitor behaviour",[["Registered visitor accounts",data.registered_visitors],["Anonymous visitor identities",data.anonymous_visitors],["Total registered users",data.registered_users],["New registrations",data.new_registrations],["Newsletter subscribers",data.newsletter_subscribers],["Recent visitor identities",data.recent_visitors],["Measured page visits",data.activity.measured_page_visits],["Observed sessions",data.activity.measured_sessions],["Average engagement seconds",data.activity.average_engagement_seconds],["Average session span seconds",data.activity.average_observed_session_seconds],["Average scroll percent",data.activity.average_scroll_percent]]],
 ["retention","Rolling active visitor identities",Object.entries(data.windows).map(([days,value])=>[days+" day window",value])],
 ["usage","Website usage",[["Tool runs",data.activity.tool_runs],["Guide samples",data.activity.guide_samples],["Guide read confirmations",data.activity.guide_completion_confirmations],["Video samples",data.activity.video_samples],["YouTube samples",data.activity.youtube_samples],["Scheme external clicks",data.activity.scheme_external_clicks]]]
 ];
 return <>{groups.filter(([id])=>id===section.toLowerCase()).map(([id,title,cards])=><section key={id} id={"stats-"+id} className="statistics-stack"><h2>{title}</h2><StatisticsCardGrid className="statistics-metric-grid" label={title}>{cards.map(([label,value])=><article key={label} className="statistics-metric statistics-metric-website"><div className="statistics-metric-body"><span className="statistics-card-label">{label}</span><strong className="statistics-card-value">{typeof value==="number"?<ResponsiveNumber value={value}/>:"N/A"}</strong><small className="statistics-card-note">Aggregate recorded data</small></div></article>)}</StatisticsCardGrid></section>)}{section==="Retention"&&<section className="admin-stat-card staff-retention-card"><div className="admin-panel-heading"><div><h2>Exact-day visitor retention</h2><p>First-recorded visitor identities, last 60 complete IST days.</p></div></div><div className="statistics-table-scroll"><table className="statistics-table staff-retention-table"><thead><tr><th>Return day</th><th>Eligible</th><th>Returned</th><th>Rate</th></tr></thead><tbody>{data.retention.map(row=><tr key={row.day}><td>D{row.day}</td><td><ResponsiveNumber value={row.eligible}/></td><td><ResponsiveNumber value={row.returned}/></td><td>{row.percentage===null?"N/A":row.percentage+"%"}</td></tr>)}</tbody></table></div></section>}{section==="Data Quality"&&<><AggregateChart title="Traffic anomaly review" note={data.anomaly.alert+" · heuristic, not outage detection"} rows={[{id:"baseline",label:"Prior seven-day median",value:data.anomaly.baseline},{id:"yesterday",label:"Yesterday",value:data.anomaly.yesterday}]}/><h2 id="stats-data-quality">Data Quality</h2><AggregateChart title="Location measurement coverage" rows={[{id:"located",label:"Located views",value:data.quality.geolocated_views},{id:"unknown",label:"Unknown location",value:data.quality.unknown_location_views}]}/><p>Auth-wide registration and newsletter totals are unavailable in this scoped report. Anonymous and registered visitor counts may overlap.</p><p className="admin-statistics-note">{String(data.activity.definition??"Optional measurements only.")}</p></>}</>;
}
