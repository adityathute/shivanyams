"use client";
import { ResponsiveNumber } from "./ResponsiveNumber";
import { PostSortHeader } from "./PostSortHeader";
import { useEffect, useState } from "react";
import { subscribeContentAuditUpdates } from "../../lib/admin-audit-actions";
import { nextPostSort,postSortDirection,type PostSortField } from "../../lib/post-management-sort";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import { getPortalApiUrl } from "../portal/category/CategoryGrid";
import { PostSeoAuditModal, type SeoAuditTarget } from "./PostSeoAuditModal";
import type { ReactNode } from "react";
import { formatAuthorName } from "../../lib/format-author-name";

const HEADINGS = ["Post", "Views", "Category", "Author", "Status", "Activity", "Published", "Last Changed", "Actions", "SEO Score", "Audit Score"];
const WIDTHS = [19, 5, 8, 8, 10, 5, 9, 9, 15, 6, 6];

const SORT_FIELDS:Record<string,PostSortField>={"Views":"views","SEO Score":"seo","Audit Score":"audit"};
export function PostTableColumns({sortOrder="updated",onSortChange}:{sortOrder?:string;onSortChange?:(value:string)=>void}={}) {
  return <><colgroup>{WIDTHS.map((width,index) => <col key={index} style={{width: width + "%"}}/>)}</colgroup>
    <thead><tr>{HEADINGS.map(label=>{
      const field=SORT_FIELDS[label],direction=field?postSortDirection(sortOrder,field):"none";
      return field&&onSortChange?<PostSortHeader key={label} label={label} direction={direction} onClick={()=>onSortChange(nextPostSort(sortOrder,field))}/>:<th key={label} scope="col">{label}</th>;
    })}</tr></thead></>;
}

