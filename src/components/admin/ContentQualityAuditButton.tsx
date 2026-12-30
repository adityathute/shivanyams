"use client";

import { useEffect, useRef, useState } from "react";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import { getPortalApiUrl } from "../portal/category/CategoryGrid";
import { downloadJsonReport, runContentAudit } from "../../lib/admin-audit-actions";
import Link from "next/link";
import { ConfirmDialog } from "shivanya-ui";
import type { SeoAuditTarget } from "./PostSeoAuditModal";
import { RefreshGlyph } from "./RefreshGlyph";
import { ModalCloseButton } from "./ModalCloseButton";
import { ContentVerificationPanel } from "./ContentVerificationPanel";
import { ContentAuditEvidence, auditScoreForRow, type ContentAuditEvidenceRow, type AuditCorrectionProps } from "./ContentAuditEvidence";

type AuditRow = ContentAuditEvidenceRow & {priority: string};
type IndexedComparison={published_posts:number;indexed_posts:number;coverage_complete:boolean;matched_posts:number;matches:{post_id:number;kind:string;language:string}[];evidence_limited?:boolean;near_matches?:{post_id:number;kind:string;language:string;similarity:number}[];candidate_limit_reached?:boolean;near_evidence_limited?:boolean;limitations:string};
type Result = { indexed_comparison?:IndexedComparison; row: AuditRow | null; checked_at: string | null; cross_post_details_restricted?: boolean; snapshot?:boolean; stale?:boolean; compared_published_posts?:number; can_refresh_catalogue?:boolean; limitations?:string };
function IndexedEvidence({value}:{value:IndexedComparison}){
  return <section className="seo-audit-check">
    <div className="seo-audit-check-head"><div><h4>Indexed catalogue comparison</h4><small>Exact and bounded lexical matches · all categories</small></div><strong className="seo-audit-status" data-status={value.coverage_complete?"passed":"warning"}>{value.coverage_complete?"Index current":"Incomplete index"}</strong></div>
    <p className="seo-audit-note">{value.indexed_posts.toLocaleString()} of {value.published_posts.toLocaleString()} other published posts indexed · {value.matched_posts} matching posts.</p>
    {value.matches.length>0&&<details><summary>Matching evidence{value.evidence_limited?" (sample)":""}</summary><ul>{value.matches.map((match,i)=><li key={match.post_id+":"+i}>#{match.post_id} · {match.kind.replaceAll("_"," ")} · {match.language.toUpperCase()}</li>)}</ul></details>}
    {!!value.near_matches?.length&&<details><summary>Similar content evidence{value.near_evidence_limited?" (sample)":""}</summary><ul>{value.near_matches.map((match,i)=><li key={match.post_id+":"+i}>#{match.post_id} · {match.kind} · {match.language.toUpperCase()} · {match.similarity}%</li>)}</ul></details>}
    {value.candidate_limit_reached&&<p className="seo-audit-note">Candidate limit reached; additional similar posts may exist.</p>}
    <p className="seo-audit-note">{value.limitations} Matches are review candidates, not proof of duplicate content.</p>
  </section>;
}
function Findings({result, snapshot, onCorrect, editHref}: {result: Result; snapshot: boolean}&AuditCorrectionProps) {
  const row=result.row;
  if(!row)return <p className="seo-audit-note">No saved published audit for this post. An administrator can refresh the full Content Audit.</p>;
  return <section className="seo-audit-check content-quality-findings">
    <div className="seo-audit-check-head"><div><h4>{snapshot?"Last published audit":"Checked document"}</h4><small>{result.checked_at?new Date(result.checked_at).toLocaleString():""} · {snapshot?(result.stale===false?"Saved catalogue snapshot":result.stale?"Outdated catalogue snapshot":"Saved snapshot; freshness unknown"):result.indexed_comparison?"Indexed exact comparison":"No cross-post comparison"}</small></div><strong className="seo-audit-status" data-status={row.priority==="High"?"failed":row.priority==="Review"?"warning":"passed"}>{row.priority}</strong></div>
    {snapshot&&typeof result.compared_published_posts==="number"&&<p className="seo-audit-note">Catalogue snapshot: {result.compared_published_posts} published posts compared.</p>}
    <div className="content-quality-score" aria-label="Internal advisory audit score">
      <div><strong>{auditScoreForRow(row)===null?"—":auditScoreForRow(row)+" / 100"}</strong><small>Internal advisory score</small></div>
      <span className="seo-audit-status" data-status={row.priority==="High"?"failed":row.priority==="Review"?"warning":"passed"}>{row.priority}</span>
    </div>
    {result.limitations&&<p className="seo-audit-note">{result.limitations}</p>}
    {result.cross_post_details_restricted&&<p className="seo-audit-note">Cross-post details are restricted for staff.</p>}
    {result.indexed_comparison&&<IndexedEvidence value={result.indexed_comparison}/>}
    <ContentAuditEvidence row={row} comparison={snapshot} onCorrect={onCorrect} editHref={editHref}/>
  </section>;
}
export function PublishedContentFindings({postId,onCorrect,editHref}:{postId:number}&AuditCorrectionProps) {
  const [result,setResult]=useState<Result|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(true);
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      try{
        const response=await authenticatedFetch(getPortalApiUrl("seo/content-audit/post/"+postId+"/"),{cache:"no-store",signal:controller.signal});
        if(response.status===404){if(!controller.signal.aborted)setResult({row:null,checked_at:null});return;}
        if(!response.ok)throw new Error("Saved audit unavailable ("+response.status+").");
        const data:Result=await response.json();
        if(!controller.signal.aborted)setResult(data);
      }catch(err){if(!controller.signal.aborted)setError(err instanceof Error?err.message:"Saved audit unavailable.");}
      finally{if(!controller.signal.aborted)setBusy(false);}
    }
    void load();return()=>controller.abort();
  },[postId]);
  return <>{busy?<p role="status" className="seo-audit-note">Loading saved published findings…</p>:error?<p role="alert" className="admin-error">{error}</p>:result&&<Findings result={result} snapshot onCorrect={onCorrect} editHref={editHref}/>}</>;
}

export function ContentItemFindings({kind,id,editHref}:{kind:"post"|"submission";id:number;editHref?:string}){
  const [result,setResult]=useState<Result|null>(null);
  const [error,setError]=useState("");
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      try{
        const response=await authenticatedFetch(getPortalApiUrl("seo/content-audit/item/"+kind+"/"+id+"/"),{cache:"no-store",signal:controller.signal});
        if(!response.ok)throw new Error("Content audit unavailable ("+response.status+").");
        const value:Result=await response.json();
        if(!controller.signal.aborted)setResult(value);
      }catch(err){if(!controller.signal.aborted)setError(err instanceof Error?err.message:"Content audit unavailable.");}
    }
    void load();return()=>controller.abort();
  },[kind,id]);
  return error?<p role="alert" className="admin-error">{error}</p>:result?<Findings result={result} snapshot={result.snapshot===true} editHref={editHref}/>:<p role="status" className="seo-audit-note">Loading content audit…</p>;
}

