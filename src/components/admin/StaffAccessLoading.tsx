import { StaffDashboardSkeleton, StaffReportSkeleton, StaffListSkeleton } from "./AdminLoadingSkeleton";
import "../../styles/legacy/app/staff/staff-dashboard.css";
import "../../styles/legacy/app/staff/staff-statistics.css";
import "../../styles/legacy/app/admin/admin.css";

/** Public-safe placeholders only: never mount private route children before access is verified. */
export function StaffAccessLoading({pathname,redirecting=false}:{pathname:string|null;redirecting?:boolean}) {
  const route=pathname?.replace(/\/$/,"") ?? "/staff";
  if(!redirecting && route==="/staff")return <StaffDashboardSkeleton fullPage/>;
  const title=route==="/staff/statistics"?"My Statistics":route==="/staff/website-statistics"?"Website Statistics":route==="/staff/submissions"?"My Submissions":route==="/staff/seo"?"SEO":route==="/staff/content-hub"?"Content Hub":"Manage Site";
  return <main className="admin-page" aria-busy="true"><div className="admin-shell"><header className="admin-topbar"><div><span className="admin-eyebrow">SHIVANYAMS</span><h1>{title}</h1><p role="status">{redirecting?"Returning to website…":"Checking workspace access…"}</p></div></header>{!redirecting&&(route==="/staff/statistics"?<StaffReportSkeleton/>:route==="/staff/seo"||route==="/staff/content-hub"?<section className="admin-post-panel"><StaffListSkeleton headings={["Post","Category","Updated","Actions"]}/></section>:<section className="admin-post-panel admin-post-skeleton" aria-hidden="true">{Array.from({length:5},(_,i)=><div key={i} className="admin-generic-loading-row"><span className="admin-post-placeholder"/><span className="admin-post-placeholder"/><span className="admin-post-placeholder"/></div>)}</section>)}</div></main>;
}
