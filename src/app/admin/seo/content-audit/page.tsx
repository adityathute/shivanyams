"use client";

import { Fragment, Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { parseAuditPriority } from "../../statistics/statistics-navigation";
import { AdminLoadingSkeleton } from "../../../../components/admin/AdminLoadingSkeleton";
import { ArrowLeftIcon, RefreshIcon } from "shivanya-ui";
import { API_URL } from "../../../../components/portal/category/CategoryGrid";
import { adminFetch } from "../../admin-utils";
import { StatisticsAccess } from "../../statistics/StatisticsAccess";
import { ContentAuditEvidence } from "../../../../components/admin/ContentAuditEvidence";
import "./content-audit.css";

type Priority = "High" | "Review" | "No flags";
type PostRow = {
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
type Report = { audit_version?:number; checked_at: string; compared_published_posts: number; priorities: Partial<Record<Priority, number>>;
  rows: PostRow[]; tags: TagRow[] };

const postColumns: (keyof PostRow)[] = ["audit_version", "priority", "audit_score", "post_id", "category", "slug", "title", "public_path",
  "words_en", "words_mr", "words_hi", "source_links", "invalid_links", "repeated_passages", "repeated_with",
  "repeated_examples", "duplicate_metadata", "similar_posts", "seo_score", "seo_coverage", "seo_failed_checks",
  "government_domain_links", "link_evidence", "structured_dates", "structured_documents", "tag_count",
  "current_tags", "tag_issues", "suggested_existing_tags", "issues", "seo_review_checks", "seo_unverified_checks", "editorial_notes", "quality_evidence", "shared_narrative_pct_en", "shared_narrative_pct_mr", "shared_narrative_pct_hi", "image_references", "invalid_image_references", "missing_image_titles", "pdf_reference_candidates", "http_asset_references", "local_asset_references", "reused_image_references", "asset_evidence"];
const tagColumns: (keyof TagRow)[] = ["normalized_tag", "preferred_existing_label", "variants", "published_posts",
  "categories", "post_ids", "review"];
const PAGE_SIZE = 15;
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
  const [selected,setSelected]=useState<number[]>([]);
  const [onlySelected,setOnlySelected]=useState(false);
  const [expanded,setExpanded]=useState<number|null>(null);
  const controller=useRef<AbortController|null>(null);
  useEffect(()=>{
    const current=new AbortController();
    async function restore(){
      try{
        const response=await adminFetch(API_URL+"/admin/seo/content-audit/",{cache:"no-store",signal:current.signal});
        if(!response.ok)throw new Error("Unable to load saved audit ("+response.status+").");
        const data=await response.json() as {report:Report|null};
        if(!current.signal.aborted)setReport(data.report);
      }catch(err){if(!current.signal.aborted)setError(err instanceof Error?err.message:"Saved audit unavailable.");}
      finally{if(!current.signal.aborted)setRestoring(false);}
    }
    void restore();
    return()=>{current.abort();controller.current?.abort();};
  },[]);
  async function run() {
    if(controller.current||restoring)return;
    const current=new AbortController();
    controller.current=current;
    setBusy(true);setError("");
    try {
      const response=await adminFetch(API_URL+"/admin/seo/content-audit/",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({manual:true}),
        cache:"no-store",signal:current.signal,
      });
      if(!response.ok){
        const data=await response.json().catch(()=>null);
        throw new Error(typeof data?.detail==="string"?data.detail:"Audit request returned HTTP "+response.status);
      }
      const result=await response.json() as Report;
      if(!Array.isArray(result.rows)||!Array.isArray(result.tags))throw new Error("Invalid audit report.");
      if(!current.signal.aborted){setReport(result);setSelected([]);setOnlySelected(false);setExpanded(null);setPage(0);}
    }catch(err){if(!current.signal.aborted)setError(err instanceof Error?err.message:"Audit unavailable.");}
    finally{if(controller.current===current){controller.current=null;if(!current.signal.aborted)setBusy(false);}}
  }
  const rows=useMemo(()=>{
    const q=query.trim().toLowerCase();
    return (report?.rows??[]).filter(row=>(!category||row.category===category)&&(!priority||row.priority===priority)
      &&(!onlySelected||selected.includes(row.post_id))&&(!q||[row.title,row.slug,String(row.post_id),row.current_tags].some(value=>value.toLowerCase().includes(q))));
  },[report,query,category,priority,onlySelected,selected]);
  const tags=useMemo(()=>(report?.tags??[]).filter(row=>!query.trim()||[row.normalized_tag,row.variants,row.categories].some(value=>value.toLowerCase().includes(query.trim().toLowerCase()))),[report,query]);
  const total=tab==="posts"?rows.length:tags.length;
  const pages=Math.max(1,Math.ceil(total/PAGE_SIZE));
  const current=Math.min(page,pages-1);
  const visible=rows.slice(current*PAGE_SIZE,(current+1)*PAGE_SIZE);
  const exportRows=selected.length?(report?.rows??[]).filter(row=>selected.includes(row.post_id)):rows;
  function toggle(id:number,checked:boolean){setSelected(old=>checked?[...new Set([...old,id])]:old.filter(value=>value!==id));}
  function exportPosts(format:"csv"|"json"){
    if(!report)return;
    const stamp=report.checked_at.slice(0,10);
    const data=format==="csv"?csv(exportRows,postColumns):JSON.stringify({audit_version:report.audit_version,checked_at:report.checked_at,compared_published_posts:report.compared_published_posts,selected_posts:exportRows.length,rows:exportRows},null,2);
    download(data,"content-audit-"+stamp+"."+format,format==="csv"?"text/csv;charset=utf-8":"application/json");
  }
  return <div className="seo-dashboard-layout content-audit">
    <header className="admin-topbar"><div><span className="admin-eyebrow">SHIVANYAMS SEO MANAGEMENT</span><h1>Content Quality Audit</h1><p>Read-only published post and tag review.</p></div><div className="admin-top-actions"><Link href="/admin/seo" className="admin-secondary-button management-back-button"><ArrowLeftIcon size={16} decorative/><span className="management-back-full">Back to SEO</span><span className="management-back-short">Back</span></Link><button type="button" className="admin-primary-button" disabled={busy||restoring} onClick={()=>void run()}><RefreshIcon size={16} decorative/>{busy?"Auditing…":report?"Refresh content audit":"Run content audit"}</button><Link className="admin-secondary-button" href="/admin/seo/adsense-readiness">AdSense Readiness Audit</Link></div></header>
    <section className="admin-post-panel audit-panel">
      <div className="admin-panel-heading"><div><h2>Content audit overview</h2><p>Manual full-catalogue comparison. Filter individual posts or select a batch after completion.</p></div></div>
      {error&&<p className="admin-error" role="alert">{error}{report?" Previous report retained.":""}</p>}
      {busy&&<p className="audit-status" role="status">Comparing saved published posts. Please avoid refreshing the page.</p>}
      {restoring&&<p className="audit-status" role="status">Loading last saved audit…</p>}
      {!report&&!busy&&!restoring&&<p className="audit-status">Run the audit to generate a report. No posts or tags will be changed.</p>}
      {report&&(report.audit_version??3)<8&&<p className="audit-status">Saved report uses older checks. Refresh content audit to generate the V8 editorial and quality findings.</p>}
      {report&&<><div className="audit-summary">
        <div className="audit-stat"><small>Published posts</small><strong>{report.compared_published_posts}</strong></div>
        {(["High","Review","No flags"] as const).map(key=><div className="audit-stat" key={key} data-priority={key}><small>{key}</small><strong>{report.priorities[key]??0}</strong></div>)}
        <div className="audit-stat"><small>Normalized tags</small><strong>{report.tags.length}</strong></div>
      </div><p className="audit-note">Last checked: {new Date(report.checked_at).toLocaleString()} · Saved report · Refresh after content changes</p></>}
      <p className="audit-note audit-limitations">Advisory findings, not Google or AdSense scores. V8 retains the existing editorial score and adds non-scoring quality advice; optional SEO/tag suggestions and title-only matches remain separate; asset reuse is informational, and saved image and PDF references do not establish live availability. No flags means no automated editorial findings; manual verification remains required. No live link, factual or translation verification. EN/MR/HI lexical duplicate and topic candidates span categories; shared official passages may be justified. Bounded matching is advisory, not semantic verification. Interactive audit supports up to 1,500 published posts and a bounded report; use the CLI for larger catalogues.</p>
    </section>
    {report&&<section className="admin-post-panel audit-panel">
      <div className="audit-tabs">
        <button type="button" aria-pressed={tab==="posts"} onClick={()=>{setTab("posts");setQuery("");setPage(0);}}>Post audit</button>
        <button type="button" aria-pressed={tab==="tags"} onClick={()=>{setTab("tags");setQuery("");setPage(0);}}>Tag audit</button>
      </div>
      <div className="audit-filters">
        <input aria-label={tab==="posts"?"Search posts":"Search tags"} placeholder={tab==="posts"?"Title, slug, ID or tag":"Search tags"} value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}}/>
        {tab==="posts"&&<><select aria-label="Category" value={category} onChange={e=>{setCategory(e.target.value);setPage(0);}}><option value="">All categories</option>{[...new Set(report.rows.map(row=>row.category))].sort().map(key=><option key={key}>{key}</option>)}</select>
          <select aria-label="Priority" value={priority} onChange={e=>{setPriority(e.target.value);setPage(0);}}><option value="">All priorities</option>{["High","Review","No flags"].map(key=><option key={key}>{key}</option>)}</select>
          <label className="audit-selected"><input type="checkbox" checked={onlySelected} onChange={e=>{setOnlySelected(e.target.checked);setPage(0);}}/> Selected only ({selected.length})</label>
          <button type="button" className="admin-secondary-button" onClick={()=>{setSelected([]);setOnlySelected(false);}}>Clear selection</button></>}
      </div>
      {tab==="posts"?<>
        <div className="audit-export"><button type="button" className="admin-secondary-button" disabled={!exportRows.length} onClick={()=>exportPosts("csv")}>Export CSV ({exportRows.length})</button><button type="button" className="admin-secondary-button" disabled={!exportRows.length} onClick={()=>exportPosts("json")}>Export JSON ({exportRows.length})</button><small>Exports selected posts if selected, otherwise filtered posts.</small></div>
        <div className="statistics-table-scroll audit-table-wrap" role="region" aria-label="Published content audit" tabIndex={0}><table className="statistics-table audit-table audit-post-table"><thead><tr>
          <th><input type="checkbox" aria-label="Select current page" checked={visible.length>0&&visible.every(row=>selected.includes(row.post_id))} disabled={!visible.length} onChange={e=>{const ids=visible.map(row=>row.post_id);setSelected(old=>e.target.checked?[...new Set([...old,...ids])]:old.filter(id=>!ids.includes(id)));}}/></th>
          <th>Post</th><th>Category</th><th>Priority</th><th>SEO / coverage</th><th>Repeated</th><th>Tags</th><th>Actions</th>
        </tr></thead><tbody>{visible.map(row=><Fragment key={row.post_id}><tr data-selected={selected.includes(row.post_id)}>
          <td><input type="checkbox" aria-label={"Select "+row.title} checked={selected.includes(row.post_id)} onChange={e=>toggle(row.post_id,e.target.checked)}/></td>
          <td className="audit-post-name"><Link href={row.public_path}>{row.title}</Link><small>#{row.post_id} · {row.slug}</small></td><td className="audit-category">{row.category}</td><td><span className="audit-priority" data-priority={row.priority}>{row.priority}</span></td><td><div className="audit-score"><strong>{row.seo_score??"—"}</strong><small>{row.seo_coverage}% coverage</small></div></td><td>{row.repeated_passages}</td><td>{row.tag_count}</td>
          <td><div className="audit-row-actions"><button type="button" className="admin-secondary-button" aria-expanded={expanded===row.post_id} onClick={()=>setExpanded(expanded===row.post_id?null:row.post_id)}>{expanded===row.post_id?"Hide":"Details"}</button> <Link className="admin-secondary-button" href={"/admin/edit-post/"+encodeURIComponent(row.category)+"/"+encodeURIComponent(row.slug)+"?back="+encodeURIComponent("/admin/seo/content-audit")}>Edit post</Link></div></td>
        </tr>{expanded===row.post_id&&<tr><td colSpan={8} className="audit-evidence-cell"><ContentAuditEvidence row={row} editHref={"/admin/edit-post/"+encodeURIComponent(row.category)+"/"+encodeURIComponent(row.slug)+"?back="+encodeURIComponent("/admin/seo/content-audit")}/></td></tr>}</Fragment>)}
        {!visible.length&&<tr><td colSpan={8} className="audit-empty">No posts match this selection.</td></tr>}</tbody></table></div>
      </>:<>
        <div className="audit-export"><button type="button" className="admin-secondary-button" disabled={!tags.length} onClick={()=>download(csv(tags,tagColumns),"tag-audit-"+report.checked_at.slice(0,10)+".csv","text/csv;charset=utf-8")}>Export tags CSV ({tags.length})</button></div>
        <div className="statistics-table-scroll audit-table-wrap" role="region" aria-label="Tag inventory" tabIndex={0}><table className="statistics-table audit-table audit-tag-table"><thead><tr><th>Tag</th><th>Variants</th><th>Posts</th><th>Categories</th><th>Review</th></tr></thead><tbody>
          {tags.slice(current*PAGE_SIZE,(current+1)*PAGE_SIZE).map(row=><tr key={row.normalized_tag}><td>{row.preferred_existing_label}</td><td>{row.variants}</td><td><details><summary>{row.published_posts} posts</summary><small style={{overflowWrap:"anywhere"}}>{row.post_ids}</small></details></td><td>{row.categories}</td><td>{row.review||"—"}</td></tr>)}
          {!tags.length&&<tr><td colSpan={5} className="audit-empty">No tags match this selection.</td></tr>}
        </tbody></table></div>
      </>}
      <div className="audit-pagination"><button type="button" className="admin-secondary-button" disabled={current===0} onClick={()=>setPage(current-1)}>Previous</button><small>{total} results · {current+1}/{pages}</small><button type="button" className="admin-secondary-button" disabled={current+1>=pages} onClick={()=>setPage(current+1)}>Next</button></div>
    </section>}
  </div>;
}
function ContentAuditRoute(){
  const priority = parseAuditPriority(useSearchParams().get("priority"));
  return <StatisticsAccess>{accountId=><ContentAudit key={accountId+":"+priority} initialPriority={priority}/>}</StatisticsAccess>;
}
export default function ContentAuditPage(){
  return <Suspense fallback={<AdminLoadingSkeleton fullPage/>}><ContentAuditRoute/></Suspense>;
}