export function PostContentAuditModal({target,onClose}:{target:SeoAuditTarget;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const running=useRef<AbortController|null>(null);
  const [result,setResult]=useState<Result|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(true);
  const [refreshing,setRefreshing]=useState(false);
  const [confirmRecheck,setConfirmRecheck]=useState(false);
  const [revision,setRevision]=useState(0);
  const [individual,setIndividual]=useState(false);
  const catalogueAvailable=useRef(false);
  useEffect(()=>{const node=dialog.current;if(node&&!node.open)node.showModal();return()=>{running.current?.abort();if(node?.open)node.close();};},[]);
  useEffect(()=>{
    const controller=new AbortController();
    void (async()=>{try{
      const response=await authenticatedFetch(getPortalApiUrl(target.preview?"seo/content-audit/document/":"seo/content-audit/item/"+target.kind+"/"+target.id+"/"+("?"+new URLSearchParams({...(target.documentScope?{document:target.documentScope}:{}),...(individual?{individual:"1"}:{})}).toString())),{cache:"no-store",signal:controller.signal,...(target.preview?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({category:target.preview.category,document:target.preview.document})}:{})});
      if(!response.ok)throw new Error("Content audit unavailable ("+response.status+").");
      const value:Result=await response.json();if(!controller.signal.aborted){if(!individual)catalogueAvailable.current=value.can_refresh_catalogue===true;setResult(value);}
    }catch(err){if(!controller.signal.aborted){setResult(null);setError(err instanceof Error?err.message:"Audit unavailable.");}}
    finally{if(!controller.signal.aborted)setBusy(false);}})();
    return()=>controller.abort();
  },[target.kind,target.id,target.preview,target.documentScope,revision,individual]);
  function reload(){setBusy(true);setError("");setRevision(v=>v+1);}
  async function refreshCatalogue(){
    if(running.current||!catalogueAvailable.current)return;
    const controller=new AbortController();running.current=controller;setRefreshing(true);setError("");
    try{await runContentAudit(controller.signal);if(!controller.signal.aborted){setIndividual(false);reload();}}
    catch(err){if(!controller.signal.aborted)setError(err instanceof Error?err.message:"Catalogue audit failed.");}
    finally{if(!controller.signal.aborted){running.current=null;setRefreshing(false);}}
  }
  function exportReport(){
    if(!result?.row)return;
    const data={report_type:"post-content",target:{kind:target.kind,id:target.id,title:target.title},...result};
    downloadJsonReport(data,"post-"+target.id+"-content-audit");
  }
  function close(){if(confirmRecheck){setConfirmRecheck(false);return;}if(!refreshing)onClose();}
  return <dialog ref={dialog} className="seo-audit-dialog content-quality-dialog individual-content-dialog" aria-label="Post Content Audit" onCancel={event=>{event.preventDefault();close();}} onClick={event=>{if(event.target===event.currentTarget)close();}}>
    <div className="seo-audit-modal-layout">
      <header className="seo-audit-modal-header"><div><span className="admin-eyebrow">SHIVANYAMS CONTENT QUALITY</span><h2>Post Content Audit</h2></div><ModalCloseButton label="Close content audit" disabled={refreshing} onClick={close}/></header>
      <div className="seo-audit-modal-body">
        <div className="seo-audit-post-meta"><div><small>{target.kind==="post"?"Post":"Submission"} #{target.id}</small><h3 className="seo-audit-post-title">{target.title}</h3></div></div>
        {error&&<p role="alert" className="admin-error">{error}</p>}
        {!busy&&!refreshing&&result?.snapshot&&result.can_refresh_catalogue&&target.kind==="post"&&!target.preview&&<details className="content-verification-disclosure"><summary><span>Manual verification</span><small>Record official evidence for this published revision</small></summary><ContentVerificationPanel key={target.id+":"+revision} postId={target.id} onSaved={()=>{setIndividual(false);reload();}}/></details>}
        {refreshing?<p role="status" className="seo-audit-note">Running the bounded full published catalogue audit…</p>:busy?<p role="status" className="seo-audit-note">Loading content audit…</p>:result&&<Findings result={result} snapshot={result.snapshot===true} editHref={target.editHref}/>}

      </div>
      <footer className="seo-audit-modal-footer individual-audit-actions">
        <button type="button" className="admin-secondary-button individual-audit-recheck" aria-busy={busy||refreshing} disabled={busy||refreshing} onClick={()=>{if(target.kind==="post"&&!target.preview)setIndividual(true);reload();}}><RefreshGlyph spinning={busy||refreshing}/><span>{busy||refreshing?"Checking…":"Recheck Post"}</span></button>
        {catalogueAvailable.current&&<button type="button" className="admin-secondary-button" disabled={busy||refreshing} onClick={()=>setConfirmRecheck(true)}>Recheck Catalogue</button>}
        {target.editHref&&<Link className="admin-primary-button" href={target.editHref} onClick={event=>{if(refreshing){event.preventDefault();return;}onClose();}} aria-disabled={refreshing}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m14 5 5 5M4 20l4-1 12-12-4-4L4 15z"/></svg><span>Edit Post</span></Link>}
        <button type="button" className="admin-secondary-button" disabled={busy||refreshing||!result?.row} onClick={exportReport}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/></svg><span>Download JSON</span></button>
      </footer>
    </div>
    <ConfirmDialog open={confirmRecheck} title="Recheck published posts?" message="Recheck all published posts to update cross-post evidence. This refreshes the audit report without changing post content." confirmText="Recheck Audit" cancelText="Cancel" variant="primary" closeOnEscape={false} onCancel={()=>setConfirmRecheck(false)} onConfirm={()=>{setConfirmRecheck(false);void refreshCatalogue();}}/>
  </dialog>;
}

type Props={category:string;document:object;postId?:number|null;className?:string;label?:string}&AuditCorrectionProps;
function AuditDialog({category,document,postId,onClose,onCorrect,editHref}:{category:string;document:object;postId?:number|null;onClose:()=>void}&AuditCorrectionProps){
  const dialog=useRef<HTMLDialogElement>(null);
  const body=useRef<HTMLDivElement>(null);
  const [tab,setTab]=useState<"working"|"published">("working");
  function changeTab(next:"working"|"published"){
    setTab(next);
    if(body.current)body.current.scrollTop=0;
  }
  const [result,setResult]=useState<Result|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(true);
  useEffect(()=>{
    const node=dialog.current;
    if(node&&!node.open)node.showModal();
    return()=>{if(node?.open)node.close();};
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      try{
        const response=await authenticatedFetch(getPortalApiUrl("seo/content-audit/document/"),{
          method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({category,document}),
          signal:controller.signal,cache:"no-store",
        });
        const data=await response.json().catch(()=>null);
        if(!response.ok)throw new Error(typeof data?.detail==="string"?data.detail:"Audit unavailable ("+response.status+").");
        if(!controller.signal.aborted)setResult(data as Result);
      }catch(err){if(!controller.signal.aborted)setError(err instanceof Error?err.message:"Audit unavailable.");}
      finally{if(!controller.signal.aborted)setBusy(false);}
    }
    void load();return()=>controller.abort();
  },[category,document]);
  return <dialog ref={dialog} className="seo-audit-dialog content-quality-dialog" aria-label="Content Quality Audit" onCancel={event=>{event.preventDefault();onClose();}} onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
    <div className="seo-audit-modal-layout"><header className="seo-audit-modal-header"><div><span className="admin-eyebrow">SHIVANYAMS CONTENT QUALITY</span><h2>Content Audit{postId?" · #"+postId:""}</h2></div><ModalCloseButton label="Close content audit" onClick={onClose}/></header>
    <div className="content-quality-toolbar">
      {postId!=null&&<div className="content-quality-tabs" role="group" aria-label="Audit report">
        <button type="button" aria-pressed={tab==="working"} onClick={()=>changeTab("working")}>Current document</button>
        <button type="button" aria-pressed={tab==="published"} onClick={()=>changeTab("published")}>Last published audit</button>
      </div>}
      <p>Read-only advisory checks. Verify sources and translations manually. Edit the post and reopen to recheck.</p>
    </div>
    <div className="seo-audit-modal-body" ref={body}>
      <div hidden={tab!=="working"} className="content-quality-report">
        {busy?<p className="content-quality-state" role="status">Checking working document…</p>:error?<p role="alert" className="admin-error">{error}</p>:result&&<Findings result={result} snapshot={false} onCorrect={onCorrect} editHref={editHref}/>}
      </div>
      {postId!=null&&<div hidden={tab!=="published"} className="content-quality-report"><PublishedContentFindings key={postId} postId={postId} onCorrect={onCorrect} editHref={editHref}/></div>}
    </div><footer className="seo-audit-modal-footer"><span className="content-quality-footer-note">No content changes saved</span><button type="button" className="admin-secondary-button" onClick={onClose}>Close</button></footer></div>
  </dialog>;
}
export function ContentQualityAuditButton({category,document,postId,className="admin-secondary-button",label="Content Audit",onCorrect,editHref}:Props){
  const [snapshot,setSnapshot]=useState<object|null>(null);
  return <><button type="button" className={className} onClick={()=>setSnapshot(document)}>{label}</button>{snapshot&&<AuditDialog category={category} document={snapshot} postId={postId} onClose={()=>setSnapshot(null)} editHref={editHref} onCorrect={onCorrect?target=>{setSnapshot(null);onCorrect(target);}:undefined}/>}</>;
}


