"use client";
import { formatAdminCategoryLabel } from "@/lib/admin-category-label";
import { AUDIT_PAGE_SIZES, AuditPageHeader, AuditOverviewHeading, AuditLimitations, AuditToolbar, AuditPagination, AuditSummarySkeleton, AuditResultsSkeleton, ContentAuditSkeleton, AuditPostHeaders } from "./AuditLayout";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { parseAuditPriority } from "../../statistics/statistics-navigation";
import { API_URL, categoryConfig, normalizeCategorySlug } from "../../../../components/portal/category/CategoryGrid";
import { nextAuditSort, sortAuditRows, type AuditSort } from "@/lib/content-audit-sort";
import { adminFetch } from "../../admin-utils";
import { subscribeContentAuditUpdates, runContentAudit } from "@/lib/admin-audit-actions";
import { StatisticsAccess } from "../../statistics/StatisticsAccess";
import { PostSeoAuditModal, type SeoAuditTarget } from "../../../../components/admin/PostSeoAuditModal";
import { PreviewAuditScoreButtons, PreviewActionIcon } from "../../../../components/admin/PreviewAuditActions";
import "./content-audit.css";

type Priority = "High" | "Review" | "No flags";
type PostRow = {
  incremental_summary?:{score:number|null;checked_at:string}|null; review_status?:string; manual_status?:string; freshness_status?:"Current"|"Stale"; resolved_findings?:string[]; unresolved_findings?:string[];
  seo_review_checks?: string; seo_unverified_checks?: string;
  image_references?:number; invalid_image_references?:number; missing_image_titles?:number; pdf_reference_candidates?:number; http_asset_references?:number; local_asset_references?:number; reused_image_references?:number; asset_evidence?:string;
  editorial_notes?:string; quality_evidence?:string; shared_narrative_pct_en?:number; shared_narrative_pct_mr?:number; shared_narrative_pct_hi?:number;
  audit_version?: number; audit_score?: number | null; priority: Priority; post_id: number; category: string; slug: string; title: string; public_path: string;
  words_en: number; words_mr: number; words_hi: number; source_links: number; invalid_links: number;
  repeated_passages: number; repeated_with: string; repeated_examples: string; duplicate_metadata: string;
  similar_posts: string; seo_score: number | null; seo_coverage: number; seo_failed_checks: string;
  government_domain_links: number; link_evidence: string; structured_dates: number; structured_documents: number;
  tag_count: number; current_tags: string; tag_issues: string; suggested_existing_tags: string; issues: string;
};
type TagRow = { normalized_tag: string; preferred_existing_label: string; variants: string; published_posts: number;
  categories: string; post_ids: string; review: string };
type Report = { audit_version?:number; checked_at: string; compared_published_posts: number; current_published_posts?:number; not_checked_posts?:number; priorities: Partial<Record<Priority, number>>;
  rows: PostRow[]; tags: TagRow[]; review_counts?:Record<string,number>; freshness_counts?:Record<string,number>; manual_counts?:Record<string,number> };

const postColumns: (keyof PostRow)[] = ["audit_version", "priority", "freshness_status", "audit_score", "post_id", "category", "slug", "title", "public_path",
  "words_en", "words_mr", "words_hi", "source_links", "invalid_links", "repeated_passages", "repeated_with",
  "repeated_examples", "duplicate_metadata", "similar_posts", "seo_score", "seo_coverage", "seo_failed_checks",
  "government_domain_links", "link_evidence", "structured_dates", "structured_documents", "tag_count",
  "current_tags", "tag_issues", "suggested_existing_tags", "issues", "seo_review_checks", "seo_unverified_checks", "editorial_notes", "quality_evidence", "shared_narrative_pct_en", "shared_narrative_pct_mr", "shared_narrative_pct_hi", "image_references", "invalid_image_references", "missing_image_titles", "pdf_reference_candidates", "http_asset_references", "local_asset_references", "reused_image_references", "asset_evidence"];
const tagColumns: (keyof TagRow)[] = ["normalized_tag", "preferred_existing_label", "variants", "published_posts",
  "categories", "post_ids", "review"];
