"use client";

import { useEffect, useState } from "react";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import { CONTENT_AUDIT_UPDATED, runContentAudit } from "../../lib/admin-audit-actions";
import { getPortalApiUrl } from "../portal/category/CategoryGrid";
import { Select, Textarea } from "shivanya-ui";
import "./ContentVerification.css";

const sourceRequiredChecks = new Set([
  "Official links and PDFs open and match the current notice",
  "Eligibility, vacancies, fees, deadlines and revisions match the authority",
]);
const noOfficialSourceCategories = new Set(["tool","tools","video","videos"]);
function sourceRequiredForVerification(categorySlug:string|undefined,finding:string){
  if(noOfficialSourceCategories.has((categorySlug??"").trim().toLowerCase()))return false;
  if(sourceRequiredChecks.has(finding))return true;
  const text=finding.toLowerCase();
  return ["official link","official source","source url","pdf","eligibility","vacanc","fee","deadline","closing date","age","authority","notification","advertisement number","required documents"].some(term=>text.includes(term));
}
const decisions = [
  {value:"verified",label:"Verified — evidence recorded"},
  {value:"not_specified",label:"Not specified by authority"},
  {value:"not_applicable",label:"Not applicable"},
  {value:"context_confirmed",label:"Official context confirmed (multiple dates, phased or recurring event)"},
  {value:"correction_required",label:"Correction required"},
  {value:"unable_to_verify",label:"Unable to verify"},
];
type Entry={id:number;finding:string;decision:string;source_url:string;reason:string;reviewer_auth_id:string;created_at:string;state:string};
type ManualCheck={item:string;status:string;reason:string;source_url:string;created_at:string|null};
type Report={revision:string;findings:string[];exception_findings:string[];checklist:string[];manual_checks:ManualCheck[];manual_status:string;can_record:boolean;history:Entry[]};
export function ContentVerificationPanel({postId,categorySlug,onSaved}:{postId:number;categorySlug?:string;onSaved?:()=>void}){
  const [report,setReport]=useState<Report|null>(null);
  const [finding,setFinding]=useState("");
  const [mode,setMode]=useState<"checklist"|"findings">("checklist");
  const [decision,setDecision]=useState("verified");
  const [source,setSource]=useState("");
  const [reason,setReason]=useState("");
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const [refreshing,setRefreshing]=useState(false);
  const [generation,setGeneration]=useState(0);
  const endpoint=getPortalApiUrl("admin/seo/content-verification/"+postId+"/");
  const requiresSource=decision==="verified"&&sourceRequiredForVerification(categorySlug,finding);
  useEffect(()=>{
    const controller=new AbortController();
    void(async()=>{
      try{
        const response=await authenticatedFetch(endpoint,{cache:"no-store",signal:controller.signal});
        if(!response.ok)throw new Error("Verification unavailable ("+response.status+").");
        const data:Report=await response.json();
        if(!controller.signal.aborted){setReport(data);setFinding(old=>data.findings.includes(old)||data.checklist.includes(old)?old:data.checklist[0]??data.findings[0]??"");}
      }catch(err){if(!controller.signal.aborted){setReport(null);setError(err instanceof Error?err.message:"Verification unavailable.");}}
    })();
    return()=>controller.abort();
  },[endpoint,generation]);
  async function refreshCatalogue(){
    if(refreshing||busy)return;
    const controller=new AbortController();
    setRefreshing(true);setError("");setNotice("");
    try{
      await runContentAudit(controller.signal);
      setNotice("Catalogue refreshed. Loading the current published revision…");
      setGeneration(value=>value+1);
      onSaved?.();
    }catch(err){
      setError(err instanceof Error?err.message:"Unable to refresh the catalogue.");
    }finally{setRefreshing(false);}
  }
  async function save(){
    if(!report?.can_record||!finding||!reason.trim()||busy)return;
    setBusy(true);setError("");setNotice("");
    try{
      const response=await authenticatedFetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({revision:report.revision,finding,decision,source_url:source,reason})});
      const data=await response.json();
      if(!response.ok)throw new Error(typeof data.detail==="string"?data.detail:"Unable to save verification.");
      setNotice("Verification recorded. Original audit score retained. Readiness uses eligible recorded exceptions.");setReason("");setSource("");setGeneration(v=>v+1);
      window.dispatchEvent(new Event(CONTENT_AUDIT_UPDATED));try{window.localStorage.setItem(CONTENT_AUDIT_UPDATED,String(Date.now()));}catch{}onSaved?.();
    }catch(err){setError(err instanceof Error?err.message:"Unable to save verification.");}
    finally{setBusy(false);}
  }
  return <section className="readiness-evidence-card content-verification-panel">
    <h4>Manual content verification</h4>
    <p className="audit-note">Check each applicable item against the published page and authoritative evidence. The system records your decision against this exact post revision; automated scores are never treated as manual approval.</p>
    {report&&<p className="content-verification-overall"><strong data-status={report.manual_status.toLowerCase().replaceAll(" ","-")}>Overall status: {report.manual_status}</strong> · {report.manual_checks.filter(item=>["verified","not_applicable"].includes(item.status)).length}/{report.checklist.length} checks passed or marked not applicable.</p>}
    <div className="content-verification-mode" role="group" aria-label="Verification type"><button type="button" aria-pressed={mode==="checklist"} className={mode==="checklist"?"is-active":""} onClick={()=>{setMode("checklist");setFinding(report?.checklist[0]??"");}}>Editorial checklist</button><button type="button" aria-pressed={mode==="findings"} className={mode==="findings"?"is-active":""} onClick={()=>{setMode("findings");setFinding(report?.findings[0]??"");}}>Automated findings</button></div>
    {error&&<p role="alert" className="admin-error">{error}</p>}{notice&&<p role="status">{notice}</p>}
    {!report&&!error&&<p role="status">Loading verification…</p>}
    {report&&!report.can_record&&<div className="content-verification-stale">
      <strong>Current revision needs a fresh catalogue check</strong>
      <p>The saved full-catalogue evidence is older than this post revision, or this post was added after the last audit. Refresh before recording a manual decision so the finding matches the published version.</p>
      <button type="button" className="admin-secondary-button" disabled={refreshing||busy} onClick={()=>void refreshCatalogue()}>{refreshing?"Refreshing catalogue…":"Refresh catalogue"}</button>
    </div>}
    {report?.can_record&&mode==="findings"&&report.findings.length===0&&<p className="audit-note">No automated scoring findings exist for this post. You can still complete the editorial checklist above.</p>}
    {report?.can_record&&mode==="checklist"&&<div className="content-verification-checklist">{report.manual_checks.map(item=><button type="button" key={item.item} className="content-verification-check-item" data-selected={finding===item.item} onClick={()=>{setFinding(item.item);setDecision("verified");}}><span>{item.item}</span><strong data-status={item.status}>{item.status==="verified"?"Passed":item.status==="not_applicable"?"N/A":item.status==="correction_required"?"Failed":item.status==="unable_to_verify"?"Unable to verify":item.status==="stale"?"Needs recheck":"Pending"}</strong></button>)}</div>}
    {report?.can_record&&(mode==="checklist"||report.findings.length>0)&&<div className="content-verification-fields">
      <Select fullWidth size="sm" aria-label={mode==="checklist"?"Manual checklist item":"Audit finding"} value={finding} options={(mode==="checklist"?report.checklist:report.findings).map(value=>({value,label:value}))} onChange={e=>{setFinding(e.target.value);setDecision("verified");}} disabled={busy}/>
      <Select fullWidth size="sm" aria-label="Verification decision" value={decision} options={decisions.filter(d=>mode==="checklist"?["verified","not_applicable","correction_required","unable_to_verify"].includes(d.value):(!["not_specified","not_applicable","context_confirmed"].includes(d.value)||report.exception_findings?.includes(finding)))} onChange={e=>setDecision(e.target.value)} disabled={busy}/>
      <label>Official source URL {requiresSource?"(required for this check)":"(optional for this check)"}<input type="url" value={source} maxLength={1000} onChange={e=>setSource(e.target.value)} disabled={busy} placeholder="https://…"/><small className="content-verification-help">{requiresSource?"Add the official notification or authoritative page used to verify this item.":decision==="not_applicable"?"If this check genuinely does not apply to this post, explain why below; a source URL is not required.":decision==="unable_to_verify"?"If no official source is available, explain what you checked. This will not count as Passed.":"Add a source URL only if relevant; this verification item does not require one."}</small></label>
      <Textarea fullWidth label="Verification reason" value={reason} maxLength={2000} rows={3} onChange={e=>setReason(e.target.value)} disabled={busy}/>
      <button type="button" className="admin-primary-button" disabled={busy||!finding||!reason.trim()||(requiresSource&&!source.trim())} onClick={()=>void save()}>{busy?"Saving…":"Save verification"}</button>
    </div>}
    {report&&<details className="content-verification-history"><summary>Verification history ({report.history.length})</summary>{!report.history.length&&<p className="audit-note">No manual verification decisions recorded for this post yet.</p>}{report.history.map(entry=><article key={entry.id} className="content-verification-entry"><strong className="content-verification-decision" data-status={entry.decision}>{decisions.find(d=>d.value===entry.decision)?.label??entry.decision} <span className="content-verification-state" data-status={entry.state.toLowerCase()}>{entry.state}</span></strong><small>{entry.finding} · {new Date(entry.created_at).toLocaleString()}</small><p>{entry.reason}</p>{entry.source_url&&<a href={entry.source_url} target="_blank" rel="noopener noreferrer">Source evidence</a>}<small>Reviewer: {entry.reviewer_auth_id}</small></article>)}</details>}
  </section>;
}
