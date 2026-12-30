"use client";
import { ManagementRowsSkeleton } from "./ManagementPageSkeleton";
import { RefreshGlyph } from "./RefreshGlyph";
import { SeoReviewQueueFooter, SeoReviewQueueSkeleton, SEO_REVIEW_PAGE_SIZE } from "./SeoReviewQueueLayout";
import "./seo-correction-queue.css";
import {useEffect,useId,useState} from "react";
import {ArrowRightIcon, ChevronDownIcon, ChevronUpIcon, Select} from "shivanya-ui";
import {AdminNotificationCount} from "./AdminNotificationCount";
import {authenticatedFetch} from "../../lib/authenticated-fetch";
import {getPortalApiUrl} from "../portal/category/CategoryGrid";
type Item={id:number;title:string;version:string;status:string;author_auth_id:string;author_label:string;before_score:number|null;proposed_score:number|null;stale:boolean;language:string;before:Record<string,unknown>;changes:Record<string,unknown>};
type QueueData={total:number;rows:Item[];page?:number;page_size?:number};
function scoreTone(score:number){return score>=90?"good":score>=60?"warning":"poor";}
function fieldLabel(field:string){
  const language=field.match(/_(en|mr|hi)$/);
  const name=(language?field.slice(0,-3):field).split("_").map(word=>word.charAt(0).toUpperCase()+word.slice(1)).join(" ");
  return name+(language?" · "+language[1].toUpperCase():"");
}
function ReviewIcon({kind}:{kind:"reject"|"approve"|"before"|"proposed"}){
  const paths={reject:"M6 6l12 12M18 6 6 18",approve:"m5 12 4 4L19 6",before:"M7 12h10",proposed:"M7 12h10m-5-5v10"};
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{(kind==="before"||kind==="proposed")&&<circle cx="12" cy="12" r="10"/>}<path d={paths[kind]}/></svg>;
}
function AdminSeoReviewCard({item,disabled,onReview}:{item:Item;disabled:boolean;onReview:(action:"approve"|"reject")=>void}){
  const [expanded,setExpanded]=useState(false);
  const changesId=useId();
  const delta=item.before_score!=null&&item.proposed_score!=null?item.proposed_score-item.before_score:null;
  return <article className="seo-audit-check seo-review-card seo-compact-review-card">
    <div className="seo-review-heading">
      <div className="seo-review-copy"><h3>{item.title}</h3><small>v{item.version} · {item.language.toUpperCase()} · {item.status.split("_").map(word=>word.charAt(0).toUpperCase()+word.slice(1)).join(" ")} · {item.author_label}</small></div>
      {item.before_score!=null&&item.proposed_score!=null?<div className="seo-review-score"><strong className="seo-review-score-values"><span data-tone={scoreTone(item.before_score)}>{item.before_score}</span><ArrowRightIcon size={14} decorative/><span data-tone={scoreTone(item.proposed_score)}>{item.proposed_score}</span></strong><small data-delta={delta===0?"neutral":(delta??0)>0?"positive":"negative"}>{(delta??0)>=0?"+":""}{delta} points</small></div>:<small className="seo-review-unavailable">{item.stale?"Stale — resubmit":"Historical score unavailable"}</small>}
    </div>
    <div className="seo-compact-review-toolbar">
      <button type="button" className="seo-review-toggle" aria-expanded={expanded} aria-controls={changesId} onClick={()=>setExpanded(value=>!value)}><span>Review changes ({Object.keys(item.changes).length})</span><ChevronDownIcon size={14} decorative className="seo-review-chevron"/></button>
      {item.status==="pending_review"&&<div className="admin-top-actions seo-review-actions"><button type="button" className="admin-secondary-button" disabled={disabled} onClick={()=>onReview("reject")}><ReviewIcon kind="reject"/><span>Reject</span></button><button type="button" className="admin-primary-button" disabled={disabled||item.stale} onClick={()=>onReview("approve")}><ReviewIcon kind="approve"/><span>Approve SEO</span></button></div>}
    </div>
    <div className="seo-compact-review-comparison" id={changesId} hidden={!expanded}>
      {Object.entries(item.changes).map(([field,value])=><div key={field} className="seo-correction-diff"><strong>{fieldLabel(field)}</strong><div className="seo-review-diff-grid"><div data-side="before"><small><ReviewIcon kind="before"/>Before</small><p>{String(item.before[field]??"")||"Not provided"}</p></div><div data-side="proposed"><small><ReviewIcon kind="proposed"/>Proposed</small><p>{String(value??"")||"Not provided"}</p></div></div></div>)}
    </div>
  </article>;
}
export function SeoCorrectionQueue({admin,pendingCount,onRefreshCounts}:{admin:boolean;pendingCount?:number;onRefreshCounts?:()=>void}){
  const [status,setStatus]=useState("pending_review");
  const [data,setData]=useState<QueueData|null>(null);
  const [lastTotal,setLastTotal]=useState<number|undefined>(undefined);
  const [error,setError]=useState("");
  const [revision,setRevision]=useState(0);
  const [busy,setBusy]=useState<number|null>(null);
  const [loading,setLoading]=useState(true);
  const [page,setPage]=useState(1);
  const [pageSize,setPageSize]=useState(SEO_REVIEW_PAGE_SIZE);
  function changePage(next:number){setError("");setLoading(true);setData(null);setPage(next);}
  function refresh(){setError("");setLoading(true);setRevision(value=>value+1);if(admin&&data?.page!=null)setPage(data.page);onRefreshCounts?.();}
  useEffect(()=>{const controller=new AbortController();async function load(){try{const response=await authenticatedFetch(getPortalApiUrl("seo/corrections/?status="+status+(admin?"&page="+page:"")+"&page_size="+pageSize),{signal:controller.signal,cache:"no-store"});if(!response.ok)throw new Error("Unable to load SEO corrections.");const value:QueueData=await response.json();if(typeof value.page!=="number"||value.page_size!==pageSize)throw new Error("SEO review pagination requires the updated portal API.");if(!controller.signal.aborted){setData(value);setLastTotal(value.total);}}catch(err){if(!controller.signal.aborted)setError(err instanceof Error?err.message:"Unable to load SEO corrections.");}finally{if(!controller.signal.aborted)setLoading(false);}}void load();return()=>controller.abort();},[status,revision,admin,page,pageSize]);
  async function review(item:Item,action:"approve"|"reject"){if(busy!==null||loading||!window.confirm(action==="approve"?"Publish only these SEO metadata changes without changing the content version?":"Reject this SEO correction?"))return;setBusy(item.id);setError("");try{const response=await authenticatedFetch(getPortalApiUrl("seo/corrections/"+item.id+"/review/"),{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action})});const result=await response.json();if(!response.ok)throw new Error(typeof result.detail==="string"?result.detail:JSON.stringify(result));refresh();}catch(err){setError(err instanceof Error?err.message:"Review failed.");}finally{setBusy(null);}}
  return <section className={"admin-post-panel seo-website-panel"+(admin?" seo-admin-review-queue":"")} id="seo-corrections" aria-busy={loading}><div className="admin-panel-heading seo-queue-heading"><div><h2>{admin?"SEO Review Queue":"My SEO Corrections"} {admin&&<AdminNotificationCount count={pendingCount} label="pending SEO reviews"/>}</h2><p>Separate metadata changes, preserving the content version.</p></div><div className="seo-queue-filter"><Select size="sm" fullWidth aria-label="SEO review status" disabled={admin&&busy!==null} value={status} options={[{value:"pending_review",label:"Under review"},{value:"approved",label:"Approved"},{value:"rejected",label:"Rejected"}]} onChange={event=>{const next=event.target.value;if(next===status)return;setError("");setLoading(true);setData(null);setPage(1);setLastTotal(undefined);setStatus(next);}}/>{admin&&<button type="button" className="admin-secondary-button seo-queue-refresh" aria-label="Refresh SEO review queue" title="Refresh SEO review queue" aria-busy={loading} disabled={loading||busy!==null} onClick={refresh}><RefreshGlyph size={16} spinning={loading}/></button>}</div></div>{error&&<p role="alert" className="admin-error">{error}</p>}<p className="seo-queue-count">{data?data.total+" correction"+(data.total===1?"":"s"):error?"Corrections unavailable":<span className="admin-post-skeleton"><span className="admin-post-placeholder seo-queue-bone" style={{width:84}}/></span>}</p>{!data&&!error&&(admin?<SeoReviewQueueSkeleton pageSize={pageSize} count={Math.min(pageSize,Math.max(1,(lastTotal??(status==="pending_review"?pendingCount:undefined)??pageSize)-(page-1)*pageSize))} status={status}/>:<ManagementRowsSkeleton kind="seoReview"/>)}{admin?data?.rows.map(item=><AdminSeoReviewCard key={item.id} item={item} disabled={busy!==null||loading} onReview={action=>void review(item,action)}/>):data?.rows.map(item=><article className="seo-audit-check seo-review-card" key={item.id}><div className="seo-review-heading"><div><h3>{item.title}</h3><small>v{item.version} · {item.language.toUpperCase()} · {item.status.replaceAll("_"," ")}</small></div>{item.before_score!=null&&item.proposed_score!=null?<div className="seo-review-score"><strong className="seo-review-score-values"><span>{item.before_score}</span><ArrowRightIcon size={16} decorative/><span>{item.proposed_score}</span></strong><small>{item.proposed_score-item.before_score>=0?"+":""}{item.proposed_score-item.before_score} points · proposed</small></div>:<small>{item.stale?"Stale — resubmit":"Historical score unavailable"}</small>}</div><details className="seo-audit-disclosure"><summary><span>Review changes ({Object.keys(item.changes).length})</span><span className="seo-disclosure-icons" aria-hidden="true"><ChevronDownIcon size={14} className="seo-disclosure-down"/><ChevronUpIcon size={14} className="seo-disclosure-up"/></span></summary>{Object.entries(item.changes).map(([field,value])=><div key={field} className="seo-correction-diff"><strong>{field.replaceAll("_"," ")}</strong><div className="seo-review-diff-grid"><div><small>Before</small><p>{String(item.before[field]??"")||"Not provided"}</p></div><div><small>Proposed</small><p>{String(value)||"Not provided"}</p></div></div></div>)}</details></article>)}{admin&&data?.total===0&&<p className="admin-empty">No corrections in this status.</p>}{data&&<SeoReviewQueueFooter page={data.page??1} total={data.total} pageSize={pageSize} onSize={size=>{setPageSize(size);changePage(1);}} disabled={loading||busy!==null} onPage={changePage}/>}</section>;
}
