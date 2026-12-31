"use client";

import { usePathname } from "next/navigation";
import { PostEditorSkeleton } from "@/components/admin/PostEditorSkeleton";
import { ManagementPageSkeleton } from "@/components/admin/ManagementPageSkeleton";
import { PreviewLoadingSkeleton } from "@/components/admin/PreviewLoadingSkeleton";
import { AchievementLoadingSkeleton } from "@/components/achievements/AchievementLoadingSkeleton";
import { CommandCenterSkeleton } from "./CommandCenterSkeleton";
import { LiveTerminalLoading } from "./live/LiveTerminal";
import { AdminInitialSkeleton } from "./AdminPostsSkeleton";
import { SeoAccessFallback } from "./seo/SeoAccessFallback";
import { ContentAuditSkeleton } from "./seo/content-audit/AuditLayout";
import { ManageStaffSkeleton } from "./staff/ManageStaffSkeleton";
import { HealthSkeleton } from "./vps-health/HealthSkeleton";
import { StatisticsRecordPageSkeleton } from "./statistics/StatisticsRecordPageSkeleton";
import { isRecordKey } from "./statistics/statistics-navigation";

const managementPages = {
  "/admin/tags":"tags", "/admin/notifications":"hub", "/admin/seo/adsense-readiness":"adsense",
  "/admin/seo/review":"seoReview", "/admin/contact-messages":"contact", "/admin/comments":"comments",
  "/admin/questions":"questions", "/admin/reports":"reports", "/admin/staff":"staff",
  "/admin/staff/review":"staffReview", "/admin/staff/statistics":"staffStatistics", "/admin/statistics":"statistics",
} as const;

/** Lightweight server-renderable fallback. Contains no account data or actions. */
export default function AdminRouteLoading() {
  const pathname = usePathname();
  // The parent segment may render before the child route's loading boundary.
  // Use the identical editor skeleton for every Add New Post loading phase.
  const route = pathname?.replace(/\/+$/, "") || "/admin";
  if (route === "/admin/add-post") return <PostEditorSkeleton creating />;
  if (route.startsWith("/admin/edit-post/")) return <PostEditorSkeleton isTools={route.split("/")[3] === "tools"} />;
  if (route.startsWith("/admin/preview/")) return <PreviewLoadingSkeleton/>;
  if (route === "/admin/terminal" || (process.env.NODE_ENV === "development" && (route === "/admin/live" || route === "/admin/live/demo"))) return <LiveTerminalLoading/>;
  if (route === "/admin") return <CommandCenterSkeleton/>;
  if (route === "/admin/posts") return <AdminInitialSkeleton/>;
  if (route === "/admin/achievements") return <AchievementLoadingSkeleton fullPage admin/>;
  if (route === "/admin/seo") return <SeoAccessFallback/>;
  if (route === "/admin/seo/content-audit") return <ContentAuditSkeleton/>;
  if (/^\/admin\/staff\/[^/]+\/manage$/.test(route)) return <ManageStaffSkeleton/>;
  if (route === "/admin/vps-health") return <HealthSkeleton fullPage/>;
  const metric = route.startsWith("/admin/statistics/records/") ? route.split("/")[4] : "";
  if (isRecordKey(metric)) return <StatisticsRecordPageSkeleton metric={metric}/>;
  const kind = managementPages[route as keyof typeof managementPages];
  if (Object.hasOwn(managementPages,route)&&kind) return <ManagementPageSkeleton kind={kind}/>;
  return <main className="admin-page" aria-busy="true" aria-label="Loading administration">
    <div className="admin-shell">
      <header className="admin-topbar"><div><span className="admin-eyebrow">SHIVANYAMS ADMINISTRATION</span><h1>Administration</h1><p role="status">Loading workspace…</p></div></header>
      <section className="admin-post-panel admin-post-skeleton" aria-hidden="true">
        <div className="admin-panel-heading"><div><span className="admin-post-placeholder" style={{display:"block",width:"120px",height:"16px"}}/></div></div>
        <div className="admin-generic-loading">{Array.from({length:5},(_,i)=><div className="admin-generic-loading-row" key={i}><span className="admin-post-placeholder"/><span className="admin-post-placeholder"/><span className="admin-post-placeholder"/></div>)}</div>
      </section>
    </div>
  </main>;
}
