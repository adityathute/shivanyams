"use client";
import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { formatAdminCategoryLabel } from "@/lib/admin-category-label";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { ReadinessRowsSkeleton, ReadinessMetricsSkeleton, ReadinessNoteSkeleton } from "./ManagementPageSkeleton";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon, DownloadIcon, Select } from "shivanya-ui";
import { loadAdsenseReport, downloadAdsenseReport } from "@/lib/admin-audit-actions";
import { authenticatedFetch } from "@/lib/authenticated-fetch";
import { getPortalApiUrl } from "@/components/portal/category/CategoryGrid";
import { ContentVerificationPanel } from "./ContentVerificationPanel";
import "./AdsenseReadiness.css";

type Finding={issue:string;priority:string;status:string};
type PostRow={post_id:number;title:string;slug:string;category:string;status:string;manual_status?:string;findings:Finding[];manual_checks?:{item:string;status:string;reason?:string;source_url?:string}[];advisory_observations?:string[]};
type WebsiteCheck={key:string;group:string;label:string;status:string;evidence:string;source_url?:string;reviewer_auth_id?:string;verified_at?:string|null;history?:{decision:string;reason:string;source_url:string;reviewer_auth_id:string;created_at:string}[]};
type Report={checked_at:string|null;audit_version?:number|null;policies:Record<string,string>;website_checks:WebsiteCheck[];summary:Record<string,number>;manual_counts?:Record<string,number>;manual_verified_items?:number;posts:PostRow[];limitations:string};
const labels:Record<string,string>={all:"All posts",high:"High priority",stale:"Stale evidence",not_checked:"Not checked",review_required:"Current review required",manual_review_required:"No scoring findings"};
const label=(value:string)=>labels[value]??value.replaceAll("_"," ");
const verificationLabels:Record<string,string>={verified:"Passed",not_applicable:"Not applicable",correction_required:"Failed",unable_to_verify:"Unable to verify",stale:"Needs recheck",pending:"Pending"};
const verificationLabel=(value:string)=>verificationLabels[value]??label(value);

function LazyVerification({postId,categorySlug,onSaved}:{postId:number;categorySlug:string;onSaved:()=>void}){
  const [open,setOpen]=useState(false);
  return open?<ContentVerificationPanel postId={postId} categorySlug={categorySlug} onSaved={onSaved}/>:<button type="button" className="admin-secondary-button" onClick={()=>setOpen(true)}>Manual verification</button>;
}

