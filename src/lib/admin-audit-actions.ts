import { authenticatedFetch } from "./authenticated-fetch";
import { getPortalApiUrl } from "@/components/portal/category/CategoryGrid";

export const CONTENT_AUDIT_UPDATED="shivanyams:content-audit-updated";
export function subscribeContentAuditUpdates(refresh:()=>void){
  const onStorage=(event:StorageEvent)=>{if(event.key===CONTENT_AUDIT_UPDATED)refresh();};
  const onVisible=()=>{if(document.visibilityState==="visible")refresh();};
  window.addEventListener(CONTENT_AUDIT_UPDATED,refresh);window.addEventListener("storage",onStorage);window.addEventListener("focus",refresh);document.addEventListener("visibilitychange",onVisible);
  return()=>{window.removeEventListener(CONTENT_AUDIT_UPDATED,refresh);window.removeEventListener("storage",onStorage);window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",onVisible);};
}
export type AuditSummary = { checked_at:string; version:number; compared:number; priorities:Record<string,number> };
type AuditReport = { checked_at:string; audit_version:number; compared_published_posts:number; priorities:Record<string,number>; rows:unknown[]; tags:unknown[] };

export type AuditProgress = {processed:number;total:number|null;phase:"preparing"|"scanning"|"comparing"|"finalizing"|"saving"|"complete"|"failed";phase_processed?:number|null;phase_total?:number|null};

export async function runContentAudit<T=AuditReport>(signal:AbortSignal,onProgress?:(value:AuditProgress)=>void):Promise<T> {
  const runId=onProgress?crypto.randomUUID():undefined;
  const poll=new AbortController();
  const abort=()=>poll.abort();
  signal.addEventListener("abort",abort,{once:true});
  let pending=false,active=true,lastProgress="";
  const readProgress=async()=>{
    if(pending||!active||poll.signal.aborted||!runId)return;
    pending=true;
    try {
      const response=await authenticatedFetch(getPortalApiUrl("admin/seo/content-audit/")+"?progress="+encodeURIComponent(runId),{cache:"no-store",signal:poll.signal});
      if(!response.ok)return;
      const value=(await response.json()).progress as AuditProgress|null;
      if(active&&value&&Number.isSafeInteger(value.processed)&&value.processed>=0&&
        (value.total===null||Number.isSafeInteger(value.total)&&value.total>=value.processed)&&
        ["preparing","scanning","comparing","finalizing","saving","complete","failed"].includes(value.phase)&&
        (value.phase_total==null||Number.isSafeInteger(value.phase_total)&&value.phase_total>=0&&typeof value.phase_processed==="number"&&Number.isSafeInteger(value.phase_processed)&&value.phase_processed>=0&&value.phase_processed<=value.phase_total)){const confirmed:AuditProgress=value.phase==="complete"?{...value,phase:"saving"}:value;const key=JSON.stringify([confirmed.processed,confirmed.total,confirmed.phase,confirmed.phase_processed,confirmed.phase_total]);if(key!==lastProgress){lastProgress=key;onProgress?.(confirmed);}}
    }catch { /* Progress is optional; the audit response remains authoritative. */ }
    finally {pending=false;}
  };
  const timer=runId?window.setInterval(()=>void readProgress(),250):undefined;
  try {
  const response=await authenticatedFetch(getPortalApiUrl("admin/seo/content-audit/"),{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(runId?{manual:true,run_id:runId}:{manual:true}),cache:"no-store",signal,
  });
  if(!response.ok){
    const data=await response.json().catch(()=>null);
    throw new Error(typeof data?.detail==="string"?data.detail:"Audit request returned HTTP "+response.status);
  }
  const result=await response.json() as AuditReport;
  if(!result||!Array.isArray(result.rows)||!Array.isArray(result.tags)||!Number.isFinite(Date.parse(result.checked_at))||
    !Number.isSafeInteger(result.compared_published_posts)||result.compared_published_posts<0||
    !Number.isSafeInteger(result.audit_version)||!result.priorities||typeof result.priorities!=="object"||
    Object.values(result.priorities).some(n=>!Number.isSafeInteger(n)||n<0))throw new Error("Invalid audit report.");
  if(typeof window!=="undefined"){
    window.dispatchEvent(new Event(CONTENT_AUDIT_UPDATED));
    try{window.localStorage.setItem(CONTENT_AUDIT_UPDATED,result.checked_at);}catch{/* Same-tab refresh remains available. */}
  }
  onProgress?.({processed:result.compared_published_posts,total:result.compared_published_posts,phase:"complete"});
  return result as unknown as T;
  }finally{
    active=false;poll.abort();signal.removeEventListener("abort",abort);
    if(timer!==undefined)window.clearInterval(timer);
  }
}

export function auditSummary(report:AuditReport):AuditSummary {
  return {checked_at:report.checked_at,version:report.audit_version,compared:report.compared_published_posts,priorities:report.priorities};
}

export async function loadAdsenseReport<T=unknown>(signal:AbortSignal):Promise<T> {
  const response=await authenticatedFetch(getPortalApiUrl("seo/adsense-readiness/"),{cache:"no-store",signal});
  if(!response.ok)throw new Error("Readiness report unavailable ("+response.status+").");
  const result=await response.json();
  if(!result||!Array.isArray(result.posts)||!Array.isArray(result.website_checks))throw new Error("Invalid report.");
  return result as T;
}

export function downloadJsonReport(report:unknown,name:string) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}));
  const a=document.createElement("a");
  a.href=url;a.download=name+"-"+new Date().toISOString().slice(0,10)+".json";
  document.body.appendChild(a);a.click();a.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function downloadAdsenseReport(report:unknown) { downloadJsonReport(report,"adsense-readiness"); }

