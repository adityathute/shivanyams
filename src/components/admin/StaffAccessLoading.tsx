import { StaffDashboardSkeleton } from "./AdminLoadingSkeleton";
import { ManagementPageSkeleton } from "./ManagementPageSkeleton";
import { PostEditorSkeleton } from "./PostEditorSkeleton";
import { PreviewLoadingSkeleton } from "./PreviewLoadingSkeleton";
import { AchievementLoadingSkeleton } from "../achievements/AchievementLoadingSkeleton";
import { StaffWebsiteStatisticsSkeleton, StaffRevisionsSkeleton, StaffSeoSkeleton } from "./StaffRouteSkeletons";
import "../../styles/legacy/app/staff/staff-dashboard.css";
import "../../styles/legacy/app/staff/staff-statistics.css";
import "../../styles/legacy/app/admin/admin.css";

/** Public-safe placeholders only: never mount private route children before access is verified. */
export function StaffAccessLoading({pathname,redirecting=false}:{pathname:string|null;redirecting?:boolean}) {
  const route=pathname?.replace(/\/$/,"") ?? "/staff";
  if(!redirecting){
    if(route==="/staff")return <StaffDashboardSkeleton fullPage/>;
    if(route==="/staff/editor")return <PostEditorSkeleton/>;
    if(route.startsWith("/staff/preview/"))return <PreviewLoadingSkeleton/>;
    if(route==="/staff/achievements")return <AchievementLoadingSkeleton fullPage/>;
    if(route==="/staff/statistics")return <ManagementPageSkeleton kind="staffStatistics" staff/>;
    if(route==="/staff/website-statistics")return <StaffWebsiteStatisticsSkeleton/>;
    if(route==="/staff/submissions")return <ManagementPageSkeleton kind="mySubmissions" staff/>;
    if(route==="/staff/revisions")return <StaffRevisionsSkeleton/>;
    if(route==="/staff/content-hub")return <ManagementPageSkeleton kind="hub" staff/>;
    if(route==="/staff/seo")return <StaffSeoSkeleton/>;
    if(route==="/staff/seo/adsense-readiness")return <ManagementPageSkeleton kind="adsense" staff/>;
    if(route==="/staff/seo/corrections")return <ManagementPageSkeleton kind="seoReview" staff/>;
    const features = {"tags":"tags","contact-messages":"contact","comments":"comments","questions":"questions","reports":"reports"} as const;
    const feature=route.startsWith("/staff/features/")?route.split("/")[3]:"";
    const kind=features[feature as keyof typeof features];
    if(Object.hasOwn(features,feature)&&kind)return <ManagementPageSkeleton kind={kind} staff/>;
  }
  const title=route==="/staff/statistics"?"My Statistics":route==="/staff/website-statistics"?"Website Statistics":route==="/staff/submissions"?"My Submissions":route==="/staff/seo"?"SEO":route==="/staff/content-hub"?"Content Hub":"Manage Site";
  return <main className="admin-page" aria-busy="true"><div className="admin-shell"><header className="admin-topbar"><div><span className="admin-eyebrow">SHIVANYAMS</span><h1>{title}</h1><p role="status">{redirecting?"Returning to website…":"Checking workspace access…"}</p></div></header>{!redirecting&&<section className="admin-post-panel admin-post-skeleton" aria-hidden="true">{Array.from({length:5},(_,i)=><div key={i} className="admin-generic-loading-row"><span className="admin-post-placeholder"/><span className="admin-post-placeholder"/><span className="admin-post-placeholder"/></div>)}</section>}</div></main>;
}
