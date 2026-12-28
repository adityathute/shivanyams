"use client";

import { ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { ArrowLeftIcon, Select } from "shivanya-ui";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
import { WebsiteAuditHeading } from "./WebsiteAuditHeading";
import "../../../styles/legacy/app/admin/admin.css";
import "../statistics/statistics.css";
import "./external-seo-metrics.css";
import "./page-rankings.css";
import "./index-coverage.css";
import "./website-seo-skeleton.css";

function Bone({ width="100%", height="12px" }: {width?:string; height?:string}={}) {
  return <span aria-hidden="true" className="admin-post-placeholder seo-skeleton-bone" style={{width,height}}/>;
}
const facts=["Sampled pages", "Sitemap URLs", "Audit origin", "Last checked"];
const statuses=["Passed", "Warnings", "Failed", "Critical", "Not verified", "Not applicable"];

export function AuditOverviewSkeleton() {
  return <div className="seo-compact-overview-grid admin-post-skeleton seo-matched-skeleton" role="status" aria-label="Loading website audit overview" aria-busy="true">
    <div className="seo-audit-summary"><div className="seo-audit-ring"><div className="seo-skeleton-ring"/></div><div className="seo-audit-summary-copy"><h3><Bone width="35%" height="1em"/></h3><p>Provisional weighted SEO score · <span className="seo-inline-bone"><Bone width="2ch"/></span> checks</p><strong><Bone width="55%" height="1em"/></strong><div className="seo-audit-coverage"><span>Verified audit coverage</span><strong><Bone width="32px" height="1em"/></strong></div><progress max={100} value={0} aria-hidden="true"/><small>Unverified and non-applicable checks do not contribute to the score.</small></div></div>
    <div className="seo-website-facts">{facts.map((label,index)=><div key={label}><small>{label}</small><strong><Bone width={index<2?"55px":"78%"} height="1em"/></strong>{index===3&&<small>Saved report</small>}</div>)}</div>
  </div>;
}
export function AuditChecksSkeleton() {
  return <div className="seo-audit-checks admin-post-skeleton seo-matched-skeleton" role="status" aria-busy="true" aria-label="Loading website audit checks">
    <div className="seo-audit-count-grid">{statuses.map(label=><button type="button" disabled className="seo-audit-count" key={label}><strong><Bone width="30px" height="1em"/></strong><span>{label}</span></button>)}</div>
    <div className="seo-audit-filters"><div className="seo-audit-tabs">{["All checks","Improve (—)","Passed","Unverified"].map((label,index)=><button type="button" disabled aria-pressed={index===1} key={label}>{label}</button>)}</div><div className="seo-audit-search"><ManagementSearch className="seo-audit-search-box" disabled placeholder="Search checks…" aria-label="Search audit checks"/><Select size="sm" fullWidth disabled aria-label="Audit category" value="all" onChange={()=>{}} options={[{value:"all",label:"All categories"}]}/></div></div>
    <div className="seo-audit-results"><article className="seo-audit-check"><div className="seo-audit-check-head"><div><small><Bone width="120px" height="1em"/></small><h4><Bone width="160px" height="1em"/></h4></div><span className="seo-audit-status"><Bone width="48px" height="1em"/></span></div><p><Bone width="80%" height="1em"/></p></article></div>
  </div>;
}
function MetricSkeleton({labels}:{labels:string[]}) {
  return <div className="seo-metric-tiles">{labels.map(label=><div key={label} className="seo-metric-tile"><small>{label}</small><strong><Bone width="52px" height="1em"/></strong></div>)}</div>;
}
function MeasurementHeading({title,description}:{title:string;description:string}){
  return <div className="seo-metric-card-heading seo-flow-heading seo-measurement-heading"><button type="button" disabled className="admin-secondary-button seo-metric-load seo-heading-action"><RefreshGlyph size={15}/><span>Refresh</span></button><h3>{title}</h3><p>{description}</p></div>;
}
function MeasurementFooter(){
  return <footer className="seo-metric-footer"><div><small>Last retrieved</small><strong><Bone width="80%" height="1em"/></strong></div><div><small>Next eligible refresh</small><strong><Bone width="80%" height="1em"/></strong></div><span className="seo-report-policy">Saved report · Daily refresh</span></footer>;
}
function ReportSkeleton({title,description,labels,inspection=false}:{title:string;description:string;labels:string[];inspection?:boolean}) {
  return <article className="seo-external-card seo-measurement-card"><MeasurementHeading title={title} description={description}/>{inspection?<><strong className="seo-index-verdict"><Bone width="80%" height="1em"/></strong><dl>{labels.map(label=><div key={label}><dt>{label}</dt><dd><Bone width="65%" height="1em"/></dd></div>)}</dl></>:<MetricSkeleton labels={labels}/>}<MeasurementFooter/></article>;
}
export function ExternalMetricsSkeleton() {
  return <section className="admin-post-panel seo-website-panel seo-external-panel admin-post-skeleton seo-matched-skeleton" role="status" aria-busy="true" aria-label="Loading saved Google reports">
    <div className="admin-panel-heading seo-metrics-heading seo-flow-heading"><button type="button" disabled className="admin-secondary-button seo-heading-action seo-metric-load"><RefreshGlyph size={15}/><span>Refresh all</span></button><h2>Search performance and real measurements</h2><p>Saved Google reports · daily refresh when opened</p></div>
    <div className="seo-external-grid seo-persistent-grid seo-overview-grid"><ReportSkeleton title="Google Search Console" description="Finalized 30-day web-search property totals." labels={["Clicks","Impressions","CTR","Average position"]}/><ReportSkeleton title="Homepage index inspection" description="Google’s stored homepage index status, not sitewide coverage." labels={["Indexing","Robots.txt","Canonical","Last crawl"]} inspection/><ReportSkeleton title="Chrome UX Report" description="Mobile real-user measurements at the 75th percentile." labels={["LCP","INP","CLS","TTFB"]}/></div>
    <section className="seo-external-card seo-pagespeed-panel" data-device="pagespeed"><div className="seo-metric-card-heading seo-flow-heading"><button type="button" disabled className="admin-secondary-button seo-metric-load seo-heading-action seo-mobile-device-refresh"><RefreshGlyph size={15}/><span>Refresh</span></button><h3>PageSpeed Insights</h3></div><div className="seo-audit-tabs seo-device-tabs" aria-hidden="true"><button type="button" disabled aria-pressed="true">Mobile</button><button type="button" disabled aria-pressed="false">Desktop</button></div><div className="seo-pagespeed-grid">{["Mobile","Desktop"].map((label,index)=><article className="seo-external-card seo-measurement-card seo-device-card" data-device={index===0?"pagespeed":"pagespeed-desktop"} key={label}><MeasurementHeading title={label} description={label+" homepage Lighthouse lab test."}/><div className="seo-lighthouse-scores">{["Performance","Accessibility","SEO"].map(title=><div className="seo-lighthouse-score" key={title}><div className="seo-skeleton-ring"/><strong>{title}</strong></div>)}</div><MetricSkeleton labels={["Lab LCP","Lab CLS","Total blocking time","Speed index"]}/><MeasurementFooter/></article>)}</div></section>
    <article className="admin-post-panel seo-website-panel seo-page-rankings"><h2>Google page rankings</h2><div className="seo-ranking-summary">{["Returned URLs","Current clicks","Current impressions","Current CTR","Current avg. position","URLs with current clicks"].map(label=><div className="seo-metric-tile" key={label}><small>{label}</small><strong><Bone width="52px" height="1em"/></strong></div>)}</div><div className="seo-ranking-filters"><ManagementSearch className="seo-ranking-search" disabled aria-label="Search page URLs" placeholder="Search post URL or slug"/><div className="seo-ranking-sort"><Bone height="40px"/></div><div className="seo-ranking-sort"><Bone height="40px"/></div></div>{[0,1,2].map(index=><Bone key={index} height="28px"/>)}<div className="seo-ranking-pagination"><small className="seo-ranking-page-count">— URLs</small><div className="seo-ranking-pagination-controls"><div className="seo-ranking-page-size"><Bone width="76px" height="34px"/></div><ManagementPaginationNav disabled/></div></div></article>
    <article className="seo-external-card"><h3>Google page indexing</h3><MetricSkeleton labels={["Total known pages","Indexed","Not indexed"]}/><Bone height="10px"/></article>
  </section>;
}
export function WebsiteSeoSkeleton() {
  return <main className="admin-page statistics-workspace" aria-busy="true" aria-label="Loading Website SEO"><div className="admin-shell"><div className="seo-dashboard-layout website-seo-workspace admin-post-skeleton seo-matched-skeleton">
    <header className="admin-topbar seo-flow-heading"><button type="button" disabled className="admin-secondary-button seo-heading-action seo-dashboard-back"><ArrowLeftIcon size={16}/><span>Back to Dashboard</span></button><span className="admin-eyebrow">SHIVANYAMS SEO MANAGEMENT</span><h1>Website SEO</h1><p>Read-only evidence-based website audit. Scores are advisory, not Google ranking scores.</p></header>
    <section className="admin-post-panel seo-website-panel seo-compact-overview"><WebsiteAuditHeading disabled/><AuditOverviewSkeleton/><div className="seo-combined-checks"><div className="admin-panel-heading"><div><h2>Website audit checks</h2><p>Filter verified findings, improvements and checks requiring further evidence.</p></div></div><AuditChecksSkeleton/></div><p className="seo-audit-note">Quick audit samples up to 21 public pages. Neither mode proves sitemap completeness, live rendering, real-user performance or editorial accuracy.</p></section><ExternalMetricsSkeleton/>
  </div></div></main>;
}
