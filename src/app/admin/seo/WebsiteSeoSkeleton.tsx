import "./website-seo-skeleton.css";

function Bone({ width="100%", height="12px" }: {width?:string; height?:string}={}) {
  return <span aria-hidden="true" className="admin-post-placeholder seo-skeleton-bone" style={{width,height}}/>;
}
const facts=["Sampled pages", "Sitemap URLs", "Audit origin", "Last checked"];
const statuses=["Passed", "Warnings", "Failed", "Critical", "Not verified", "Not applicable"];

export function AuditOverviewSkeleton() {
  return <div className="seo-compact-overview-grid admin-post-skeleton seo-matched-skeleton" role="status" aria-label="Loading website audit overview" aria-busy="true">
    <div className="seo-audit-summary"><div className="seo-audit-ring"><div className="seo-skeleton-ring"/></div><div className="seo-audit-summary-copy"><Bone width="35%" height="18px"/><Bone width="85%"/><Bone width="58%"/><div className="seo-audit-coverage"><span>Verified audit coverage</span><Bone width="32px"/></div><Bone height="6px"/><Bone width="90%"/></div></div>
    <div className="seo-website-facts">{facts.map((label,index)=><div key={label}><small>{label}</small><Bone width={index<2?"55px":"78%"} height={index<2?"19px":"12px"}/>{index===3&&<Bone width="65%"/>}</div>)}</div>
  </div>;
}
export function AuditChecksSkeleton() {
  return <div className="seo-audit-checks admin-post-skeleton seo-matched-skeleton" role="status" aria-busy="true" aria-label="Loading website audit checks">
    <div className="seo-audit-count-grid">{statuses.map(label=><div className="seo-audit-count" key={label}><Bone width="30px" height="22px"/><span>{label}</span></div>)}</div>
    <div className="seo-audit-filters"><div className="seo-audit-tabs">{["All checks","Improve","Passed","Unverified"].map(label=><span className="admin-secondary-button" key={label}>{label}</span>)}</div><div className="seo-audit-search"><Bone width="100%" height="32px"/><Bone width="100%" height="32px"/></div></div>
    <div className="seo-audit-results">{[0,1].map(index=><article key={index} className="seo-audit-check"><div className="seo-audit-check-head"><div><Bone width="120px"/><Bone width="160px" height="15px"/></div><Bone width="60px" height="20px"/></div><p><Bone width="80%"/></p></article>)}</div>
  </div>;
}
function MetricSkeleton({labels}:{labels:string[]}) {
  return <div className="seo-metric-tiles">{labels.map(label=><div key={label} className="seo-metric-tile"><small>{label}</small><Bone width="52px" height="19px"/></div>)}</div>;
}
function ReportSkeleton({title,labels}:{title:string;labels:string[]}) {
  return <article className="seo-external-card seo-measurement-card"><h3>{title}</h3><Bone width="80%"/><MetricSkeleton labels={labels}/><Bone width="70%"/></article>;
}
export function ExternalMetricsSkeleton() {
  return <section className="admin-post-panel seo-website-panel seo-external-panel admin-post-skeleton seo-matched-skeleton" role="status" aria-busy="true" aria-label="Loading saved Google reports">
    <div className="admin-panel-heading seo-flow-heading"><span className="seo-heading-action"><Bone width="68px" height="28px"/></span><h2>Search performance and real measurements</h2><p>Saved Google reports · daily refresh when opened</p></div>
    <div className="seo-overview-grid"><ReportSkeleton title="Google Search Console" labels={["Clicks","Impressions","CTR","Average position"]}/><ReportSkeleton title="URL inspection" labels={["Indexing","Robots.txt","Canonical","Last crawl"]}/><ReportSkeleton title="Core Web Vitals" labels={["LCP","INP","CLS","TTFB"]}/></div>
    <section className="seo-external-card seo-pagespeed-panel" data-device="pagespeed"><h3>PageSpeed Insights</h3><div className="seo-pagespeed-grid">{["Mobile","Desktop"].map((label,index)=><article className="seo-external-card seo-device-card" data-device={index===0?"pagespeed":"pagespeed-desktop"} key={label}><h3>{label}</h3><div className="seo-lighthouse-scores">{["Performance","Accessibility","SEO"].map(title=><div className="seo-lighthouse-score" key={title}><div className="seo-skeleton-ring"/><strong>{title}</strong></div>)}</div><MetricSkeleton labels={["Lab LCP","Lab CLS","Total blocking time","Speed index"]}/></article>)}</div></section>
    <article className="admin-post-panel seo-website-panel seo-page-rankings"><h2>Google page rankings</h2><div className="seo-ranking-summary">{["Returned URLs","Current clicks","Current impressions","Current CTR","Current avg. position","URLs with current clicks"].map(label=><div className="seo-metric-tile" key={label}><small>{label}</small><Bone width="52px" height="19px"/></div>)}</div>{[0,1,2].map(index=><Bone key={index} height="28px"/>)}</article>
    <article className="seo-external-card"><h3>Google page indexing</h3><MetricSkeleton labels={["Total known pages","Indexed","Not indexed"]}/><Bone height="10px"/></article>
  </section>;
}
export function WebsiteSeoSkeleton() {
  return <main className="admin-page statistics-workspace" aria-busy="true" aria-label="Loading Website SEO"><div className="admin-shell"><div className="seo-dashboard-layout website-seo-workspace admin-post-skeleton seo-matched-skeleton">
    <header className="admin-topbar seo-flow-heading"><span className="seo-heading-action"><Bone width="100px" height="28px"/></span><span className="admin-eyebrow">SHIVANYAMS SEO MANAGEMENT</span><h1>Website SEO</h1><p>Read-only evidence-based website audit. Scores are advisory, not Google ranking scores.</p></header>
    <section className="admin-post-panel seo-website-panel seo-compact-overview"><div className="admin-panel-heading seo-flow-heading"><span className="seo-heading-action"><Bone width="60px" height="28px"/></span><h2>Website audit overview</h2><p>Technical, content and indexing evidence from public pages.</p></div><div className="seo-audit-mode"><span className="admin-secondary-button">Quick audit</span><span className="admin-secondary-button">Full website audit</span></div><AuditOverviewSkeleton/><div className="seo-combined-checks"><div className="admin-panel-heading"><div><h2>Website audit checks</h2><p>Filter verified findings, improvements and checks requiring further evidence.</p></div></div><AuditChecksSkeleton/></div></section><ExternalMetricsSkeleton/>
  </div></div></main>;
}
