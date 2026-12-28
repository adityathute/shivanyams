import { preparePostZip, postZipWorkPercent, workerRequest } from "@/lib/prepare-post-zip";
import { runContentAudit, loadAdsenseReport, auditSummary, auditWorkPercent, type AuditProgress, type AuditSummary } from "@/lib/admin-audit-actions";
import { adminFetch } from "@/app/admin/admin-utils";
import { API_URL } from "@/components/portal/category/CategoryGrid";

export const FULL_EXPORT_STEPS=["Refresh full content audit","Export all published posts","Prepare import schemas","Generate AdSense audit report","Prepare final ZIP"] as const;
export type FullExportProgress={stage:number;fraction:number|null;overall:number;detail:string};
export async function prepareFullExport({signal,onAudit,onScan,onProgress}:{signal:AbortSignal;onAudit:(audit:AuditSummary)=>void;onScan:(value:AuditProgress)=>void;onProgress:(p:FullExportProgress)=>void}){
  let overall=0;
  const update=(stage:number,fraction:number|null,detail:string)=>{
    signal.throwIfAborted();
    overall=Math.max(overall,Math.min(100,(stage+(fraction??0))/FULL_EXPORT_STEPS.length*100));
    onProgress({stage,fraction,overall,detail});
  };
  update(0,null,"Preparing published catalogue…");
  const audit=await runContentAudit(signal,p=>{
    onScan(p);
    const work=auditWorkPercent(p);
    update(0,work===null?null:work/100,p.phase==="comparing"?"Comparing post fingerprints…":p.phase==="finalizing"?"Finalizing audit rows…":p.phase==="saving"?"Saving audit report…":p.phase==="complete"?"Audit saved":"Scanning published posts…");
  });
  const latest=auditSummary(audit);onAudit(latest);
  update(1,null,"Checking export scope…");
  const posts=await preparePostZip({signal,onProgress:p=>{
    const measured=postZipWorkPercent(p);
    const fraction=measured===null?null:measured/100;
    const detail=p.phase==="zip"?(p.zipTotal?"Packing reports: "+(p.zipDone??0)+" / "+p.zipTotal:"Finalizing post ZIP…"):
      p.total?p.processed+" / "+p.total+" JSON files":"Checking export scope…";
    update(1,fraction,detail);
  }});
  update(2,null,"Downloading universal import kit…");
  const response=await adminFetch(API_URL+"/admin/post-transfer/contract/all/?download=zip",{signal,cache:"no-store"});
  if(!response.ok)throw new Error("Import kit unavailable ("+response.status+").");
  const kit=await response.blob();
  signal.throwIfAborted();
  update(3,null,"Loading AdSense readiness…");
  const adsense=await loadAdsenseReport(signal);
  update(4,0,"Packing files…");
  const worker=new Worker("/post-export/worker.mjs",{type:"module"});
  try{
    const result=await workerRequest(worker,{type:"bundle",posts:posts.blob,kit,reports:{"content-audit":audit,"adsense-readiness":adsense},manifest:{created_at:new Date().toISOString(),scope:"All published posts across categories",total_posts:posts.total,audited_posts:audit.compared_published_posts,audit_checked_at:audit.checked_at,limitations:"Read-only exports collected sequentially; not a database backup or atomic snapshot. Unpublished drafts and website statistics and individual visitor records excluded."}},"ready",signal,count=>update(4,Math.min(.99,count/5),"Packing "+count+" / 5 files…"));
    if(result.type!=="ready"||!(result.blob instanceof Blob)||!result.blob.size)throw new Error("Invalid combined ZIP.");
    update(FULL_EXPORT_STEPS.length,1,"ZIP ready");
    return result.blob;
  }finally{worker.terminate();}
}
