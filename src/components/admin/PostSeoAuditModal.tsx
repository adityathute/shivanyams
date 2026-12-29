"use client";
import { PostContentAuditModal } from "./ContentQualityAuditButton";
import { downloadJsonReport, CONTENT_AUDIT_UPDATED } from "../../lib/admin-audit-actions";
import { RefreshGlyph } from "./RefreshGlyph";
import { ModalCloseButton } from "./ModalCloseButton";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDownIcon, ChevronUpIcon, Select, Textarea } from "shivanya-ui";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import { getPortalApiUrl } from "../portal/category/CategoryGrid";
import { SeoAuditChecks, SeoAuditSummary, type SeoAuditRow } from "./SeoAuditPanel";
import { AdminLoadingSkeleton } from "./AdminLoadingSkeleton";

export type SeoAuditTarget={kind:"post"|"submission";id:number;title:string;score?:number|null;editHref?:string;documentScope?:"latest"|"published";preview?:{category:string;document:object;version:string;status:string}};
type SeoValue=string|string[];
type Preview={score:number|null;rows:SeoAuditRow[];effective_title:string;effective_description:string;can_save:boolean;reason:string};
const normalizeChanges=(changes:Record<string,SeoValue>)=>Object.fromEntries(Object.entries(changes).map(([field,value])=>[field,Array.isArray(value)?value.map(tag=>tag.trim()).filter(Boolean):value.trim()]));
type Report={checked_at?:string;effective_title:string;effective_description:string;title_source:string;description_source:string;current_values:Record<string,string>;editable_fields:string[];seo_values:Record<string,SeoValue>;base_token:string;admin:boolean;title:string;slug:string;status:string;version:string;category:string;language:string;languages:string[];score:number|null;coverage:number;rows:SeoAuditRow[]};
export function PostSeoAuditModal({target,onClose,initialTab="improve"}:{target:SeoAuditTarget;onClose:()=>void;initialTab?:"improve"|"content"}){
  return initialTab==="content"?<PostContentAuditModal target={target} onClose={onClose}/>:<SeoDialog target={target} onClose={onClose}/>;
}
function SeoDialog({target,onClose}:{target:SeoAuditTarget;onClose:()=>void}){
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
  const [tab,setTab]=useState<"overview"|"improve"|"all">("overview");
  const [preview,setPreview]=useState<{key:string;data:Preview}|null>(null);
  const [previewError,setPreviewError]=useState<{key:string;message:string}|null>(null);
  const changeKey=JSON.stringify(normalizeChanges(changes));
  const previewKey=(report?.base_token??"")+":"+language+":"+changeKey;
  const currentPreview=preview?.key===previewKey?preview.data:null;
  const currentPreviewError=previewError?.key===previewKey?previewError.message:"";
  useEffect(()=>{
    if(!report?.base_token||changeKey==="{}")return;
    const controller=new AbortController();
    const timer=window.setTimeout(async()=>{try{const response=await authenticatedFetch(getPortalApiUrl("seo/corrections/"+target.id+"/preview/"),{method:"POST",headers:{"Content-Type":"application/json"},signal:controller.signal,body:JSON.stringify({base_token:report.base_token,language:report.language,changes:JSON.parse(changeKey)})});const data=await response.json();if(!response.ok)throw new Error(typeof data.detail==="string"?data.detail:JSON.stringify(data));if(!controller.signal.aborted){setPreview({key:previewKey,data});setPreviewError(null);}}catch(err){if(!controller.signal.aborted)setPreviewError({key:previewKey,message:err instanceof Error?err.message:"Preview unavailable."});}},400);
    return()=>{window.clearTimeout(timer);controller.abort();};
  },[report,changeKey,previewKey,target.id]);
  useEffect(()=>{const element=dialog.current;if(element&&!element.open)element.showModal();return()=>{if(element?.open)element.close();};},[]);
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      setBusy(true);setError("");
      try{
        const response=await authenticatedFetch(getPortalApiUrl("seo/audit/"+target.kind+"/"+target.id+"/?language="+language+(target.documentScope?"&document="+target.documentScope:"")),{signal:controller.signal,cache:"no-store",...(target.preview?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(target.preview)}:{})});
        if(!response.ok)throw new Error("Unable to load saved audit ("+response.status+").");
        const value:Report=await response.json();
        if(!controller.signal.aborted)setReport(value);
      }catch(err){if(!controller.signal.aborted){setReport(null);setError(err instanceof Error?err.message:"Audit unavailable.");}}
      finally{if(!controller.signal.aborted)setBusy(false);}
    }
    void load();return()=>controller.abort();
  },[target.kind,target.id,target.preview,target.documentScope,language,revision]);
  async function save(){
    if(!report||saving||!Object.keys(changes).length||!currentPreview?.can_save)return;
    setSaving(true);setSaveError("");
    try{const response=await authenticatedFetch(getPortalApiUrl("seo/corrections/"+target.id+"/create/"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({base_token:report.base_token,language:report.language,changes:normalizeChanges(changes)})});const result=await response.json();if(!response.ok)throw new Error(typeof result.detail==="string"?result.detail:JSON.stringify(result));setChanges({});setEditing(null);setNotice(report.admin?"SEO changes published. Content version unchanged.":"SEO correction submitted for administrator review.");setRevision(value=>value+1);window.dispatchEvent(new Event(CONTENT_AUDIT_UPDATED));}
    catch(err){setSaveError(err instanceof Error?err.message:"Unable to save SEO changes.");}finally{setSaving(false);}
  }
  function close(){if(!saving&&(!Object.keys(changes).length||window.confirm("Discard unsaved SEO edits?")))onClose();}
  function fieldFor(row:SeoAuditRow){
    if(!report)return null;
    return ["1","2","7"].includes(row.id)?"meta_title_"+report.language:["3","4","8"].includes(row.id)?"meta_description_"+report.language:["6","20"].includes(row.id)?"meta_keywords":null;
  }
  function renderField(field:string,rows:SeoAuditRow[]){
    if(!report)return null;
    const stored=report.seo_values[field]??"";
    const isTitle=field.startsWith("meta_title_"),isTags=field==="meta_keywords";
    const fieldLabel=isTags?"SEO keywords":isTitle?"SEO title":"SEO description";
    const savedText=Array.isArray(stored)?stored.join(", "):stored;
    const value=changes[field]??stored;
    const textValue=Array.isArray(value)?value.join(","):value;
    const effective=isTitle?report.effective_title:report.effective_description;
    const source=isTitle?report.title_source:report.description_source;
    const canEdit=report.editable_fields.includes(field)&&!(notice&&!report.admin);
    const isEditing=editing===field&&canEdit;
    return <article className="seo-audit-check seo-grouped-field" key={field}>
      <div className="seo-audit-check-head"><div><h4>{fieldLabel}</h4><small>{rows.filter(row=>["warning","failed"].includes(row.status)).length} improvements · {field in changes?"Unsaved changes":"Saved"}</small></div>{canEdit&&<button type="button" className="admin-secondary-button" disabled={saving} onClick={()=>setEditing(isEditing?null:field)}>{isEditing?"Hide editor":"Edit"}</button>}</div>
      <div className="seo-current-value"><small>Current saved {fieldLabel} · Read-only</small><p>{savedText.trim()?savedText:"Blank — not provided"}</p>{!isTags&&<small>{Array.from(savedText).length} saved characters</small>}</div>
      {!isTags&&source!==field&&effective&&<small>Audit fallback: {effective} ({source.replaceAll("_"," ")})</small>}
      <details open className="seo-audit-disclosure"><summary><span>Related checks ({rows.length})</span><span className="seo-disclosure-icons" aria-hidden="true"><ChevronDownIcon size={14} className="seo-disclosure-down"/><ChevronUpIcon size={14} className="seo-disclosure-up"/></span></summary>{rows.map(row=><div className="seo-grouped-rule" key={row.id}><strong>{row.label}</strong><span className="seo-audit-status" data-status={row.status}>{row.status}</span><small>{row.detail}</small></div>)}</details>
      {isEditing&&<div className="seo-inline-field"><Textarea label={"Edit "+fieldLabel} size="sm" fullWidth aria-label={fieldLabel} value={textValue} placeholder={"Enter "+fieldLabel} disabled={saving} rows={isTitle?2:3} maxLength={isTags?3600:isTitle?240:320} onChange={event=>setChanges(previous=>({...previous,[field]:isTags?event.target.value.split(","):event.target.value}))}/><div className="seo-inline-field-meta"><small>{isTags?"Comma-separated keywords":Array.from(textValue).length+" characters · Recommended "+(isTitle?"30–60":"120–160")}</small><button type="button" className="seo-reset-edit" disabled={saving} onClick={()=>{setChanges(previous=>{const next={...previous};delete next[field];return next;});setEditing(null);}}>Reset</button></div></div>}
      {!isEditing&&field in changes&&<div className="seo-current-value"><small>Proposed value</small><p>{textValue||"Blank"}</p></div>}
    </article>;
  }
  function renderEdit(row:SeoAuditRow){
    if(!report)return null;
    const current=report.current_values??{};
    const field=fieldFor(row);
    if(field){const value=report.seo_values[field];return <div className="seo-current-value"><small>Saved SEO metadata · Read-only</small><p>{(Array.isArray(value)?value.join(", "):value)||"Blank — not provided"}</p></div>;}
    const shown:Record<string,string>={"11":current["summary_"+report.language]||current.summary_en||"","21":report.slug,"28":current.featured_image_url||"","38":["en","mr","hi"].map(lang=>lang.toUpperCase()+": "+(current["title_"+lang]||"Missing")).join("\n"),"39":["en","mr","hi"].map(lang=>lang.toUpperCase()+": "+(current["summary_"+lang]||"Missing")).join("\n")};
    return <div className="seo-inline-edit">{row.id in shown&&<div className="seo-current-value"><small>Current saved value · Read-only</small><p>{shown[row.id]||"Not provided"}</p></div>}{["warning","failed"].includes(row.status)&&<small className="seo-edit-hint">{["21","22"].includes(row.id)?"Protected URL":target.editHref?<Link href={target.editHref} onClick={event=>{if(Object.keys(changes).length&&!window.confirm("Discard unsaved SEO edits?"))event.preventDefault();}}>Correct in post editor</Link>:"Requires content or technical verification."}</small>}</div>;
  }
  function exportReport(){if(!report)return;const saved:Partial<Report>={...report};delete saved.base_token;const data={report_type:"post-seo",target:{kind:target.kind,id:target.id},...saved};downloadJsonReport(data,"post-"+target.id+"-seo-"+report.language);}
  return <dialog className="seo-audit-dialog individual-seo-dialog" ref={dialog} aria-labelledby="post-seo-audit-title" onCancel={event=>{event.preventDefault();close();}} onClick={event=>{if(event.target===event.currentTarget)close();}}>
    <div className="seo-audit-modal-layout">
      <header className="seo-audit-modal-header"><div><span className="admin-eyebrow">SHIVANYAMS SEO ANALYSIS</span><h2 id="post-seo-audit-title">Post SEO Audit</h2></div><ModalCloseButton label="Close SEO audit" disabled={saving} onClick={close}/></header>
      <div className="seo-audit-modal-body">
        <div className="seo-audit-post-meta"><div><small>{target.preview?"Preview document · Read-only":"Post title · Read-only"}</small><h3 className="seo-audit-post-title">{report?.title||target.title}</h3>{report&&<><small>/{report.slug}</small>{report.checked_at&&<small>Checked: {new Date(report.checked_at).toLocaleString()}</small>}<span className="admin-status"> {report.status.replaceAll("_"," ")} · v{report.version}</span></>}</div>{report&&(report.languages.length>1?<div className="seo-language-control"><Select size="sm" fullWidth value={language} aria-label="Audit language" disabled={busy||saving||Object.keys(changes).length>0} onChange={event=>setLanguage(event.target.value)} options={report.languages.map(value=>({value,label:({en:"English",mr:"Marathi",hi:"Hindi"} as Record<string,string>)[value]??value}))}/></div>:<span className="seo-language-static">English</span>)}</div>
        {busy?<AdminLoadingSkeleton/>:error?<p className="admin-error" role="alert">{error}</p>:report&&<>
          {language==="en"&&target.score!=null&&target.score!==report.score&&<p className="seo-audit-note">Saved audit score has changed since the table loaded. Refresh the table for the latest score.</p>}
          <div className="seo-audit-tabs seo-workspace-tabs" aria-label="SEO workspace">{(["overview","improve","all"] as const).map(value=><button key={value} type="button" aria-pressed={tab===value} onClick={()=>setTab(value)}>{value==="overview"?"Overview":value==="improve"?"Improvements":"All checks"}</button>)}</div>{tab==="overview"&&<SeoAuditSummary score={report.score} coverage={report.coverage} rows={report.rows}/>}
          {notice&&<p role="status" className="seo-audit-note">{notice}</p>}{saveError&&<p role="alert" className="admin-error">{saveError}</p>}{tab==="improve"&&<><div className="seo-compact-score"><strong>Saved score: {report.score??"—"}/100</strong><span>{report.rows.filter(row=>["warning","failed","critical"].includes(row.status)).length} improvements</span></div>{Array.from(new Set(report.rows.filter(row=>["warning","failed"].includes(row.status)).map(fieldFor).filter((field):field is string=>field!==null))).map(field=>renderField(field,report.rows.filter(row=>fieldFor(row)===field)))}<details className="seo-other-improvements seo-audit-disclosure"><summary><span>Other content and technical improvements</span><span className="seo-disclosure-icons" aria-hidden="true"><ChevronDownIcon size={14} className="seo-disclosure-down"/><ChevronUpIcon size={14} className="seo-disclosure-up"/></span></summary><SeoAuditChecks key="other" rows={report.rows.filter(row=>!fieldFor(row)&&["warning","failed","critical"].includes(row.status))} renderEdit={renderEdit}/></details></>}{tab==="all"&&<SeoAuditChecks key="all" initialFilter="all" rows={report.rows} renderEdit={renderEdit}/>}<section className="seo-search-preview"><h4>Search result preview</h4><small>SHIVANYAMS · /{report.category}/{report.slug}</small><strong>{currentPreview?.effective_title??report.effective_title??"No title"}</strong><p>{currentPreview?.effective_description??report.effective_description??"No description"}</p>{Object.keys(changes).length>0&&<><p role="status">{currentPreviewError||(!currentPreview?"Checking proposed SEO…":"Saved "+report.score+" → Proposed "+currentPreview.score+"/100")}</p>{currentPreview&&!currentPreview.can_save&&<p role="alert">{currentPreview.reason}</p>}<button type="button" className="admin-secondary-button" disabled={saving} onClick={()=>{setChanges({});setEditing(null);}}>Reset all changes</button></>}</section>
        </>}
      </div>
      <footer className="seo-audit-modal-footer individual-audit-actions"><button type="button" className="admin-secondary-button individual-audit-recheck" aria-busy={busy} disabled={busy||saving||Object.keys(changes).length>0} onClick={()=>setRevision(value=>value+1)}><RefreshGlyph spinning={busy}/><span>{busy?"Checking…":"Recheck SEO"}</span></button>{Object.keys(changes).length>0?<button type="button" className="admin-primary-button" disabled={saving||busy||!currentPreview?.can_save} onClick={()=>void save()}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m14 5 5 5M4 20l4-1 12-12-4-4L4 15z"/></svg><span>{saving?"Saving…":report?.admin?"Publish SEO Only":"Submit SEO Review"}</span></button>:target.editHref?<Link className="admin-primary-button" href={target.editHref} onClick={onClose}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m14 5 5 5M4 20l4-1 12-12-4-4L4 15z"/></svg><span>Edit Post</span></Link>:null}<button type="button" className="admin-secondary-button" disabled={busy||saving||!report||Object.keys(changes).length>0} onClick={exportReport}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/></svg><span>Download JSON</span></button></footer>
    </div>
  </dialog>;
}
