"use client";

import { ManagementPageSize, ManagementPaginationNav } from "./ManagementPagination";
import { managementPageRange } from "@/lib/management-pagination-state";
import { ArrowRightIcon, ChevronDownIcon } from "shivanya-ui";

export const SEO_REVIEW_PAGE_SIZE=10;

export function SeoReviewQueueFooter({page=1,total=0,pageSize=SEO_REVIEW_PAGE_SIZE,disabled=false,onPage,onSize}:{page?:number;total?:number;pageSize?:number;disabled?:boolean;onPage?:(page:number)=>void;onSize?:(size:number)=>void}={}){
  const range=managementPageRange(total,pageSize,page);
  return <div className="admin-table-footer seo-queue-pagination" aria-busy={disabled}><span>{disabled?"— results":range.first+"–"+range.end+" of "+total+" results"}</span><div className="admin-pagination"><ManagementPageSize value={pageSize} options={[10,15,25,30,50,100]} disabled={disabled||!onSize} onChange={size=>onSize?.(size)}/><ManagementPaginationNav page={range.page} pages={range.pages} disabled={disabled} onPage={onPage}/></div></div>;
}

export function SeoReviewQueueSkeleton({pageSize=SEO_REVIEW_PAGE_SIZE,count=pageSize,status="pending_review",showCount=false}:{pageSize?:number;count?:number;status?:string;showCount?:boolean}={}){
  return <div className="seo-compact-review-loading" role="status" aria-label="Loading SEO corrections">{showCount&&<p className="seo-queue-count admin-post-skeleton"><span className="admin-post-placeholder seo-queue-bone" style={{width:84}}/></p>}{Array.from({length:count},(_,index)=><article className="seo-audit-check seo-review-card seo-compact-review-card admin-post-skeleton" key={index} aria-hidden="true"><div className="seo-review-heading"><div className="seo-review-copy"><span className="admin-post-placeholder seo-queue-bone" style={{width:"70%",height:13}}/><span className="admin-post-placeholder seo-queue-bone" style={{width:"45%"}}/></div><div className="seo-review-score"><strong className="seo-review-score-values"><span className="admin-post-placeholder seo-queue-bone" style={{width:20,height:17}}/><ArrowRightIcon size={14} decorative/><span className="admin-post-placeholder seo-queue-bone" style={{width:20,height:17}}/></strong><span className="admin-post-placeholder seo-queue-bone" style={{width:52}}/></div></div><div className="seo-compact-review-toolbar"><button className="seo-review-toggle" type="button" disabled><span>Review changes (–)</span><ChevronDownIcon size={14} decorative/></button>{status==="pending_review"&&<div className="admin-top-actions seo-review-actions"><button className="admin-secondary-button" type="button" disabled><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg><span>Reject</span></button><button className="admin-primary-button" type="button" disabled><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg><span>Approve SEO</span></button></div>}</div></article>)}<SeoReviewQueueFooter pageSize={pageSize} disabled/></div>;
}
