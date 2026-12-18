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
type Report={effective_title:string;effective_description:string;title_source:string;description_source:string;current_values:Record<string,string>;editable_fields:string[];seo_values:Record<string,SeoValue>;base_token:string;admin:boolean;title:string;slug:string;status:string;version:string;category:string;language:string;languages:string[];score:number|null;coverage:number;rows:SeoAuditRow[]};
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
    try{const response=await authenticatedFetch(getPortalApiUrl("seo/corrections/"+target.id+"/create/"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({base_token:report.base_token,language:report.language,changes:Object.fromEntries(Object.entries(changes).map(([field,value])=>[field,Array.isArray(value)?value.map(tag=>tag.trim()).filter(Boolean):value.trim()]))})});const result=await response.json();if(!response.ok)throw new Error(typeof result.detail==="string"?result.detail:JSON.stringify(result));setChanges({});setEditing(null);setNotice(report.admin?"SEO changes published. Content version unchanged.":"SEO correction submitted for administrator review.");setRevision(value=>value+1);}
    catch(err){setSaveError(err instanceof Error?err.message:"Unable to save SEO changes.");}finally{setSaving(false);}
  }
  function close(){if(!saving&&(!Object.keys(changes).length||window.confirm("Discard unsaved SEO edits?")))onClose();}
  function renderEdit(row:SeoAuditRow){
    if(!report)return null;
    const field=["1","2","7"].includes(row.id)?"meta_title_"+report.language:["3","4","8"].includes(row.id)?"meta_description_"+report.language:["6","20"].includes(row.id)?"meta_keywords":null;
    const isImprovement=["warning","failed"].includes(row.status);
    const current=report.current_values??{};
    const fallback=(prefix:string)=>current[prefix+"_"+report.language]||current[prefix+"_en"]||current[prefix+"_mr"]||current[prefix+"_hi"]||"";
    if(!field){
      const shown:Record<string,string>={"11":fallback("summary"),"21":report.slug,"28":current.featured_image_url||"","38":["en","mr","hi"].map(lang=>lang.toUpperCase()+": "+(current["title_"+lang]||"Missing")).join("\n"),"39":["en","mr","hi"].map(lang=>lang.toUpperCase()+": "+(current["summary_"+lang]||"Missing")).join("\n")};
      return <div className="seo-inline-edit">{row.id in shown&&<div className="seo-current-value"><small>Current saved value · Read-only</small><p>{shown[row.id]||"Not provided"}</p></div>}{isImprovement&&<small className="seo-edit-hint">{["21","22"].includes(row.id)?"Protected URL — cannot be changed through SEO-only editing.":target.editHref?<Link href={target.editHref} onClick={close}>Correct in post editor</Link>:"Requires content or technical verification."}</small>}</div>;
    }
    const stored=report.seo_values[field]??"";
    const isTitle=field.startsWith("meta_title_");
    const isTags=field==="meta_keywords";
    const effective=isTags?(Array.isArray(stored)?stored.join(", "):""):(isTitle?report.effective_title:report.effective_description)??"";
    const source=isTitle?report.title_source:report.description_source;
    const canEdit=isImprovement&&report.editable_fields.includes(field)&&!(notice&&!report.admin);
    const value=changes[field]??stored;
    const savedText=Array.isArray(stored)?stored.join(", "):stored;
    const fieldLabel=isTags?"SEO keywords":isTitle?"SEO title":"SEO description";
    const textValue=Array.isArray(value)?value.join(","):value;
    const isEditing=editing===row.id&&canEdit;
    return <div className="seo-inline-edit">
      <div className="seo-current-value"><small>Current saved {fieldLabel} · Read-only</small><p>{savedText.trim()?savedText:"Blank — no "+fieldLabel.toLowerCase()+" saved"}</p>{!isTags&&<small>{Array.from(savedText).length} saved characters</small>}</div>
      {!isTags&&source!==field&&effective&&<div className="seo-current-value"><small>Effective audit {isTitle?"title":"description"} · Fallback only</small><p>{effective}</p><small>Source: {source?.startsWith("meta_")?"Other language SEO metadata":isTitle?"Post title":"Post summary"} · {Array.from(effective).length} audited characters</small></div>}
      {canEdit&&<button type="button" className="admin-secondary-button" disabled={saving} onClick={()=>setEditing(isEditing?null:row.id)}>{isEditing?"Hide editor":"Edit SEO"}</button>}
      {isEditing&&<div className="seo-inline-field"><label>Edit {fieldLabel}</label><textarea aria-label={field.replaceAll("_"," ")} value={textValue} placeholder={isTags?"Enter SEO keywords":isTitle?"Enter SEO title":"Enter SEO description"} disabled={saving} rows={field.includes("title")?2:3} maxLength={field==="meta_keywords"?3600:field.includes("title")?240:320} onChange={event=>setChanges(previous=>({...previous,[field]:field==="meta_keywords"?event.target.value.split(","):event.target.value}))}/><div className="seo-inline-field-meta"><small>{field==="meta_keywords"?"Comma-separated tags":Array.from(textValue).length+" characters · Recommended "+(field.includes("title")?"30–60":"120–160")}</small><button type="button" className="seo-reset-edit" disabled={saving} onClick={()=>{setChanges(previous=>{const next={...previous};delete next[field];return next;});setEditing(null);}}>Reset</button></div></div>}
      {!isEditing&&field in changes&&<div className="seo-current-value"><small>Unsaved correction</small><p>{textValue}</p></div>}
    </div>;
  }
  return <dialog className="seo-audit-dialog" ref={dialog} aria-labelledby="post-seo-audit-title" onCancel={event=>{event.preventDefault();close();}} onClick={event=>{if(event.target===event.currentTarget)close();}}>
    <div className="seo-audit-modal-layout">
      <header className="seo-audit-modal-header"><div><span className="admin-eyebrow">SHIVANYAMS SEO ANALYSIS</span><h2 id="post-seo-audit-title">Post SEO Audit</h2></div><ModalCloseButton label="Close SEO audit" disabled={saving} onClick={close}/></header>
      <div className="seo-audit-modal-body">
        <div className="seo-audit-post-meta"><div><small>Post title · Read-only</small><h3 className="seo-audit-post-title">{report?.title||target.title}</h3>{report&&<><small>/{report.slug}</small><span className="admin-status"> {report.status.replaceAll("_"," ")} · v{report.version}</span></>}</div>{report&&(report.languages.length>1?<div className="seo-language-control"><Select size="sm" fullWidth value={language} aria-label="Audit language" disabled={busy||saving||Object.keys(changes).length>0} onChange={event=>setLanguage(event.target.value)} options={report.languages.map(value=>({value,label:({en:"English",mr:"Marathi",hi:"Hindi"} as Record<string,string>)[value]??value}))}/></div>:<span className="seo-language-static">English</span>)}</div>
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
