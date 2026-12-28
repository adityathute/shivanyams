"use client";
import { ManagementPageSkeleton } from "@/components/admin/ManagementPageSkeleton";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeftIcon } from "shivanya-ui";
import { StatisticsAccess } from "../../statistics/StatisticsAccess";
import { SeoCorrectionQueue } from "../../../../components/admin/SeoCorrectionQueue";
import { AdminNotificationCount, useAdminNotificationCounts } from "../../../../components/admin/AdminNotificationCount";

function SeoReviewPage({accountId}:{accountId:string}){
  const [countRevision,setCountRevision]=useState(0);
  const counts=useAdminNotificationCounts(accountId,"admin",countRevision);
  return <div className="seo-dashboard-layout">
    <header className="admin-topbar management-compact-header">
      <div><span className="admin-eyebrow">SHIVANYAMS SEO MANAGEMENT</span><h1>SEO Review Queue <AdminNotificationCount count={counts.seo} label="pending SEO reviews"/></h1><p>Review SEO-only corrections without changing post content versions.</p></div>
      <div className="admin-top-actions seo-review-header-actions"><Link aria-label="Back to Dashboard" title="Back to Dashboard" className="admin-secondary-button management-back-button management-icon-back" href="/admin"><ArrowLeftIcon size={16} decorative/><span className="management-back-full">Back to Dashboard</span><span className="management-back-short">Back</span></Link></div>
    </header>
    <SeoCorrectionQueue admin pendingCount={counts.seo} onRefreshCounts={()=>setCountRevision(value=>value+1)}/>
  </div>;
}
export default function Page(){return <StatisticsAccess loadingFallback={<ManagementPageSkeleton kind="seoReview"/>}>{accountId=><SeoReviewPage key={accountId} accountId={accountId}/>}</StatisticsAccess>;}
