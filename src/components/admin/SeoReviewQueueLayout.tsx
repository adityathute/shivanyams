"use client";

import { ManagementPaginationNav } from "./ManagementPagination";
import { managementPageRange } from "@/lib/management-pagination-state";
import { ChevronDownIcon } from "shivanya-ui";

export const SEO_REVIEW_PAGE_SIZE=10;

export function SeoReviewQueueFooter({page=1,total=0,disabled=false,onPage}:{page?:number;total?:number;disabled?:boolean;onPage?:(page:number)=>void}={}){
  const range=managementPageRange(total,SEO_REVIEW_PAGE_SIZE,page);
  return <div className="admin-table-footer seo-queue-pagination"><span>{disabled?"— corrections":range.first+"–"+range.end+" of "+total+" corrections"}</span><div className="admin-pagination"><span className="seo-queue-page-size">10 rows per page</span><ManagementPaginationNav page={range.page} pages={range.pages} disabled={disabled} onPage={onPage}/></div></div>;
}

export function SeoReviewQueueSkeleton(){
  return <div className="seo-compact-review-loading" role="status" aria-label="Loading SEO corrections"><p className="seo-queue-count"><span className="admin-post-placeholder seo-queue-bone" style={{width:"80px"}}/></p>{Array.from({length:SEO_REVIEW_PAGE_SIZE},(_,index)=><article className="seo-audit-check seo-review-card seo-compact-review-card admin-post-skeleton" key={index} aria-hidden="true"><div className="seo-review-heading"><div className="seo-review-copy"><span className="admin-post-placeholder seo-queue-bone" style={{width:"70%",height:13}}/><span className="admin-post-placeholder seo-queue-bone" style={{width:"45%"}}/></div><div className="seo-review-score"><span className="admin-post-placeholder seo-queue-bone" style={{width:58,height:16}}/><span className="admin-post-placeholder seo-queue-bone" style={{width:52}}/></div></div><div className="seo-compact-review-toolbar"><button className="seo-review-toggle" type="button" disabled>Review changes <ChevronDownIcon size={14} decorative/></button><div className="admin-top-actions seo-review-actions"><button className="admin-secondary-button" type="button" disabled>Reject</button><button className="admin-primary-button" type="button" disabled>Approve SEO</button></div></div></article>)}<SeoReviewQueueFooter disabled/></div>;
}