export function AdsenseReadinessPanel({staff=false}:{staff?:boolean}){
  const [report,setReport]=useState<Report|null>(null);
  const [busy,setBusy]=useState(true);
  const [revision,setRevision]=useState(0);
  const [error,setError]=useState("");
  const [filter,setFilter]=useState("all");
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("");
  const [tab,setTab]=useState<"posts"|"website"|"policies">("posts");
  const [page,setPage]=useState(0);
  const [pageSize,setPageSize]=useState(15);
  const [websiteDrafts,setWebsiteDrafts]=useState<Record<string,{decision:string;source_url:string;reason:string}>>({});
  const [websiteSaving,setWebsiteSaving]=useState<string>("");
  useEffect(()=>{
    const controller=new AbortController();
    async function restore(){
      try{
        const result=await loadAdsenseReport<Report>(controller.signal);
        if(!controller.signal.aborted){setReport(result);setPage(0);}
      }catch(err){if(!controller.signal.aborted){setReport(null);setError(err instanceof Error?err.message:"Report unavailable.");}}
      finally{if(!controller.signal.aborted)setBusy(false);}
    }
    void restore();
    return()=>controller.abort();
  },[revision]);
  function load(){
    if(busy)return;
    setBusy(true);setError("");setRevision(value=>value+1);
  }
  function download(){
    if(!report)return;
    downloadAdsenseReport(report);
  }
  async function saveWebsiteCheck(check:WebsiteCheck){
    const draft=websiteDrafts[check.key]??{decision:check.status==="not_verified"?"verified":check.status,source_url:check.source_url??"",reason:""};
    setWebsiteSaving(check.key);setError("");
    try{
      const response=await authenticatedFetch(getPortalApiUrl("seo/adsense-readiness/website-verification/"),{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({key:check.key,decision:draft.decision,source_url:draft.source_url,reason:draft.reason})
      });
      const data=await response.json();
      if(!response.ok)throw new Error(typeof data.detail==="string"?data.detail:"Unable to save website verification.");
      setRevision(value=>value+1);
      setWebsiteDrafts(current=>({...current,[check.key]:{...draft,reason:""}}));
    }catch(err){setError(err instanceof Error?err.message:"Unable to save website verification.");}
    finally{setWebsiteSaving("");}
  }
  const rows=(report?.posts??[]).filter(row=>(filter==="all"||(filter==="high"?row.findings.some(f=>f.priority==="high"):row.status===filter))&&(!category||row.category===category)&&(!query.trim()||[row.title,row.slug,String(row.post_id)].some(s=>s.toLowerCase().includes(query.trim().toLowerCase().replace(/^#/,"")))));
  const pages=Math.max(1,Math.ceil(rows.length/pageSize)),current=Math.min(page,pages-1);
  const high=report?.posts.filter(row=>row.findings.some(f=>f.priority==="high")).length??0;
  return <div className="seo-dashboard-layout content-audit adsense-readiness">
    <header className="admin-topbar management-compact-header readiness-page-header"><div><span className="admin-eyebrow">{staff?"SHIVANYAMS CONTENT MANAGEMENT":"SHIVANYAMS SEO MANAGEMENT"}</span><h1>AdSense Readiness Audit</h1><p>Publisher policy readiness and editorial evidence.</p></div><div className="admin-top-actions"><Link aria-label={staff?"Back to Manage Site":"Back to Dashboard"} title={staff?"Back to Manage Site":"Back to Dashboard"} className="admin-secondary-button management-back-button management-icon-back" href={staff?"/staff":"/admin"}><ArrowLeftIcon size={16} decorative/><span className="management-back-full">{staff?"Back to Manage Site":"Back to Dashboard"}</span><span className="management-back-short">Back</span></Link></div></header>
    <section className="admin-post-panel audit-panel">
      <div className="admin-panel-heading readiness-overview-heading"><div><h2>Readiness overview</h2><p>Saved content findings, not a Google approval score. No automatic audit.</p></div><div className="readiness-overview-actions"><button type="button" className="admin-secondary-button" aria-label="Download full JSON report" title="Download full JSON report" disabled={!report||busy} onClick={download}><DownloadIcon size={16} decorative/><span>Full report JSON</span></button><button type="button" className="admin-secondary-button" aria-label="Reload saved report" title="Reload saved readiness report; does not run a catalogue audit" aria-busy={busy} disabled={busy} onClick={load}><RefreshGlyph size={16} spinning={busy}/><span>Reload report</span></button></div></div>
      {error&&<p className="admin-error" role="alert">{error}</p>}
      {!report&&busy&&<><ReadinessMetricsSkeleton/><ReadinessNoteSkeleton/></>}
      {!report&&!busy&&<p className="audit-status">Unable to display the report. Retry using Refresh report. No new catalogue audit is triggered.</p>}
      {report&&report.checked_at&&(report.audit_version??0)<9&&<p className="audit-status">Saved content audit uses older checks (V9 required). {staff?"Ask an administrator to refresh Content Quality Audit.":"Refresh Content Quality Audit, then reload this report."}</p>}
      {report&&<><div className="audit-summary">{[{name:"Published posts",n:report.posts.length,tone:"Total"},{name:"High priority",n:high,tone:"High"},{name:"Current review required",n:report.summary.review_required??0,tone:"Review"},{name:"Stale evidence",n:report.summary.stale??0,tone:"Stale"},{name:"Not checked",n:report.summary.not_checked??0,tone:"Unchecked"},{name:"Manual pending",n:report.manual_counts?.Pending??0,tone:"Manual"},{name:"Manual passed",n:report.manual_counts?.Passed??0,tone:"Passed"},{name:"Manual in progress",n:report.manual_counts?.["In Progress"]??0,tone:"Progress"},{name:"Manual failed",n:report.manual_counts?.Failed??0,tone:"Failed"},{name:"Needs recheck",n:report.manual_counts?.["Needs Recheck"]??0,tone:"Stale"},{name:"Resolved manually",n:report.posts.filter(row=>row.findings.some(f=>f.status==="resolved_manually")).length,tone:"Resolved"},{name:"Checklist items verified",n:report.manual_verified_items??0,tone:"Verified"}].map(stat=><div className="audit-stat" data-priority={stat.tone} key={stat.name}><small>{stat.name}</small><strong>{stat.n}</strong></div>)}</div><p className="audit-note">Content audit: {report.checked_at?new Date(report.checked_at).toLocaleString():"Not checked"}. Manual status counts are based on saved, current-revision checklist records for each published post. Passed means every category-specific checklist item is verified or not applicable; In Progress means at least one current item is recorded but the checklist is incomplete. Pending means no current verification; Needs Recheck means prior evidence is stale; Failed means a correction is required. Checklist items verified counts individual current verified/not-applicable items, not posts. Stale and Not checked refer to the automated catalogue snapshot. Reload report refreshes saved manual verification counts immediately; use Content Quality Audit → Refresh only to rebuild the catalogue snapshot. {report.limitations}</p></>}
    </section>
    {!report&&busy&&<section className="admin-post-panel audit-panel"><ReadinessRowsSkeleton pageSize={pageSize}/></section>}
    {report&&<section className="admin-post-panel audit-panel">
      <div className="readiness-toolbar"><div className="audit-tabs readiness-tabs"><button type="button" aria-label="Post findings" aria-pressed={tab==="posts"} onClick={()=>setTab("posts")}><span className="readiness-tab-full">Post findings</span><span className="readiness-tab-short">Posts</span></button>{report.website_checks.length>0&&<button type="button" aria-label="Website checks" aria-pressed={tab==="website"} onClick={()=>setTab("website")}><span className="readiness-tab-full">Website checks</span><span className="readiness-tab-short">Website</span></button>}<button type="button" aria-label="Policy references" aria-pressed={tab==="policies"} onClick={()=>setTab("policies")}><span className="readiness-tab-full">Policy references</span><span className="readiness-tab-short">Policies</span></button></div>
      {tab==="posts"&&<div className="readiness-filters"><ManagementSearch aria-label="Search posts" placeholder="Title, slug or #ID" value={query} onValueChange={value=>{setQuery(value);setPage(0);}}/><Select size="sm" fullWidth aria-label="Category" value={category} onChange={e=>{setCategory(e.target.value);setPage(0);}} options={[{value:"",label:"All categories"},...[...new Set(report.posts.map(row=>row.category))].sort().map(value=>({value,label:formatAdminCategoryLabel(value)}))]}/><Select size="sm" fullWidth aria-label="Readiness priority" value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}} options={Object.keys(labels).map(value=>({value,label:label(value)}))}/></div>}</div>
      {tab==="posts"&&<>
      <div className="readiness-rows">{rows.slice(current*pageSize,(current+1)*pageSize).map(row=><details className="readiness-row" key={row.post_id}><summary><span><strong>{row.title||row.slug}</strong><small>#{row.post_id} · {row.category}</small></span><span className="readiness-row-meta"><span className="readiness-manual-status manual-status-pill" data-status={(row.manual_status??"Pending").toLowerCase().replaceAll(" ","-")}><span className="readiness-manual-label">Manual:</span> {row.manual_status??"Pending"}</span><span className="audit-priority" data-priority={row.findings.some(f=>f.priority==="high")?"High":row.findings.length?"Review":undefined}>{row.findings.length} {row.findings.length===1?"finding":"findings"}</span><small>{label(row.status)}</small></span></summary><div className="readiness-evidence"><div className="readiness-evidence-grid"><section className="readiness-evidence-card"><h4>Automated findings <span>{row.findings.length}</span></h4>{!staff&&<LazyVerification postId={row.post_id} categorySlug={row.category} onSaved={()=>setRevision(v=>v+1)}/>}{row.findings.length?<ul className="readiness-finding-list">{row.findings.map((f,i)=><li key={i}><strong data-priority={f.priority==="high"?"High":"Review"}>{label(f.priority)}:</strong> {f.issue}{f.status==="resolved_manually"&&<small> · Resolved manually</small>}</li>)}</ul>:<p className="readiness-empty">{row.status==="not_checked"?"No saved audit evidence.": "No scoring findings in saved evidence."}</p>}</section><section className="readiness-evidence-card"><h4>Advisory observations <span>{row.advisory_observations?.length??0}</span></h4>{row.advisory_observations?.length?<ul className="readiness-finding-list">{row.advisory_observations.map((note,i)=><li key={i}>{note}</li>)}</ul>:<p className="readiness-empty">No saved non-scoring observations.</p>}</section></div>{staff&&<section className="readiness-evidence-card readiness-manual-card"><h4>Manual verification <span>{row.manual_checks?.length??0}</span></h4><p className="audit-note">Category-specific editorial checks saved against the current published revision. A checklist is Passed only when every applicable item is verified or marked not applicable.</p>{row.manual_checks?.length?<ul className="readiness-manual-checks">{row.manual_checks.map(item=><li key={item.item}><span>{item.item}</span><span className="readiness-verification-status" data-status={item.status}>{verificationLabel(item.status)}</span></li>)}</ul>:null}</section>}</div></details>)}</div>
      {!rows.length&&<p className="audit-status">No posts match the selected filters.</p>}
      <div className="admin-table-footer"><span>{rows.length?current*pageSize+1:0}–{Math.min((current+1)*pageSize,rows.length)} of {rows.length} results</span><div className="admin-pagination"><ManagementPageSize value={pageSize} options={[10,15,25,30,50,100]} onChange={size=>{setPageSize(size);setPage(0);}}/><ManagementPaginationNav page={current+1} pages={pages} onPage={page=>setPage(page-1)}/></div></div></>}
      {tab==="website"&&<><p className="audit-note">{report.website_checks.length} checks require manual production evidence.</p><div className="readiness-policy-grid">{[...new Set(report.website_checks.map(c=>c.group))].map(group=><details className="readiness-row" key={group}><summary><strong>{group}</strong><small>{report.website_checks.filter(c=>c.group===group).length} checks</small></summary><div className="readiness-evidence">{report.website_checks.filter(c=>c.group===group).map(c=>{const draft=websiteDrafts[c.key]??{decision:c.status==="not_verified"?"verified":c.status,source_url:c.source_url??"",reason:""};return <div className="readiness-check readiness-website-check" key={c.key}><div className="readiness-website-check-heading"><strong>{c.label}</strong><span className="readiness-verification-status" data-status={c.status}>{label(c.status)}</span></div>{c.evidence&&<p>{c.evidence}</p>}{c.source_url&&<a href={c.source_url} target="_blank" rel="noopener noreferrer">Evidence source</a>}<div className="readiness-website-check-fields"><select aria-label={"Decision for "+c.label} value={draft.decision} onChange={e=>setWebsiteDrafts(v=>({...v,[c.key]:{...draft,decision:e.target.value}}))}><option value="verified">Verified</option><option value="correction_required">Correction required</option><option value="unable_to_verify">Unable to verify</option><option value="not_applicable">Not applicable</option></select><input aria-label={"Evidence URL for "+c.label} type="url" maxLength={1000} placeholder="Evidence URL (required when verified)" value={draft.source_url} onChange={e=>setWebsiteDrafts(v=>({...v,[c.key]:{...draft,source_url:e.target.value}}))}/><textarea aria-label={"Reason for "+c.label} maxLength={2000} placeholder="Verification reason (required)" value={draft.reason} onChange={e=>setWebsiteDrafts(v=>({...v,[c.key]:{...draft,reason:e.target.value}}))}/><button type="button" className="admin-secondary-button" disabled={websiteSaving===c.key||!draft.reason.trim()||(draft.decision==="verified"&&!draft.source_url.trim())} onClick={()=>void saveWebsiteCheck(c)}>{websiteSaving===c.key?"Saving…":"Save evidence"}</button></div>{c.verified_at&&<small>Last recorded: {new Date(c.verified_at).toLocaleString()} · {c.reviewer_auth_id||"Admin"}</small>}{c.history?.length?<details className="readiness-website-history"><summary>Verification history ({c.history.length})</summary>{c.history.map((entry,index)=><article key={index}><strong>{label(entry.decision)} · {new Date(entry.created_at).toLocaleString()}</strong><p>{entry.reason}</p>{entry.source_url&&<a href={entry.source_url} target="_blank" rel="noopener noreferrer">Evidence source</a>}<small>Reviewer: {entry.reviewer_auth_id||"Admin"}</small></article>)}</details>:null}</div>})}</div></details>)}</div></>}
      {tab==="policies"&&<div className="readiness-policy-grid">{Object.entries(report.policies).map(([name,url])=><a className="readiness-policy-link" key={name} href={url} target="_blank" rel="noopener noreferrer">{name} policy <span aria-hidden="true">↗</span></a>)}</div>}
    </section>}
  </div>;
}
