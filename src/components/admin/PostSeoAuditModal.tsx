"use client";
import { ModalCloseButton } from "./ModalCloseButton";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import { getPortalApiUrl } from "../portal/category/CategoryGrid";
import { SeoAuditChecks, SeoAuditSummary, type SeoAuditRow } from "./SeoAuditPanel";
import { AdminLoadingSkeleton } from "./AdminLoadingSkeleton";

export type SeoAuditTarget={kind:"post"|"submission";id:number;title:string;score?:number|null;editHref?:string};
type Report={title:string;slug:string;status:string;version:string;category:string;language:string;languages:string[];score:number|null;coverage:number;rows:SeoAuditRow[]};
export function PostSeoAuditModal({target,onClose}:{target:SeoAuditTarget;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [language,setLanguage]=useState("en");
  const [revision,setRevision]=useState(0);
  const [report,setReport]=useState<Report|null>(null);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState("");
  useEffect(()=>{const element=dialog.current;if(element&&!element.open)element.showModal();return()=>{if(element?.open)element.close();};},[]);
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      setBusy(true);setError("");
      try{
        const response=await authenticatedFetch(getPortalApiUrl("seo/audit/"+target.kind+"/"+target.id+"/?language="+language),{signal:controller.signal,cache:"no-store"});
        if(!response.ok)throw new Error("Unable to load saved audit ("+response.status+").");
        const value:Report=await response.json();
        if(!controller.signal.aborted)setReport(value);
      }catch(err){if(!controller.signal.aborted){setReport(null);setError(err instanceof Error?err.message:"Audit unavailable.");}}
      finally{if(!controller.signal.aborted)setBusy(false);}
    }
    void load();return()=>controller.abort();
  },[target.kind,target.id,language,revision]);
  return <dialog className="seo-audit-dialog" ref={dialog} aria-labelledby="post-seo-audit-title" onCancel={event=>{event.preventDefault();onClose();}} onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
    <div className="seo-audit-modal-layout">
      <header className="seo-audit-modal-header"><div><span className="admin-eyebrow">SHIVANYAMS SEO ANALYSIS</span><h2 id="post-seo-audit-title">Post SEO Audit</h2></div><ModalCloseButton label="Close SEO audit" onClick={onClose}/></header>
      <div className="seo-audit-modal-body">
        <h3 className="seo-audit-post-title">{report?.title||target.title}</h3>
        {report&&<div className="seo-audit-post-meta"><div><small>/{report.slug}</small><span className="admin-status"> {report.status.replaceAll("_"," ")} · v{report.version}</span></div><select value={language} aria-label="Audit language" disabled={busy} onChange={event=>setLanguage(event.target.value)}>{report.languages.map(value=><option key={value} value={value}>{({en:"English",mr:"Marathi",hi:"Hindi"} as Record<string,string>)[value]}</option>)}</select></div>}
        {busy?<AdminLoadingSkeleton/>:error?<p className="admin-error" role="alert">{error}</p>:report&&<>
          {language==="en"&&target.score!=null&&target.score!==report.score&&<p className="seo-audit-note">Saved audit score has changed since the table loaded. Refresh the table for the latest score.</p>}
          <SeoAuditSummary score={report.score} coverage={report.coverage} rows={report.rows}/>
          <SeoAuditChecks rows={report.rows}/>
        </>}
      </div>
      <footer className="seo-audit-modal-footer"><button type="button" className="admin-secondary-button" disabled={busy} onClick={()=>setRevision(value=>value+1)}>Refresh Audit</button><button type="button" className="admin-secondary-button" onClick={onClose}>Close</button>{target.editHref&&<Link className="admin-primary-button" href={target.editHref} onClick={onClose}>Edit Post</Link>}</footer>
    </div>
  </dialog>;
}