/** One initial check per editor/category, manual recheck after edits. No per-keystroke requests. */
export function ContentAuditEditorPanel({category,document,revision,postId,onCorrect}:{category:string;document:object;revision:string;postId?:number|null;onCorrect:NonNullable<AuditCorrectionProps["onCorrect"]>}){
  const [snapshot,setSnapshot]=useState(()=>({category,document,revision}));
  const [result,setResult]=useState<Result|null>(null);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState("");
  const [published,setPublished]=useState(false);
  const stale=revision!==snapshot.revision||category!==snapshot.category;
  useEffect(()=>{
    const controller=new AbortController();
    async function check(){
      try{
        const response=await authenticatedFetch(getPortalApiUrl("seo/content-audit/document/"),{
          method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({category:snapshot.category,document:snapshot.document}),cache:"no-store",signal:controller.signal,
        });
        const data=await response.json().catch(()=>null);
        if(!response.ok)throw new Error(typeof data?.detail==="string"?data.detail:"Audit unavailable ("+response.status+").");
        if(!data?.row||!Number.isFinite(Date.parse(data.checked_at)))throw new Error("Invalid document audit response.");
        if(!controller.signal.aborted)setResult(data as Result);
      }catch(err){if(!controller.signal.aborted){setResult(null);setError(err instanceof Error?err.message:"Audit unavailable.");}}
      finally{if(!controller.signal.aborted)setBusy(false);}
    }
    void check();return()=>controller.abort();
  },[snapshot]);
  const row=!busy&&!error&&!stale?result?.row:null;
  const count=new Set((row?.issues??"").split(" | ").map(value=>value.trim()).filter(Boolean)).size;
  const score=typeof row?.audit_score==="number"&&Number.isFinite(row.audit_score)?Math.max(0,Math.min(100,row.audit_score)):null;
  const tone=row?.priority==="High"?"poor":row?.priority==="Review"?"warning":row?.priority==="No flags"?"good":"neutral";
  return <section className="post-editor-quality-panel" aria-label="Content quality audit">
    <header><div><h2>Content Quality Audit</h2><p>Review content quality before publishing or submitting.</p></div>
      <button type="button" className="admin-secondary-button quality-recheck" aria-busy={busy} disabled={busy} onClick={()=>{setError("");setBusy(true);setSnapshot({category,document,revision});}}><RefreshGlyph spinning={busy}/>{busy?"Checking…":"Recheck content"}</button></header>
    {error&&<p role="alert" className="admin-error">{error}</p>}
    {stale&&<p className="quality-stale-note" role="status">Content has changed since the last check. Recheck to see updated findings.</p>}
    <div className="quality-score-summary" data-tone={tone} aria-busy={busy}>
      <svg className="quality-score-ring" viewBox="0 0 100 100" role="img" aria-label={score===null?"Audit score unavailable":"Audit score "+score+" out of 100"}>
        <circle className="quality-ring-track" cx="50" cy="50" r="42" fill="none" strokeWidth="6"/>
        {score!==null&&<circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" pathLength="100" strokeDasharray={score+" 100"} transform="rotate(-90 50 50)"/>}
        <text x="50" y="49" textAnchor="middle" fontSize="28" fontWeight="700" fill="currentColor">{score??"—"}</text>
        <text className="quality-ring-caption" x="50" y="66" textAnchor="middle" fontSize="11">out of 100</text>
      </svg>
      <div className="quality-score-copy"><strong>{busy?"Checking content…":error?"Audit unavailable":row?.priority==="High"?"High priority":row?.priority==="Review"?"Review recommended":row?.priority==="No flags"?"No editorial flags":stale?"Stale — recheck required":"Not checked"}</strong><b>{row?.priority==="High"||row?.priority==="Review"?"Content improvements required":row?.priority==="No flags"?"No scoring flags reported":"Current working document"}</b><small>{stale?"Document changed · recheck required":error?"No verified result":busy?"Check in progress":"Current working document"}</small><small>Cross-post comparison not performed</small>{result?.checked_at&&<small>Checked: {new Date(result.checked_at).toLocaleString()}</small>}</div>
    </div>
    <div className="quality-summary-metrics">
      <div><small>Editorial flags</small><strong data-tone={tone}>{row?count:"—"}</strong></div>
      <div><small>Audit score</small><strong data-tone={tone}>{score===null?"—":score+" / 100"}</strong></div>
      <div><small>Published audit</small><strong>{postId==null?"—":"Open report"}</strong></div>
    </div>
    {row&&<details className="quality-editor-disclosure"><summary><strong>Current document</strong><span>{count} editorial flags · {row.priority}</span></summary><Findings result={result!} snapshot={false} onCorrect={onCorrect}/></details>}
    {postId!=null&&<details className="quality-editor-disclosure" onToggle={event=>{if(event.currentTarget.open)setPublished(true);}}><summary><strong>Last published audit</strong><span>Open saved report</span></summary>{published&&<PublishedContentFindings key={postId} postId={postId} onCorrect={onCorrect}/>}</details>}
    {postId==null&&<p className="quality-published-empty">No published audit available for this new document.</p>}
    <p className="quality-advisory">Automated checks are advisory. Complete the manual verification checklist in the report; this does not certify Google approval.</p>
  </section>;
}
