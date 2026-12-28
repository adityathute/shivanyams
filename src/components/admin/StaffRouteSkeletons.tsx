import type { ReactNode } from "react";
import { ArrowLeftIcon } from "shivanya-ui";
import { RefreshGlyph } from "./RefreshGlyph";
import { StaffReportSkeleton, StaffListSkeleton, StaffLoadingFooter } from "./AdminLoadingSkeleton";
import { PostTableSkeleton } from "./PostManagementTable";
import { ManagementFilterSkeleton } from "./ManagementPageSkeleton";

function StaffLoadingShell({title,description,children,workspaceClass=""}:{title:string;description:string;children:ReactNode;workspaceClass?:string}){
  return <main className={"admin-page "+workspaceClass} aria-busy="true" aria-label={"Loading "+title}><div className="admin-shell"><header className="admin-topbar"><div><span className="admin-eyebrow">SHIVANYAMS</span><h1>{title}</h1><p>{description}</p></div><div className="admin-top-actions" aria-hidden="true"><span className="admin-secondary-button"><ArrowLeftIcon size={16}/><span>Back to Manage Site</span></span><span className="admin-secondary-button"><RefreshGlyph size={16}/></span></div></header>{children}</div></main>;
}
export function StaffWebsiteStatisticsSkeleton(){
  return <StaffLoadingShell title="Website Statistics" description="Monitor aggregate public website traffic and content performance." workspaceClass="statistics-workspace staff-website-statistics"><ManagementFilterSkeleton count={1}/><StaffReportSkeleton kind="website"/></StaffLoadingShell>;
}
export function StaffRevisionsSkeleton(){
  return <StaffLoadingShell title="Propose Revision" description="Only permitted posts are listed. Live content stays unchanged until administrator publication." workspaceClass="staff-submissions staff-revisions"><section className="admin-post-panel"><ManagementFilterSkeleton count={3} search/><PostTableSkeleton staff variant="revisions" actions={1}/><StaffLoadingFooter/></section></StaffLoadingShell>;
}
export function StaffSeoSkeleton(){
  return <StaffLoadingShell title="SEO" description="Published content in your assigned categories."><section className="admin-post-panel"><div className="admin-panel-heading"><h2>Published posts</h2></div><ManagementFilterSkeleton count={3} search/><StaffListSkeleton headings={["Post","Category","Updated","Actions"]} actions={2}/><StaffLoadingFooter/></section></StaffLoadingShell>;
}
