"use client";

import { useEffect, useRef, useState } from "react";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import { getPortalApiUrl } from "../portal/category/CategoryGrid";
import { ModalCloseButton } from "./ModalCloseButton";
import { ContentAuditEvidence, type ContentAuditEvidenceRow, type AuditCorrectionProps } from "./ContentAuditEvidence";

type AuditRow = ContentAuditEvidenceRow & {priority: string};
type Result = { row: AuditRow | null; checked_at: string | null; cross_post_details_restricted?: boolean };
function Findings({result, snapshot, onCorrect, editHref}: {result: Result; snapshot: boolean}&AuditCorrectionProps) {
  const row=result.row;
  if(!row)return <p className="seo-audit-note">No saved published audit for this post. An administrator can refresh the full Content Audit.</p>;
  return <section className="seo-audit-check content-quality-findings">
    <div className="seo-audit-check-head"><div><h4>{snapshot?"Last published audit":"Checked working document"}</h4><small>{result.checked_at?new Date(result.checked_at).toLocaleString():""} · {snapshot?"Snapshot; may be outdated":"No cross-post comparison"}</small></div><strong className="seo-audit-status" data-status={row.priority==="High"?"failed":row.priority==="Review"?"warning":"passed"}>{row.priority}</strong></div>
    {result.cross_post_details_restricted&&<p className="seo-audit-note">Cross-post details are restricted for staff.</p>}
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