function csvValue(value: unknown) {
  let text = String(value ?? "");
  if (/^[=+@-]/.test(text.trimStart()) || /^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
function csv<T>(rows: T[], columns: (keyof T)[]) {
  return "\uFEFF" + [columns.map(csvValue).join(","), ...rows.map(row => columns.map(key => csvValue(row[key])).join(","))].join("\r\n");
}
function download(text: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function ContentAudit({initialPriority}:{initialPriority:string}) {
  const [report,setReport]=useState<Report|null>(null);
  const [restoring,setRestoring]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [tab,setTab]=useState<"posts"|"tags">("posts");
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("");
  const [priority,setPriority]=useState(initialPriority);
  const [page,setPage]=useState(0);
  const [sort,setSort]=useState<AuditSort>(null);
  const [pageSize,setPageSize]=useState<(typeof AUDIT_PAGE_SIZES)[number]>(15);
  const [selected,setSelected]=useState<number[]>([]);
  const [detailTarget,setDetailTarget]=useState<{target:SeoAuditTarget;tab:"improve"|"content"}|null>(null);
  const controller=useRef<AbortController|null>(null);
  useEffect(()=>{
    let current:AbortController|null=null;
    async function restore(){
      current?.abort();
      const request=new AbortController();
      current=request;
      try{
        const response=await adminFetch(API_URL+"/admin/seo/content-audit/",{cache:"no-store",signal:request.signal});
        if(!response.ok)throw new Error("Unable to load saved audit ("+response.status+").");
        const data=await response.json() as {report:Report|null};
        if(!data||!(data.report===null||(data.report&&Array.isArray(data.report.rows)&&Array.isArray(data.report.tags)&&Number.isFinite(Date.parse(data.report.checked_at))&&Number.isSafeInteger(data.report.compared_published_posts)&&data.report.compared_published_posts>=0&&data.report.priorities&&typeof data.report.priorities==="object")))throw new Error("Invalid saved audit report.");
        if(!request.signal.aborted&&!controller.current){
          setReport(data.report);
          setSelected(old=>old.filter(id=>data.report?.rows.some(row=>row.post_id===id)));
          setError("");
        }
      }catch(err){if(!request.signal.aborted&&!controller.current)setError(err instanceof Error?err.message:"Saved audit unavailable.");}
      finally{if(!request.signal.aborted)setRestoring(false);}
    }
    // Reuse the saved catalogue after a refresh in the shared details modal.
    const onUpdated=()=>{if(!controller.current)void restore();};
    const unsubscribe=subscribeContentAuditUpdates(onUpdated);
    void restore();
    return()=>{unsubscribe();current?.abort();controller.current?.abort();};
  },[]);
  async function run() {
    if(controller.current||restoring)return;
    const current=new AbortController();
    controller.current=current;
    setBusy(true);setError("");
    try {
      const result=await runContentAudit<Report>(current.signal);
      if(!current.signal.aborted){setReport(result);setSelected(old=>old.filter(id=>result.rows.some(row=>row.post_id===id)));}
    }catch(err){if(!current.signal.aborted)setError(err instanceof Error?err.message:"Audit unavailable.");}
    finally{if(controller.current===current){controller.current=null;if(!current.signal.aborted)setBusy(false);}}
  }
  const rows=useMemo(()=>{
    const q=query.trim().toLowerCase();
    return (report?.rows??[]).filter(row=>(!category||row.category===category)&&(!priority||(priority==="Stale"?row.freshness_status==="Stale":(row.review_status??row.priority)===priority))
      &&(!q||[row.title,row.slug,String(row.post_id),row.current_tags].some(value=>value.toLowerCase().includes(q))));
  },[report,query,category,priority]);
  const tags=useMemo(()=>(report?.tags??[]).filter(row=>!query.trim()||[row.normalized_tag,row.variants,row.categories].some(value=>value.toLowerCase().includes(query.trim().toLowerCase()))),[report,query]);
  const total=tab==="posts"?rows.length:tags.length;
  const pages=Math.max(1,Math.ceil(total/pageSize));
  const current=Math.min(page,pages-1);
  const orderedRows=useMemo(()=>sortAuditRows(rows,sort),[rows,sort]);
  const visible=orderedRows.slice(current*pageSize,(current+1)*pageSize);
  const exportRows=selected.length?(report?.rows??[]).filter(row=>selected.includes(row.post_id)):rows;
  function editHref(row:PostRow){return "/admin/edit-post/"+encodeURIComponent(row.category)+"/"+encodeURIComponent(row.slug)+"?back="+encodeURIComponent("/admin/seo/content-audit");}
  function toggle(id:number,checked:boolean){setSelected(old=>checked?[...new Set([...old,id])]:old.filter(value=>value!==id));}
  function exportPosts(format:"csv"|"json"){
    if(!report)return;
    const stamp=report.checked_at.slice(0,10);
    const data=format==="csv"?csv(exportRows,postColumns):JSON.stringify({audit_version:report.audit_version,checked_at:report.checked_at,compared_published_posts:report.compared_published_posts,selected_posts:exportRows.length,rows:exportRows},null,2);
    download(data,"content-audit-"+stamp+"."+format,format==="csv"?"text/csv;charset=utf-8":"application/json");
  }
  function exportTags(format:"csv"|"json"){
    if(!report)return;
    const stamp=report.checked_at.slice(0,10);
    const data=format==="csv"?csv(tags,tagColumns):JSON.stringify({audit_version:report.audit_version,checked_at:report.checked_at,rows:tags},null,2);
    download(data,"tag-audit-"+stamp+"."+format,format==="csv"?"text/csv;charset=utf-8":"application/json");
  }
  return <><div className="seo-dashboard-layout content-audit admin-content-audit">
    <AuditPageHeader/>
    <section className="admin-post-panel audit-panel" aria-busy={busy||restoring}>
      <AuditOverviewHeading busy={busy} disabled={restoring} onRefresh={()=>void run()}/>
      {error&&<p className="admin-error" role="alert">{error}{report?" Previous report retained; current evidence is not verified.":""}</p>}
      {!report&&!busy&&!restoring&&<p className="audit-status">Run the audit to generate a report. No posts or tags will be changed.</p>}
      {report&&(report.audit_version??3)<9&&<p className="audit-status">Saved report uses older checks. Refresh content audit to generate the V9 editorial and quality findings.</p>}
      {report&&<><div className="audit-summary">
        <div className="audit-stat"><small>Published posts</small><strong>{report.current_published_posts??report.compared_published_posts}</strong></div>
        <div className="audit-stat"><small>Snapshot audited</small><strong>{report.compared_published_posts}</strong></div>
        {(["High","Review","No flags"] as const).map(key=><div className="audit-stat" key={key} data-priority={key}><small>{key}</small><strong>{report.review_counts?.[key]??(report.review_counts?0:report.priorities[key]??0)}</strong></div>)}
        <div className="audit-stat"><small>Resolved manually</small><strong>{report.review_counts?.["Resolved manually"]??0}</strong></div>
        <div className="audit-stat"><small>Stale evidence</small><strong>{report.freshness_counts?.Stale??0}</strong></div>
        <div className="audit-stat"><small>Missing snapshot rows</small><strong>{report.not_checked_posts??0}</strong></div>
        <div className="audit-stat"><small>Normalized tags</small><strong>{report.tags.length}</strong></div>
      </div><p className="audit-note content-audit-manual-summary">Manual verification across current published posts: <strong>{report.manual_counts?.Passed??0} Passed</strong> · <strong>{report.manual_counts?.Failed??0} Failed</strong> · {report.manual_counts?.["In Progress"]??0} In progress · {report.manual_counts?.["Needs Recheck"]??0} Needs recheck · {report.manual_counts?.Pending??0} Pending. A post is Passed only when every checklist item has a current saved verification.</p><p className="audit-note">Last checked: {new Date(report.checked_at).toLocaleString()} · {busy?"Refreshing…":error?"Refresh failed — previous snapshot retained":(report.freshness_counts?.Stale??0)+" saved rows have outdated evidence; "+(report.not_checked_posts??0)+" current published posts are missing from this saved audit snapshot. This is a snapshot-coverage gap, NOT a count of posts awaiting human review. Refresh the catalogue to create/update automated findings; then inspect High/Review rows and verify facts, official links and translations manually."}</p></>}
      {!report&&(restoring||busy)&&<AuditSummarySkeleton/>}
      <AuditLimitations/>
    </section>
    {!report&&(restoring||busy)&&<AuditResultsSkeleton/>}
    {report&&<section className="admin-post-panel audit-panel audit-results-panel">
      <AuditToolbar tab={tab} query={query} category={category} priority={priority} categories={[...new Set(report.rows.map(row=>row.category))].sort()} count={tab==="posts"?exportRows.length:tags.length} onTab={value=>{setTab(value);setQuery("");setPage(0);}} onQuery={value=>{setQuery(value);setPage(0);}} onCategory={value=>{setCategory(value);setPage(0);}} onPriority={value=>{setPriority(value);setPage(0);}} onExport={tab==="posts"?exportPosts:exportTags}/>
      {tab==="posts"?<>
        <div className="statistics-table-scroll audit-table-wrap" role="region" aria-label="Published content audit" tabIndex={0}><table className="statistics-table audit-table audit-post-table"><thead><tr>
          <th><input type="checkbox" aria-label="Select current page" checked={visible.length>0&&visible.every(row=>selected.includes(row.post_id))} disabled={!visible.length} onChange={e=>{const ids=visible.map(row=>row.post_id);setSelected(old=>e.target.checked?[...new Set([...old,...ids])]:old.filter(id=>!ids.includes(id)));}}/></th>
          <AuditPostHeaders sort={sort} onSort={field=>{setSort(old=>nextAuditSort(old,field));setPage(0);}}/>
        </tr></thead><tbody>{visible.map(row=><tr key={row.post_id} data-selected={selected.includes(row.post_id)}>
          <td><input type="checkbox" aria-label={"Select "+row.title} checked={selected.includes(row.post_id)} onChange={e=>toggle(row.post_id,e.target.checked)}/></td>
          <td className="audit-post-name"><Link href={row.public_path}>{row.title}</Link><small>#{row.post_id} · {row.slug}</small></td><td className="audit-category"><span className={`admin-category-badge ${categoryConfig[normalizeCategorySlug(row.category)]?.type || "tool"}`}>{formatAdminCategoryLabel(row.category)}</span></td><td><span className="audit-priority" data-priority={row.priority}>{row.priority}</span></td><td className="audit-status-cell"><div className="audit-status-stack">{row.review_status==="Resolved manually"&&<span className="audit-status-badge" data-status="resolved">Resolved manually</span>}<span className="audit-status-label">Manual: </span><span className="audit-status-badge" data-status={(row.manual_status??"Pending").toLowerCase().replaceAll(" ","-")}>{row.manual_status??"Pending"}</span>{row.freshness_status==="Stale"&&<small className="audit-freshness-note">Stale evidence · refresh required</small>}{(!!row.resolved_findings?.length||!!row.unresolved_findings?.length)&&<small className="audit-resolution-counts"><span className="audit-resolved-count">{row.resolved_findings?.length??0} resolved</span><span className="audit-open-count" data-has-open={!!row.unresolved_findings?.length}>{row.unresolved_findings?.length??0} open</span></small>}</div></td><td>{row.repeated_passages}</td><td>{row.tag_count}</td>
          <td><div className="audit-row-actions" title="Scores from the saved catalogue snapshot; open details for individual evidence."><PreviewAuditScoreButtons seo={row.seo_score} audit={row.audit_score??null} onOpen={tab=>setDetailTarget({target:{kind:"post",id:row.post_id,title:row.title,score:row.seo_score,editHref:editHref(row)},tab})}/><Link className="admin-secondary-button" href={editHref(row)}><PreviewActionIcon name="edit"/>Edit post</Link></div></td>
        </tr>)}
        {!visible.length&&<tr><td colSpan={8} className="audit-empty">No posts match this selection.</td></tr>}</tbody></table></div>
      </>:<>
        <div className="statistics-table-scroll audit-table-wrap" role="region" aria-label="Tag inventory" tabIndex={0}><table className="statistics-table audit-table audit-tag-table"><thead><tr><th>Tag</th><th>Variants</th><th>Posts</th><th>Categories</th><th>Review</th></tr></thead><tbody>
          {tags.slice(current*pageSize,(current+1)*pageSize).map(row=><tr key={row.normalized_tag}><td>{row.preferred_existing_label}</td><td>{row.variants}</td><td><details><summary>{row.published_posts} posts</summary><small style={{overflowWrap:"anywhere"}}>{row.post_ids}</small></details></td><td>{row.categories}</td><td>{row.review||"—"}</td></tr>)}
          {!tags.length&&<tr><td colSpan={5} className="audit-empty">No tags match this selection.</td></tr>}
        </tbody></table></div>
      </>}
      <AuditPagination current={current} total={total} pageSize={pageSize} onSize={size=>{setPageSize(size);setPage(0);}} onPage={setPage}/>
    </section>}
  </div>{detailTarget&&<PostSeoAuditModal key={detailTarget.target.id+":"+detailTarget.tab} target={detailTarget.target} initialTab={detailTarget.tab} onClose={()=>setDetailTarget(null)}/>}</>;
}
function ContentAuditRoute(){
  const priority = parseAuditPriority(useSearchParams().get("priority"));
  return <StatisticsAccess loadingFallback={<ContentAuditSkeleton/>}>{accountId=><ContentAudit key={accountId+":"+priority} initialPriority={priority}/>}</StatisticsAccess>;
}
export default function ContentAuditPage(){
  return <Suspense fallback={<ContentAuditSkeleton/>}><ContentAuditRoute/></Suspense>;
}
