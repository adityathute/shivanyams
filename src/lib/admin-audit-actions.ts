import { authenticatedFetch } from "./authenticated-fetch";
import { getPortalApiUrl } from "@/components/portal/category/CategoryGrid";

export type AuditSummary = { checked_at:string; version:number; compared:number; priorities:Record<string,number> };
type AuditReport = { checked_at:string; audit_version:number; compared_published_posts:number; priorities:Record<string,number>; rows:unknown[]; tags:unknown[] };

export async function runContentAudit<T=AuditReport>(signal:AbortSignal):Promise<T> {
  const response=await authenticatedFetch(getPortalApiUrl("admin/seo/content-audit/"),{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({manual:true}),cache:"no-store",signal,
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
  return result as unknown as T;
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

export function downloadAdsenseReport(report:unknown) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}));
  const a=document.createElement("a");
  a.href=url;a.download="adsense-readiness-"+new Date().toISOString().slice(0,10)+".json";
  document.body.appendChild(a);a.click();a.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
