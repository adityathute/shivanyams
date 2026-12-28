"use client";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { formatAdminCategoryLabel } from "@/lib/admin-category-label";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "shivanya-ui";
import { useAuth } from "shivanya-auth";
import { authenticatedFetch } from "../../../../lib/authenticated-fetch";
import { getPortalApiUrl } from "../../../../components/portal/category/CategoryGrid";
import { ContentAuditEvidence, type ContentAuditEvidenceRow } from "../../../../components/admin/ContentAuditEvidence";
import { AdminLoadingSkeleton } from "../../../../components/admin/AdminLoadingSkeleton";
import "../../../admin/seo/content-audit/content-audit.css";
import "../../../admin/statistics/statistics.css";

type Row = ContentAuditEvidenceRow & {post_id:number;title:string;slug:string;category:string;priority:"High"|"Review"|"No flags";can_edit:boolean};
type Report = {checked_at:string;audit_version:number;priorities:Record<string,number>;rows:Row[]};
function StaffAudit({accountId}:{accountId:string}){
  const [result,setResult]=useState<{report:Report|null;error:string}|null>(null);
  const [revision,setRevision]=useState(0);
  const [query,setQuery]=useState("");
  const [priority,setPriority]=useState("");
  const [category,setCategory]=useState("");
  const [page,setPage]=useState(0);
  const [expanded,setExpanded]=useState<number|null>(null);
  const [editable,setEditable]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      try {
        const response=await authenticatedFetch(getPortalApiUrl("staff/seo/content-audit/"),{cache:"no-store",signal:controller.signal});
        if(!response.ok)throw new Error("Audit access unavailable ("+response.status+").");
        const data=await response.json() as {report:Report|null};
        if(!controller.signal.aborted)setResult({report:data.report,error:""});
      }catch(err){if(!controller.signal.aborted)setResult({report:null,error:err instanceof Error?err.message:"Audit unavailable."});}
    }
    void load();return()=>controller.abort();
  },[accountId,revision]);
  const report=result?.report;
  const rows=useMemo(()=>{
    const q=query.trim().toLowerCase().replace(/^#/,"");
    return (report?.rows??[]).filter(row=>(!category||row.category===category)&&(!priority||row.priority===priority)&&(!editable||row.can_edit)&&(!q||[row.title,row.slug,String(row.post_id)].some(value=>value.toLowerCase().includes(q))));
  },[report,query,priority,category,editable]);
  const pages=Math.max(1,Math.ceil(rows.length/15)), current=Math.min(page,pages-1);
  return <main className="admin-page statistics-workspace"><div className="admin-shell"><div className="seo-dashboard-layout content-audit">
    <header className="admin-topbar"><div><span className="admin-eyebrow">SHIVANYAMS CONTENT MANAGEMENT</span><h1>Content Quality Audit</h1><p>Saved findings for published posts in your permitted categories.</p></div><div className="admin-top-actions"><Link className="admin-secondary-button management-back-button" href="/staff"><ArrowLeftIcon size={16} decorative/><span className="management-back-full">Back to Manage Site</span><span className="management-back-short">Back</span></Link><button className="admin-secondary-button" type="button" disabled={!result} onClick={()=>{setResult(null);setRevision(value=>value+1);}}><RefreshGlyph size={16} spinning={!result}/>Reload</button><Link className="admin-secondary-button" href="/staff/seo/adsense-readiness">AdSense Readiness Audit</Link></div></header>
    {!result?<AdminLoadingSkeleton/>:result.error?<p className="admin-error" role="alert">{result.error}</p>:!report?<section className="admin-post-panel audit-panel"><p className="audit-note">No published audit has been saved yet. An administrator must run the full catalogue audit. You can check any working document in the post editor.</p></section>:<>
      <section className="admin-post-panel audit-panel"><div className="audit-summary">
        <div className="audit-stat"><small>Permitted posts</small><strong>{report.rows.length}</strong></div>
        {(["High","Review","No flags"] as const).map(key=><div key={key} className="audit-stat" data-priority={key}><small>{key}</small><strong>{report.priorities[key]??0}</strong></div>)}
      </div><p className="audit-note">Saved audit: {new Date(report.checked_at).toLocaleString()} · Only an administrator refreshes the full catalogue. Cross-post evidence outside your access is restricted.</p>{(report.audit_version??3)<8&&<p className="audit-status">Older report. Ask an administrator to refresh for the V8 checks.</p>}</section>
      <section className="admin-post-panel audit-panel">
        <div className="audit-filters">
          <ManagementSearch aria-label="Search posts" placeholder="Title, slug or #ID" value={query} onValueChange={value=>{setQuery(value);setPage(0);}}/>
          <select aria-label="Category" value={category} onChange={e=>{setCategory(e.target.value);setPage(0);}}><option value="">All permitted categories</option>{[...new Set(report.rows.map(row=>row.category))].sort().map(key=><option key={key} value={key}>{formatAdminCategoryLabel(key)}</option>)}</select>
          <select aria-label="Priority" value={priority} onChange={e=>{setPriority(e.target.value);setPage(0);}}><option value="">All priorities</option>{["High","Review","No flags"].map(key=><option key={key}>{key}</option>)}</select>
          <label className="audit-selected"><input type="checkbox" checked={editable} onChange={e=>{setEditable(e.target.checked);setPage(0);}}/> Editable only</label>
        </div>
        {rows.slice(current*15,(current+1)*15).map(row=><article className="staff-audit-row" key={row.post_id}>
          <div className="staff-audit-row-head"><div><strong>{row.title||row.slug}</strong><small>#{row.post_id} · {row.category}</small></div><span className="audit-priority" data-priority={row.priority}>{row.priority}</span></div>
          <div className="audit-row-actions"><button className="admin-secondary-button" type="button" aria-expanded={expanded===row.post_id} onClick={()=>setExpanded(expanded===row.post_id?null:row.post_id)}>{expanded===row.post_id?"Hide findings":"View findings"}</button><Link className="admin-secondary-button" href={"/staff/preview/post/"+row.post_id+"?back="+encodeURIComponent("/staff/seo/content-audit")}>Preview</Link>{row.can_edit&&<Link className="admin-secondary-button" href={"/staff/editor?target="+row.post_id+"&back="+encodeURIComponent("/staff/seo/content-audit")}>Edit post</Link>}</div>
          {expanded===row.post_id&&<ContentAuditEvidence row={row} editHref={row.can_edit?"/staff/editor?target="+row.post_id+"&back="+encodeURIComponent("/staff/seo/content-audit"):undefined}/>}
        </article>)}
        {!rows.length&&<p className="audit-status">No posts match these filters.</p>}
        <div className="audit-pagination"><button type="button" className="admin-secondary-button" disabled={current===0} onClick={()=>setPage(current-1)}>Previous</button><small>{rows.length} posts · {current+1}/{pages}</small><button type="button" className="admin-secondary-button" disabled={current+1>=pages} onClick={()=>setPage(current+1)}>Next</button></div>
      </section>
    </>}
  </div></div></main>;
}
export default function StaffContentAuditPage(){
  const {user,loading,isAuthenticated}=useAuth();
  if(loading)return <AdminLoadingSkeleton fullPage/>;
  if(!isAuthenticated||!user)return null;
  return <StaffAudit key={String(user.id)} accountId={String(user.id)}/>;
}
