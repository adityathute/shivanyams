"use client";

import { ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import "../../styles/legacy/app/admin/admin.css";
import { PostTableSkeleton } from "./PostManagementTable";
import { StaffTimelineHeading } from "./StaffContributionTimeline";
import { ManagementPageSize } from "./ManagementPagination";
import { Table } from "shivanya-ui";
import { ManagementAutoTable } from "./ManagementAutoTable";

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
function ReportFooter({size}:{size:number}){
  return <div className="admin-table-footer" aria-hidden="true"><span>— results</span><div className="admin-pagination"><ManagementPageSize value={size} options={[10,15,25,30,50,100]} disabled onChange={()=>{}}/><ManagementPaginationNav disabled/></div></div>;
}
export function StaffReportSkeleton({kind="personal",admin=false,showContributors=admin,pageSize=15,contributorsSize=15}:{kind?:"personal"|"website";admin?:boolean;showContributors?:boolean;pageSize?:number;contributorsSize?:number}) {
  const metrics=(count:number)=><div className="staff-stat-metrics">{Array.from({length:count},(_,i)=><div key={i}><Placeholder className="staff-loading-caption"/><strong className="staff-stat-value-placeholder"><Placeholder className="staff-loading-number"/></strong></div>)}</div>;
  const heading=(title:string)=><div className="admin-panel-heading"><div><h2>{title}</h2><Placeholder className="staff-loading-caption"/></div></div>;
  return <div role="status" aria-label="Loading statistics" aria-busy="true" className="staff-report-loading">
    {kind==="personal"?<>
      <section className="admin-post-panel">{heading("Contributions in selected period")}{metrics(10)}<p className="staff-stat-note"><Placeholder className="staff-loading-caption"/></p></section>
      <section className="admin-post-panel staff-contribution-timeline"><StaffTimelineHeading/><div className="staff-timeline-totals">{Array.from({length:3},(_,i)=><div key={i}><Placeholder className="staff-loading-caption"/><strong className="staff-stat-value-placeholder"><Placeholder className="staff-loading-number"/></strong></div>)}</div><div className="staff-timeline-legend" aria-hidden="true">{["Created drafts","Submission rounds","Publications"].map(label=><button key={label} disabled type="button">{label}</button>)}</div><div className="staff-timeline-chart staff-timeline-chart-loading" aria-hidden="true">{[38,66,49,80,56,90,70].map((height,i)=><span key={i} className="admin-post-placeholder" style={{height:height+"%"}}/>)}</div><div className="staff-timeline-details"><Placeholder className="staff-loading-caption"/></div></section>
      <section className="admin-post-panel staff-review-performance">{heading("Review performance")}{metrics(7)}<p className="staff-stat-note"><Placeholder className="staff-loading-caption"/></p></section>
      <section className="admin-post-panel">{heading("Current submission status")}<StaffStatisticsTableSkeleton headings={["Status","All time","Created in period"]} count={7}/><ReportFooter size={15}/></section>
      <section className="admin-post-panel">{heading("Category contributions")}<StaffStatisticsTableSkeleton headings={["Category","Total","New","Revisions","Now published"]} count={8}/><ReportFooter size={15}/></section>
      {showContributors&&<section className="admin-post-panel">{heading("Individual staff reports")}<StaffStatisticsTableSkeleton headings={["Staff member","Configuration","All-time proposals","Created in period","Now published from period","Report"]} count={contributorsSize}/><ReportFooter size={contributorsSize}/></section>}
      <section className="admin-post-panel">{heading("Contribution activity")}<StaffStatisticsTableSkeleton headings={["Post","Action","Revision",...(admin?["Performed by"]:[]),"Date (IST)"]} count={pageSize}/><ReportFooter size={pageSize}/></section>
    </>:<><h2>Main Statistics</h2><div className="statistics-metric-grid staff-compact-overview staff-loading-overview">{Array.from({length:3},(_,i)=><article key={i} className="statistics-metric statistics-metric-website"><div className="statistics-metric-body"><Placeholder className="staff-loading-caption"/><Placeholder className="staff-loading-number"/><Placeholder className="staff-loading-caption"/></div></article>)}</div><section className="admin-stat-card">{heading("Website Traffic")}<div className="statistics-chart-body staff-loading-chart">{[85,42,68,31,56,75].map((width,i)=><div key={i}><Placeholder className="staff-loading-caption"/><span className="admin-post-placeholder staff-loading-placeholder" style={{width:width+"%"}}/></div>)}</div></section></>}
  </div>;
}
function StaffStatisticsTableSkeleton({headings,count}:{headings:string[];count:number}) {
  return <ManagementAutoTable label="Loading statistics table" loading><Table.Head><Table.Row>{headings.map((label,i)=><Table.HeaderCell key={label} data-column={i?"number":undefined}>{label}</Table.HeaderCell>)}</Table.Row></Table.Head><Table.Body>{Array.from({length:count},(_,i)=><Table.Row key={i}>{headings.map((label,j)=><Table.Cell key={label} data-column={j?"number":undefined}><span className="admin-post-placeholder staff-stat-table-bone" data-long={j===0||undefined}/>{label==="Post"&&<span className="admin-post-placeholder staff-stat-table-bone"/>}</Table.Cell>)}</Table.Row>)}</Table.Body></ManagementAutoTable>;
}
export function StaffListSkeleton({headings,count=15,actions=1}:{headings:string[];count?:number;actions?:number}) {
  return <div className="admin-table-wrap" role="status" aria-label="Loading records" aria-busy="true"><table className="admin-post-table admin-post-skeleton admin-matched-table-skeleton" style={{minWidth:600}} aria-hidden="true"><thead><tr>{headings.map(label=><th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{Array.from({length:count},(_,i)=><tr key={i}>{headings.map((label,j)=><td key={j}>{label==="Actions"?<div className="admin-row-actions">{Array.from({length:actions},(_,a)=><Placeholder key={a} className="staff-loading-caption"/>)}</div>:<><Placeholder className={j===0?"staff-loading-caption":"staff-loading-cell"}/>{label==="Post"&&<Placeholder className="staff-loading-cell"/>}</>}</td>)}</tr>)}</tbody></table></div>;
}
