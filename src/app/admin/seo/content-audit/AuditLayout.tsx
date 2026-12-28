"use client";

import Link from "next/link";
import { ArrowLeftIcon, ChevronDownIcon, ChevronUpIcon } from "shivanya-ui";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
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
  return <div className="audit-filter-select"><select aria-label={label} value={value} disabled={disabled} onChange={event=>onChange?.(event.target.value)}>{options.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select><span className="audit-filter-chevrons" aria-hidden="true"><ChevronUpIcon size={12}/><ChevronDownIcon size={12}/></span></div>;
}
export function AuditToolbar({tab="posts",query="",category="",priority="",categories=[],count=0,disabled=false,onTab,onQuery,onCategory,onPriority,onExport}:{tab?:Tab;query?:string;category?:string;priority?:string;categories?:string[];count?:number;disabled?:boolean;onTab?:(value:Tab)=>void;onQuery?:(value:string)=>void;onCategory?:(value:string)=>void;onPriority?:(value:string)=>void;onExport?:(format:"csv"|"json")=>void}={}){
  return <div className="audit-toolbar" data-tab={tab}>
    <div className="audit-tabs" aria-label="Audit view"><button type="button" disabled={disabled} aria-pressed={tab==="posts"} onClick={()=>onTab?.("posts")}>Post audit</button><button type="button" disabled={disabled} aria-pressed={tab==="tags"} onClick={()=>onTab?.("tags")}>Tag audit</button></div>
    <input className="audit-toolbar-search" aria-label={tab==="posts"?"Search posts":"Search tags"} placeholder={tab==="posts"?"Title, slug, ID or tag":"Search tags"} value={query} disabled={disabled} onChange={event=>onQuery?.(event.target.value)}/>
    {tab==="posts"&&<><AuditFilterSelect label="Category" value={category} disabled={disabled} onChange={onCategory} options={[{value:"",label:"All categories"},...categories.map(value=>({value,label:value}))]}/><AuditFilterSelect label="Priority" value={priority} disabled={disabled} onChange={onPriority} options={[{value:"",label:"All priorities"},...AUDIT_PRIORITIES.map(value=>({value,label:value}))]}/></>}
    <div className="audit-toolbar-export" title={tab==="posts"?"Exports selected posts if selected, otherwise filtered posts.":"Exports filtered tags."}>
      {(["csv","json"] as const).map(format=><button key={format} type="button" className="admin-secondary-button" disabled={disabled||count===0} aria-label={"Export "+(tab==="tags"?"tags ":"")+format.toUpperCase()+" ("+count+")"} onClick={()=>onExport?.(format)}><span className="audit-export-prefix">Export </span>{format.toUpperCase()} ({disabled?"—":count})</button>)}
    </div>
  </div>;
}
export function AuditPagination({pageSize=15,current=0,total=0,disabled=false,onSize,onPage}:{pageSize?:PageSize;current?:number;total?:number;disabled?:boolean;onSize?:(size:PageSize)=>void;onPage?:(page:number)=>void}={}){
  const pages=Math.max(1,Math.ceil(total/pageSize));
  const first=total?current*pageSize+1:0;
  const last=Math.min(total,(current+1)*pageSize);
  return <div className="audit-pagination audit-pagination-controls"><small className="audit-page-range">{disabled?"— results":first+"–"+last+" of "+total+" results"}</small><div className="audit-page-size"><span>Rows per page</span><AuditFilterSelect label="Rows per page" value={String(pageSize)} disabled={disabled} options={AUDIT_PAGE_SIZES.map(size=>({value:String(size),label:String(size)}))} onChange={value=>{const size=Number(value);if(AUDIT_PAGE_SIZES.includes(size as PageSize))onSize?.(size as PageSize);}}/></div><div className="audit-page-nav"><button type="button" className="admin-secondary-button" disabled={disabled||current===0} onClick={()=>onPage?.(current-1)}>Previous</button><small>{disabled?"— / —":(current+1)+" / "+pages}</small><button type="button" className="admin-secondary-button" disabled={disabled||current+1>=pages} onClick={()=>onPage?.(current+1)}>Next</button></div></div>;
}
export function AuditActionIcon({kind}:{kind:"details"|"edit"}){
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{kind==="details"?<><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></>:<><path d="m14 5 5 5M4 20l4-1 12-12-4-4L4 15z"/></>}</svg>;
}
function Bone({width="70%",height="12px"}:{width?:string;height?:string}={}){
  return <span className="admin-post-placeholder audit-loading-bone" style={{width,height}} aria-hidden="true"/>;
}
export function AuditSummarySkeleton(){
  return <><div className="audit-summary admin-post-skeleton" aria-busy="true">{["Published posts",...AUDIT_PRIORITIES,"Normalized tags"].map(label=><div className="audit-stat" key={label}><small>{label}</small><strong><Bone width="48px" height="1em"/></strong></div>)}</div><p className="audit-note audit-loading-date admin-post-skeleton"><Bone width="300px"/></p></>;
}
export function AuditResultsSkeleton(){
  return <section className="admin-post-panel audit-panel audit-results-panel audit-loading-panel" aria-busy="true" aria-label="Loading content audit results"><AuditToolbar disabled/><div className="statistics-table-scroll audit-table-wrap admin-post-skeleton"><table className="statistics-table audit-table audit-post-table" aria-hidden="true"><thead><tr><th><input type="checkbox" disabled aria-label="Select current page"/></th>{["Post","Category","Priority","SEO / coverage","Repeated","Tags","Actions"].map(label=><th key={label}>{label}</th>)}</tr></thead><tbody>{Array.from({length:AUDIT_PAGE_SIZES[0]},(_,index)=><tr key={index}><td><input type="checkbox" disabled aria-label="Loading row"/></td><td className="audit-post-name"><Bone width="80%" height="14px"/><small><Bone width="60%" height="11px"/></small></td><td><Bone width="65%"/></td><td><span className="audit-priority"><Bone width="32px"/></span></td><td><div className="audit-score"><strong><Bone width="26px"/></strong><small><Bone width="70px" height="10px"/></small></div></td><td><Bone width="16px"/></td><td><Bone width="16px"/></td><td><div className="audit-row-actions"><button type="button" disabled className="admin-secondary-button"><AuditActionIcon kind="details"/>Details</button><button type="button" disabled className="admin-secondary-button"><AuditActionIcon kind="edit"/>Edit post</button></div></td></tr>)}</tbody></table></div><AuditPagination disabled/></section>;
}
export function ContentAuditSkeleton(){
  return <main className="admin-page statistics-workspace" aria-busy="true" aria-label="Loading Content Quality Audit"><div className="admin-shell"><div className="seo-dashboard-layout content-audit admin-content-audit audit-loading-panel"><AuditPageHeader loading/><section className="admin-post-panel audit-panel"><AuditOverviewHeading disabled/><AuditSummarySkeleton/><AuditLimitations/></section><AuditResultsSkeleton/></div></div></main>;
}