export function SeoScore({ score, onOpen, label="SEO", priority, stale=false, checkedAt, documentOnly=false, indexed=false }: { score?: number | null; onOpen?: () => void; label?: "SEO"|"Content audit"; priority?: string; stale?:boolean; checkedAt?:string|null; documentOnly?:boolean; indexed?:boolean }) {
  if (typeof score !== "number" || !Number.isFinite(score)) return onOpen?<button type="button" className="seo-audit-score-button" aria-label={"Open "+label+" audit"} onClick={onOpen}>Audit</button>:<span aria-label={label+" score unavailable"}>—</span>;
  const value = Math.max(0, Math.min(100, score));
  const tone = priority==="High"?"poor":priority==="Review"?"warning":priority==="No flags"?"good":value >= 70 ? "good" : value >= 40 ? "warning" : "poor";
  const ring = <span className="admin-table-seo" data-tone={tone} title={value + "/100 · "+(label==="SEO"?"saved English weighted SEO checklist · provisional":(indexed?"Bounded indexed audit · full catalogue not refreshed · ":documentOnly?"Document-only audit · cross-post comparison pending · ":"last published content audit · ")+(priority??"advisory")+(checkedAt?" · "+new Date(checkedAt).toLocaleString("en-IN"):"")+(documentOnly?"":stale?" · Post changed since audit; refresh full audit":" · Saved snapshot"))}>
    <svg viewBox="0 0 42 42" width="48" height="48" role="img" aria-label={label+" score " + value + " out of 100"}>
      <circle cx="21" cy="21" r="17" stroke="currentColor" className="admin-table-seo-track" strokeWidth="2.7" fill="none"/>
      <circle cx="21" cy="21" r="17" stroke="currentColor" strokeWidth="2.7" fill="none" pathLength="100" strokeDasharray={value + " 100"} strokeLinecap="round" transform="rotate(-90 21 21)"/>
      <text x="21" y="25.8" textAnchor="middle" fontSize="14" fontWeight="700" fill="currentColor">{value}</text>
    </svg>
  </span>;
  return onOpen?<button type="button" className="seo-audit-score-button" aria-label={"View "+label+", score "+value+" out of 100"+(documentOnly?", document-only audit":stale?", stale snapshot":"")} onClick={onOpen} data-stale={stale&&!documentOnly||undefined}>{ring}{stale&&!documentOnly&&<small className="admin-audit-stale-label"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M5.5 7a8 8 0 0 1 13-2L20 12M4 12l1.5 7a8 8 0 0 0 13-2"/></svg>Recheck</small>}</button>:ring;
}

type TableRow = {
  key: string | number; title: string; slug: string; views?: number; author?: string; revisionAuthor?: string; publisher?: string | null;
  category: ReactNode; status: ReactNode; activity: ReactNode; published: ReactNode; updated: ReactNode;
  selection?: ReactNode; actions: ReactNode; seo?: number | null; subtitle?: string; auditTarget?: SeoAuditTarget; auditRevision?:string;
};

function ManagementDate({ value }: { value: ReactNode }) {
  if (typeof value !== "string") return <>{value}</>;
  const match = value.match(/^(.+?)[, ]+([0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?(?:\s*[ap]m)?)$/i);
  return match ? <><span>{match[1]}</span><span>{match[2]}</span></> : <>{value}</>;
}

type SavedScore={score:number|null;priority:string;stale?:boolean;checked_at?:string|null;document_only?:boolean;scope?:string};
export function PostManagementTable({ rows,refreshKey=0,sortOrder="updated",onSortChange }: { rows: TableRow[];refreshKey?:number;sortOrder?:string;onSortChange?:(value:string)=>void }) {
  const [audit,setAudit]=useState<{target:SeoAuditTarget;tab:"improve"|"content"}|null>(null);
  const ids=Array.from(new Set(rows.flatMap(row=>row.auditTarget?.kind==="post"?[row.auditTarget.id]:[]))).sort((a,b)=>a-b).join(",");
  const [auditRevision,setAuditRevision]=useState(0);
  const [scoreResult,setScoreResult]=useState<{key:string;scores:Record<string,SavedScore>}|null>(null);
  const requestKey=ids+":"+refreshKey+":"+auditRevision+":"+rows.map(row=>row.auditRevision??"").join(",");
  const scores=scoreResult?.key===requestKey?scoreResult.scores:{};
  useEffect(()=>subscribeContentAuditUpdates(()=>setAuditRevision(value=>value+1)),[]);
  useEffect(()=>{
    if(!ids)return;
    const controller=new AbortController();
    async function load(){
      try{
        const list=ids.split(",");
        const result:Record<string,SavedScore>={};
        for(let start=0;start<list.length;start+=50){
          const response=await authenticatedFetch(getPortalApiUrl("seo/content-audit/scores/?ids="+list.slice(start,start+50).join(",")),{signal:controller.signal,cache:"no-store"});
          if(!response.ok)throw new Error("Content audit scores unavailable.");
          const data=await response.json();
          Object.assign(result,data.scores??{});
        }
        if(!controller.signal.aborted)setScoreResult({key:requestKey,scores:result});
      }catch{if(!controller.signal.aborted)setScoreResult({key:requestKey,scores:{}});}
    }
    void load();return()=>controller.abort();
  },[ids,requestKey]);
  return <><table className="admin-post-table admin-post-table-stable admin-management-table" aria-label="Post management">
    <PostTableColumns sortOrder={sortOrder} onSortChange={onSortChange}/>
    <tbody>{rows.map(row => <tr key={row.key}>
      <td><div className="admin-post-select-row">{row.selection}<div><strong>{row.title || row.slug}</strong><small>{row.auditTarget ? (row.auditTarget.kind==="post"?"Post ID #":"Submission ID #")+row.auditTarget.id+" · " : ""}/{row.slug}{row.subtitle ? " · " + row.subtitle : ""}</small></div></div></td>
      <td className="admin-post-views">{typeof row.views === "number" ? <ResponsiveNumber value={row.views}/> : "—"}</td>
      <td>{row.category}</td><td className="admin-post-author" title={row.publisher ? "Published by: " + formatAuthorName(row.publisher) : undefined}>{formatAuthorName(row.author)}{row.revisionAuthor && row.revisionAuthor !== row.author && <small className="admin-post-revision-author">Revision: {formatAuthorName(row.revisionAuthor)}</small>}</td><td>{row.status}</td><td>{row.activity}</td>
      <td className="admin-management-date"><ManagementDate value={row.published}/></td><td className="admin-management-date"><ManagementDate value={row.updated}/></td><td><div className="admin-row-actions">{row.actions}</div></td>
      <td><SeoScore score={row.seo} onOpen={row.auditTarget?()=>setAudit({target:row.auditTarget!,tab:"improve"}):undefined}/></td>
      <td><SeoScore label="Content audit" indexed={row.auditTarget?.kind==="post"&&scores[String(row.auditTarget.id)]?.scope==="indexed"} documentOnly={row.auditTarget?.kind==="post"&&scores[String(row.auditTarget.id)]?.document_only===true} score={row.auditTarget?.kind==="post"?scores[String(row.auditTarget.id)]?.score:null} priority={row.auditTarget?.kind==="post"?scores[String(row.auditTarget.id)]?.priority:undefined} stale={row.auditTarget?.kind==="post"&&scores[String(row.auditTarget.id)]?.stale===true} checkedAt={row.auditTarget?.kind==="post"?scores[String(row.auditTarget.id)]?.checked_at:undefined} onOpen={row.auditTarget?()=>setAudit({target:row.auditTarget!,tab:"content"}):undefined}/></td>
    </tr>)}</tbody>
  </table>{audit&&<PostSeoAuditModal key={audit.target.kind+audit.target.id+audit.tab} target={audit.target} initialTab={audit.tab} onClose={()=>{setAudit(null);setAuditRevision(value=>value+1);}}/>}</>;
}

type SkeletonColumn = "post" | "views" | "category" | "author" | "status" | "activity" | "date" | "actions" | "score";
const managementSkeletonColumns: SkeletonColumn[] = ["post","views","category","author","status","activity","date","date","actions","score","score"];
const skeletonHeadings: Record<SkeletonColumn,string> = {post:"Post",views:"Views",category:"Category",author:"Author",status:"Status",activity:"Activity",date:"Last Changed",actions:"Actions",score:"Score"};

export function PostTableSkeleton({ pageSize = 15, selectable = false, actions = 5, variant = "management", staff = false }: {
  pageSize?: number; selectable?: boolean; actions?: number; variant?: "management" | "submissions" | "revisions"; staff?: boolean;
}) {
  const columns: SkeletonColumn[] = variant === "management" ? managementSkeletonColumns : variant === "submissions" ? ["post","category","status","date","actions"] : ["post","category","actions"];
  const tableClass = variant === "management" ? "admin-post-table admin-post-table-stable admin-management-table" :
    variant === "submissions" && !staff ? "admin-post-table submission-table" : "admin-post-table admin-post-table-stable admin-management-table staff-compact-management-table";
  const bar = (kind: string) => <span className={"admin-post-placeholder admin-skeleton-" + kind}/>;
  return <div className={"admin-table-wrap" + (variant === "management" && staff ? " staff-workspace-table" : variant !== "management" ? " submission-table-wrap" : "")} role="status" aria-label="Loading posts" aria-busy="true">
    <table className={tableClass + " admin-post-skeleton admin-matched-table-skeleton"} aria-hidden="true">
      {variant === "management" ? <PostTableColumns/> : <thead><tr>{columns.map((column,index)=><th key={index} scope="col">{variant === "revisions" && column === "actions" ? "Action" : skeletonHeadings[column]}</th>)}</tr></thead>}
      <tbody>{Array.from({length: Math.max(1,Math.min(pageSize,50))},(_,row)=><tr key={row}>
        {columns.map((column,index)=><td key={index} className={column==="date"?"admin-management-date":column==="views"?"admin-post-views":undefined}>
          {column==="post"?<div className="admin-post-select-row">{selectable&&bar("check")}<div className="admin-skeleton-post-copy">{bar("title")}{bar("title-short")}{bar("meta")}{bar("meta-short")}</div></div>:
            column==="date"?<div className="admin-skeleton-date-stack">{bar("date")}{bar("time")}</div>:
            column==="actions"?<div className="admin-row-actions">{Array.from({length:actions},(_,action)=><span key={action} className="admin-post-placeholder admin-skeleton-action"/>)}</div>:
            column==="score"?<span className="admin-table-seo admin-skeleton-score">{bar("ring")}</span>:bar(column)}
        </td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}
