"use client";

import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { formatAdminCategoryLabel } from "@/lib/admin-category-label";
import Link from "next/link";
import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon, DownloadIcon, Select } from "shivanya-ui";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
import { PostSortHeader } from "@/components/admin/PostSortHeader";
import { auditSortDirection, type AuditSort, type AuditSortField } from "@/lib/content-audit-sort";
import { PreviewAuditScoreButtons, PreviewActionIcon } from "@/components/admin/PreviewAuditActions";
import "./content-audit.css";

export const AUDIT_PAGE_SIZES = [15,30,50,100] as const;
export const AUDIT_PRIORITIES = ["High","Review","No flags"] as const;
type Tab = "posts" | "tags";
type PageSize = (typeof AUDIT_PAGE_SIZES)[number];

export function AuditPageHeader({loading=false}:{loading?:boolean}={}){
  const backClass="admin-secondary-button management-back-button audit-back";
  const backContent=<><ArrowLeftIcon size={16} decorative/><span>Back to Dashboard</span></>;
  return <header className="admin-topbar audit-page-header"><div><span className="admin-eyebrow">SHIVANYAMS SEO MANAGEMENT</span><h1>Content Quality Audit</h1><p>Read-only published post and tag review.</p></div><div className="admin-top-actions audit-header-actions">{loading?<span className={backClass} aria-hidden="true">{backContent}</span>:<Link href="/admin" className={backClass} aria-label="Back to Dashboard" title="Back to Dashboard">{backContent}</Link>}</div></header>;
}
export function AuditOverviewHeading({busy=false,disabled=false,onRefresh}:{busy?:boolean;disabled?:boolean;onRefresh?:()=>void}={}){
  return <div className="admin-panel-heading audit-overview-heading"><div><h2>Content audit overview</h2><p>Manual full-catalogue comparison. Filter individual posts or select a batch after completion.</p></div><button type="button" className="admin-secondary-button audit-refresh" disabled={disabled||busy} aria-busy={busy} aria-label="Refresh content audit" title="Refresh content audit" onClick={onRefresh}><RefreshGlyph size={16} spinning={busy}/><span>Refresh</span></button></div>;
}
export function AuditLimitations(){
  return <p className="audit-note audit-limitations">Advisory findings, not Google or AdSense scores. Manual factual, link and translation verification required. Interactive limit: 1,500 posts; use CLI for larger catalogues.</p>;
}
export function AuditFilterSelect({label,value,options,onChange,disabled=false}:{label:string;value:string;options:{value:string;label:string}[];onChange?:(value:string)=>void;disabled?:boolean}){
  return <div className="audit-filter-select"><Select size="sm" fullWidth aria-label={label} value={value} disabled={disabled} options={options} onChange={event=>onChange?.(event.target.value)}/></div>;
}
export function AuditToolbar({tab="posts",query="",category="",priority="",categories=[],count=0,disabled=false,onTab,onQuery,onCategory,onPriority,onExport}:{tab?:Tab;query?:string;category?:string;priority?:string;categories?:string[];count?:number;disabled?:boolean;onTab?:(value:Tab)=>void;onQuery?:(value:string)=>void;onCategory?:(value:string)=>void;onPriority?:(value:string)=>void;onExport?:(format:"csv"|"json")=>void}={}){
  return <div className="audit-toolbar" data-tab={tab}>
    <div className="audit-tabs" aria-label="Audit view"><button type="button" disabled={disabled} aria-pressed={tab==="posts"} onClick={()=>onTab?.("posts")}>Post audit</button><button type="button" disabled={disabled} aria-pressed={tab==="tags"} onClick={()=>onTab?.("tags")}>Tag audit</button></div>
    <ManagementSearch className="audit-toolbar-search" aria-label={tab==="posts"?"Search posts":"Search tags"} placeholder={tab==="posts"?"Title, slug, ID or tag":"Search tags"} value={query} disabled={disabled} onValueChange={value=>onQuery?.(value)}/>
    {tab==="posts"&&<><AuditFilterSelect label="Category" value={category} disabled={disabled} onChange={onCategory} options={[{value:"",label:"All categories"},...categories.map(value=>({value,label:formatAdminCategoryLabel(value)}))]}/><AuditFilterSelect label="Priority" value={priority} disabled={disabled} onChange={onPriority} options={[{value:"",label:"All priorities"},...AUDIT_PRIORITIES.map(value=>({value,label:value}))]}/></>}
    <div className="audit-toolbar-export" title={tab==="posts"?"Exports selected posts if selected, otherwise filtered posts.":"Exports filtered tags."}>
      {(["csv","json"] as const).map(format=><button key={format} type="button" className="admin-secondary-button" disabled={disabled||count===0} aria-label={"Export "+(tab==="tags"?"tags ":"")+format.toUpperCase()+" ("+count+")"} onClick={()=>onExport?.(format)}><DownloadIcon size={14}/><span><span className="audit-export-prefix">Export </span>{format.toUpperCase()} ({disabled?"—":count})</span></button>)}
    </div>
  </div>;
}
function AuditBoundaryIcon({last=false}:{last?:boolean}={}){
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={last?"m6 6 6 6-6 6m7-12 6 6-6 6":"m11 6-6 6 6 6m7-12-6 6 6 6"}/></svg>;
}
export function AuditPagination({pageSize=15,current=0,total=0,disabled=false,onSize,onPage}:{pageSize?:PageSize;current?:number;total?:number;disabled?:boolean;onSize?:(size:PageSize)=>void;onPage?:(page:number)=>void}={}){
  const pages=Math.max(1,Math.ceil(total/pageSize));
  const first=total?current*pageSize+1:0;
  const last=Math.min(total,(current+1)*pageSize);
  const atFirst=disabled||current===0;
  const atLast=disabled||current+1>=pages;
  return <div className="audit-pagination audit-pagination-controls"><small className="audit-page-range">{disabled?"— results":first+"–"+last+" of "+total+" results"}</small><div className="audit-page-size"><span>Rows per page</span><AuditFilterSelect label="Rows per page" value={String(pageSize)} disabled={disabled} options={AUDIT_PAGE_SIZES.map(size=>({value:String(size),label:String(size)}))} onChange={value=>{const size=Number(value);if(AUDIT_PAGE_SIZES.includes(size as PageSize))onSize?.(size as PageSize);}}/></div><nav className="audit-page-nav" aria-label="Audit pagination">
    <button type="button" className="admin-secondary-button audit-page-boundary" aria-label="First page" title="First page" disabled={atFirst} onClick={()=>onPage?.(0)}><AuditBoundaryIcon/></button>
    <button type="button" className="admin-secondary-button" aria-label="Previous page" disabled={atFirst} onClick={()=>onPage?.(current-1)}><ChevronLeftIcon size={14} decorative/><span>Previous</span></button>
    <small aria-live={disabled?"off":"polite"}>{disabled?"— / —":(current+1)+" / "+pages}</small>
    <button type="button" className="admin-secondary-button" aria-label="Next page" disabled={atLast} onClick={()=>onPage?.(current+1)}><span>Next</span><ChevronRightIcon size={14} decorative/></button>
    <button type="button" className="admin-secondary-button audit-page-boundary" aria-label="Last page" title="Last page" disabled={atLast} onClick={()=>onPage?.(pages-1)}><AuditBoundaryIcon last/></button>
  </nav></div>;
}
function Bone({width="70%",height="12px"}:{width?:string;height?:string}={}){
  return <span className="admin-post-placeholder audit-loading-bone" style={{width,height}} aria-hidden="true"/>;
}
export function AuditSummarySkeleton(){
  return <><div className="audit-summary admin-post-skeleton" aria-busy="true">{["Published posts",...AUDIT_PRIORITIES,"Normalized tags"].map(label=><div className="audit-stat" key={label}><small>{label}</small><strong><Bone width="48px" height="1em"/></strong></div>)}</div><p className="audit-note audit-loading-date admin-post-skeleton"><Bone width="300px"/></p></>;
}
export function AuditPostHeaders({sort=null,onSort,disabled=false}:{sort?:AuditSort;onSort?:(field:AuditSortField)=>void;disabled?:boolean}={}){
  return <><th scope="col">Post</th><th scope="col">Category</th>{([["Priority","priority"],["Repeated","repeated"],["Tags","tags"]] as const).map(([label,field])=><PostSortHeader key={field} label={label} direction={auditSortDirection(sort,field)} disabled={disabled} onClick={()=>onSort?.(field)}/>)}<th scope="col">Actions</th></>;
}
export function AuditResultsSkeleton(){
  return <section className="admin-post-panel audit-panel audit-results-panel audit-loading-panel" aria-busy="true" aria-label="Loading content audit results"><AuditToolbar disabled/><div className="statistics-table-scroll audit-table-wrap admin-post-skeleton"><table className="statistics-table audit-table audit-post-table" aria-hidden="true"><thead><tr><th><input type="checkbox" disabled aria-label="Select current page"/></th><AuditPostHeaders disabled/></tr></thead><tbody>{Array.from({length:AUDIT_PAGE_SIZES[0]},(_,index)=><tr key={index}><td><input type="checkbox" disabled aria-label="Loading row"/></td><td className="audit-post-name"><Bone width="80%" height="14px"/><small><Bone width="60%" height="11px"/></small></td><td><Bone width="65%"/></td><td><span className="audit-priority"><Bone width="32px"/></span></td><td><Bone width="16px"/></td><td><Bone width="16px"/></td><td><div className="audit-row-actions"><PreviewAuditScoreButtons disabled/><button type="button" disabled className="admin-secondary-button"><PreviewActionIcon name="edit"/>Edit post</button></div></td></tr>)}</tbody></table></div><AuditPagination disabled/></section>;
}
export function ContentAuditSkeleton(){
  return <main className="admin-page statistics-workspace" aria-busy="true" aria-label="Loading Content Quality Audit"><div className="admin-shell"><div className="seo-dashboard-layout content-audit admin-content-audit audit-loading-panel"><AuditPageHeader loading/><section className="admin-post-panel audit-panel"><AuditOverviewHeading disabled/><AuditSummarySkeleton/><AuditLimitations/></section><AuditResultsSkeleton/></div></div></main>;
}