/** Weighted completed work, not a time estimate; 100 only after saved response. */
export function auditWorkPercent(value:AuditProgress|null):number|null {
  if(!value||value.phase==="preparing")return null;
  if(value.phase==="complete")return 100;
  const ratio=(done:number|null|undefined,total:number|null|undefined)=>typeof done==="number"&&typeof total==="number"&&total>0?Math.max(0,Math.min(1,done/total)):0;
  if(value.phase==="scanning")return 70*ratio(value.processed,value.total);
  if(value.phase==="comparing")return 70+20*ratio(value.phase_processed,value.phase_total);
  if(value.phase==="finalizing")return 90+9*ratio(value.phase_processed,value.phase_total);
  if(value.phase==="saving")return 99;
  return null;
}

/** Printable individual report; use text nodes so saved content cannot inject HTML. */
export function printIndividualReport(title:string,report:unknown){
  const page=window.open("","_blank");
  if(!page){window.alert("Allow pop-ups to print this report.");return;}
  page.opener=null;
  const doc=page.document;doc.title=title;
  const style=doc.createElement("style");style.textContent="body{font:14px system-ui;color:#172033;margin:28px}h1{font-size:24px}h2{font-size:16px;margin:20px 0 6px}dl{margin:0}dt{font-weight:700;margin-top:8px}dd{margin:2px 0 8px;white-space:pre-wrap;overflow-wrap:anywhere}section{border-bottom:1px solid #ddd;padding-bottom:12px}@media print{body{margin:0}}";doc.head.append(style);
  const heading=doc.createElement("h1");heading.textContent="SHIVANYAMS — "+title;doc.body.append(heading);
  function render(parent:HTMLElement,value:unknown,label:string){
    const section=doc.createElement("section"),h=doc.createElement("h2");h.textContent=label.replaceAll("_"," ");section.append(h);parent.append(section);
    if(value&&typeof value==="object"){const dl=doc.createElement("dl");section.append(dl);for(const [key,item] of Object.entries(value)){if(item&&typeof item==="object")render(section,item,key);else{const dt=doc.createElement("dt"),dd=doc.createElement("dd");dt.textContent=key.replaceAll("_"," ");dd.textContent=String(item??"—");dl.append(dt,dd);}}}else{const p=doc.createElement("p");p.textContent=String(value??"—");section.append(p);}
  }
  render(doc.body,report,"Individual report");page.focus();page.print();
}
