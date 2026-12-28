"use client";

import { ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import "../../styles/legacy/app/admin/admin.css";
import { PostTableSkeleton } from "./PostManagementTable";

export function AdminLoadingSkeleton({ fullPage = false }: { fullPage?: boolean }) {
  const rows = <div className="admin-post-skeleton admin-generic-loading" role="status" aria-label="Loading management content" aria-busy="true">
    {Array.from({ length: 6 }, (_, index) => <div key={index} className="admin-generic-loading-row" aria-hidden="true">
      <span className="admin-post-placeholder" />
      <span className="admin-post-placeholder" />
      <span className="admin-post-placeholder" />
    </div>)}
  </div>;
  return fullPage ? <main className="admin-page"><div className="admin-shell"><div className="admin-post-skeleton admin-generic-loading-heading" aria-hidden="true"><span className="admin-post-placeholder" /></div><section className="admin-post-panel">{rows}</section></div></main> : rows;
}

function Placeholder({className=""}:{className?:string}) {
  return <span aria-hidden="true" className={"admin-post-placeholder staff-loading-placeholder "+className}/>;
}
export function StaffLoadingFooter({pageSize=15}:{pageSize?:number}) {
  return <div className="admin-table-footer" aria-hidden="true"><Placeholder className="staff-loading-caption"/><div className="admin-pagination"><span>{pageSize} rows</span><ManagementPaginationNav disabled/></div></div>;
}
export function StaffDashboardSkeleton({fullPage=false,pageSize=15,header=false}:{fullPage?:boolean;pageSize?:number;header?:boolean}) {
  const panel=<section className="admin-post-panel staff-workspace-posts" aria-busy="true">
    <div className="admin-panel-heading admin-dashboard-posts-heading"><div className="admin-dashboard-posts-heading-copy"><div className="staff-post-scope"><Placeholder className="staff-loading-control"/></div><p><Placeholder className="staff-loading-caption"/></p></div><div className="admin-toolbar-actions">{["Published posts","Total posts"].map(label=><div key={label} className="admin-posts-total"><Placeholder className="staff-loading-number"/><span>{label}</span></div>)}<Placeholder className="staff-loading-icon"/></div></div>
    <div className="admin-filters admin-dashboard-post-filters staff-workspace-filters"><Placeholder className="staff-loading-search"/><div className="admin-dashboard-desktop-filters">{Array.from({length:5},(_,i)=><Placeholder key={i} className="staff-loading-control"/>)}</div><span className="admin-dashboard-filter-trigger"><Placeholder className="staff-loading-control"/></span></div>
    <PostTableSkeleton staff pageSize={pageSize} actions={4}/><StaffLoadingFooter pageSize={pageSize}/>
  </section>;
  const heading=<header className="admin-topbar staff-workspace-header"><div><span className="admin-eyebrow">SHIVANYAMS STAFF WORKSPACE</span><h1>Welcome</h1><Placeholder className="staff-loading-caption"/></div><div className="admin-top-actions admin-dashboard-header-actions"><Placeholder className="staff-loading-control"/><Placeholder className="staff-loading-control"/></div></header>;
  return fullPage?<main className="admin-page staff-workspace"><div className="admin-shell">{heading}{panel}</div></main>:<>{header&&heading}{panel}</>;
}
export function StaffReportSkeleton({kind="personal"}:{kind?:"personal"|"website";}) {
  const metrics=(count:number)=><div className="staff-stat-metrics">{Array.from({length:count},(_,i)=><div key={i}><Placeholder className="staff-loading-caption"/><Placeholder className="staff-loading-number"/></div>)}</div>;
  const heading=(title:string)=><div className="admin-panel-heading"><div><h2>{title}</h2><Placeholder className="staff-loading-caption"/></div></div>;
  return <div role="status" aria-label="Loading statistics" aria-busy="true" className="staff-report-loading">
    {kind==="personal"?<><section className="admin-post-panel">{heading("Contributions in selected period")}{metrics(10)}</section><section className="admin-post-panel">{heading("Review performance")}{metrics(7)}</section><section className="admin-post-panel">{heading("Current submission status")}<StaffListSkeleton headings={["Status","All time","Created in period"]} count={6}/></section></>:<><h2>Main Statistics</h2><div className="statistics-metric-grid staff-compact-overview staff-loading-overview">{Array.from({length:3},(_,i)=><article key={i} className="statistics-metric statistics-metric-website"><div className="statistics-metric-body"><Placeholder className="staff-loading-caption"/><Placeholder className="staff-loading-number"/><Placeholder className="staff-loading-caption"/></div></article>)}</div><section className="admin-stat-card">{heading("Website Traffic")}<div className="statistics-chart-body staff-loading-chart">{[85,42,68,31,56,75].map((width,i)=><div key={i}><Placeholder className="staff-loading-caption"/><span className="admin-post-placeholder staff-loading-placeholder" style={{width:width+"%"}}/></div>)}</div></section></>}
  </div>;
}
export function StaffListSkeleton({headings,count=15,actions=1}:{headings:string[];count?:number;actions?:number}) {
  return <div className="admin-table-wrap" role="status" aria-label="Loading records" aria-busy="true"><table className="admin-post-table admin-post-skeleton admin-matched-table-skeleton" style={{minWidth:600}} aria-hidden="true"><thead><tr>{headings.map(label=><th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{Array.from({length:count},(_,i)=><tr key={i}>{headings.map((label,j)=><td key={j}>{label==="Actions"?<div className="admin-row-actions">{Array.from({length:actions},(_,a)=><Placeholder key={a} className="staff-loading-caption"/>)}</div>:<><Placeholder className={j===0?"staff-loading-caption":"staff-loading-cell"}/>{label==="Post"&&<Placeholder className="staff-loading-cell"/>}</>}</td>)}</tr>)}</tbody></table></div>;
}
