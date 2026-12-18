"use client";
import { ModalCloseButton } from "./ModalCloseButton";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Select } from "shivanya-ui";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import { getPortalApiUrl } from "../portal/category/CategoryGrid";
import { SeoAuditChecks, SeoAuditSummary, type SeoAuditRow } from "./SeoAuditPanel";
import { AdminLoadingSkeleton } from "./AdminLoadingSkeleton";

export type SeoAuditTarget={kind:"post"|"submission";id:number;title:string;score?:number|null;editHref?:string};
type SeoValue=string|string[];
type Report={editable_fields:string[];seo_values:Record<string,SeoValue>;base_token:string;admin:boolean;title:string;slug:string;status:string;version:string;category:string;language:string;languages:string[];score:number|null;coverage:number;rows:SeoAuditRow[]};
export function PostSeoAuditModal({target,onClose}:{target:SeoAuditTarget;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [language,setLanguage]=useState("en");
  const [revision,setRevision]=useState(0);
  const [report,setReport]=useState<Report|null>(null);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState("");
  const [editing,setEditing]=useState<string|null>(null);
  const [changes,setChanges]=useState<Record<string,SeoValue>>({});
  const [saving,setSaving]=useState(false);
  const [notice,setNotice]=useState("");
  const [saveError,setSaveError]=useState("");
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
  async function save(){
    if(!report||saving||!Object.keys(changes).length)return;
    setSaving(true);setSaveError("");
    try{const response=await authenticatedFetch(getPortalApiUrl("seo/corrections/"+target.id+"/create/"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({base_token:report.base_token,language:report.language,changes})});const result=await response.json();if(!response.ok)throw new Error(typeof result.detail==="string"?result.detail:JSON.stringify(result));setChanges({});setEditing(null);setNotice(report.admin?"SEO changes published. Content version unchanged.":"SEO correction submitted for administrator review.");setRevision(value=>value+1);}
    catch(err){setSaveError(err instanceof Error?err.message:"Unable to save SEO changes.");}finally{setSaving(false);}
  }
  function close(){if(!saving&&(!Object.keys(changes).length||window.confirm("Discard unsaved SEO edits?")))onClose();}
  function renderEdit(row:SeoAuditRow){
    if(!report||notice&&!report.admin||!["warning","failed"].includes(row.status))return null;
    const field=["1","2","7"].includes(row.id)?"meta_title_"+report.language:["3","4","8"].includes(row.id)?"meta_description_"+report.language:["6","20"].includes(row.id)?"meta_keywords":null;
    if(!field||!report.editable_fields.includes(field))return null;
    const value=changes[field]??report.seo_values[field]??"";
    return <div className="seo-inline-edit"><button type="button" className="admin-secondary-button" disabled={saving} onClick={()=>setEditing(editing===row.id?null:row.id)}>{editing===row.id?"Hide editor":"Edit SEO"}</button>{editing===row.id&&<><textarea aria-label={field.replaceAll("_"," ")} value={Array.isArray(value)?value.join(", "):value} maxLength={field==="meta_keywords"?3600:field.includes("title")?240:320} onChange={event=>setChanges(previous=>({...previous,[field]:field==="meta_keywords"?event.target.value.split(","):event.target.value}))}/><small>{field==="meta_keywords"?"Comma-separated tags":String(value).length+" characters"}</small></>}</div>;
  }
  return <dialog className="seo-audit-dialog" ref={dialog} aria-labelledby="post-seo-audit-title" onCancel={event=>{event.preventDefault();close();}} onClick={event=>{if(event.target===event.currentTarget)close();}}>
    <div className="seo-audit-modal-layout">
      <header className="seo-audit-modal-header"><div><span className="admin-eyebrow">SHIVANYAMS SEO ANALYSIS</span><h2 id="post-seo-audit-title">Post SEO Audit</h2></div><ModalCloseButton label="Close SEO audit" disabled={saving} onClick={close}/></header>
      <div className="seo-audit-modal-body">
        <h3 className="seo-audit-post-title">{report?.title||target.title}</h3>
        {report&&<div className="seo-audit-post-meta"><div><small>/{report.slug}</small><span className="admin-status"> {report.status.replaceAll("_"," ")} · v{report.version}</span></div><Select size="sm" value={language} aria-label="Audit language" disabled={busy||saving||Object.keys(changes).length>0} onChange={event=>setLanguage(event.target.value)} options={report.languages.map(value=>({value,label:({en:"English",mr:"Marathi",hi:"Hindi"} as Record<string,string>)[value]??value}))}/></div>}
        {busy?<AdminLoadingSkeleton/>:error?<p className="admin-error" role="alert">{error}</p>:report&&<>
          {language==="en"&&target.score!=null&&target.score!==report.score&&<p className="seo-audit-note">Saved audit score has changed since the table loaded. Refresh the table for the latest score.</p>}
          <SeoAuditSummary score={report.score} coverage={report.coverage} rows={report.rows}/>
          {notice&&<p role="status" className="seo-audit-note">{notice}</p>}{saveError&&<p role="alert" className="admin-error">{saveError}</p>}<SeoAuditChecks rows={report.rows} renderEdit={renderEdit}/>
        </>}
      </div>
      <footer className="seo-audit-modal-footer"><button type="button" className="admin-secondary-button" disabled={busy||saving||Object.keys(changes).length>0} onClick={()=>setRevision(value=>value+1)}>Refresh Audit</button>{Object.keys(changes).length>0&&<button type="button" className="admin-primary-button" disabled={saving||busy} onClick={()=>void save()}>{saving?"Saving…":report?.admin?"Publish SEO Only":"Submit SEO Review"}</button>}{target.editHref&&Object.keys(changes).length===0&&<Link className="admin-primary-button" href={target.editHref} onClick={onClose}>Edit Post</Link>}</footer>
    </div>
  </dialog>;
}
