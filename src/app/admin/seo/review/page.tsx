"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "shivanya-ui";
import { StatisticsAccess } from "../../statistics/StatisticsAccess";
import { SeoCorrectionQueue } from "../../../../components/admin/SeoCorrectionQueue";
import { AdminNotificationCount, useAdminNotificationCounts } from "../../../../components/admin/AdminNotificationCount";

function SeoReviewPage({accountId}:{accountId:string}){
  const counts=useAdminNotificationCounts(accountId);
  return <div className="seo-dashboard-layout">
    <header className="admin-topbar">
      <div><span className="admin-eyebrow">SHIVANYAMS SEO MANAGEMENT</span><h1>SEO Review Queue <AdminNotificationCount count={counts.seo} label="pending SEO reviews"/></h1><p>Review SEO-only corrections without changing post content versions.</p></div>
      <div className="admin-top-actions seo-review-header-actions"><Link className="admin-secondary-button management-back-button" href="/admin/seo"><ArrowLeftIcon size={16} decorative/><span className="management-back-full">Back to SEO</span><span className="management-back-short">Back</span></Link><Link className="admin-secondary-button" href="/admin">Admin Dashboard</Link></div>
    </header>
    <SeoCorrectionQueue admin pendingCount={counts.seo}/>
  </div>;
}
export default function Page(){return <StatisticsAccess>{accountId=><SeoReviewPage key={accountId} accountId={accountId}/>}</StatisticsAccess>;}
