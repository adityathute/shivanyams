import { adminFetch } from "@/app/admin/admin-utils";
import { API_URL } from "@/components/portal/category/CategoryGrid";

const BATCH_SIZE=20;
type Plan = {token:string;total:number;parts:number;part_size:number};
type DocumentBatch = {part:number;documents:{name:string;document:object}[];adsense_policy?:object;report_instructions?:string};
type WorkerReply = {type:"progress";count:number;total?:number}|{type:"batch-done";count:number}|{type:"ready";blob:Blob}|{type:"error";message:string};

export function workerRequest(worker:Worker, message:object, expected:"batch-done"|"ready", signal:AbortSignal, progress:(count:number,total?:number)=>void):Promise<WorkerReply>{
  return new Promise((resolve,reject)=>{
    const timeout=window.setTimeout(()=>{cleanup();reject(new Error("Browser ZIP processing timed out. Narrow the export or try again."));},120000);
    function cleanup(){
      window.clearTimeout(timeout);
      worker.removeEventListener("message",receive);
      worker.removeEventListener("error",failed);
      worker.removeEventListener("messageerror",failed);
      signal.removeEventListener("abort",abort);
    }
    function abort(){cleanup();reject(new DOMException("Export canceled","AbortError"));}
    function failed(){cleanup();reject(new Error("Browser ZIP worker failed."));}
    function receive(event:MessageEvent<WorkerReply>){
      const reply=event.data;
      if(reply.type==="progress"){progress(reply.count,reply.total);return;}
      cleanup();
      if(reply.type==="error")reject(new Error(reply.message));
      else if(reply.type===expected)resolve(reply);
      else reject(new Error("Unexpected ZIP worker response."));
    }
    if(signal.aborted){abort();return;}
    signal.addEventListener("abort",abort,{once:true});
    worker.addEventListener("message",receive);
    worker.addEventListener("error",failed);
    worker.addEventListener("messageerror",failed);
    try{worker.postMessage(message);}catch(error){cleanup();reject(error);}
  });
}


export type PostZipProgress = {processed:number;total:number;phase:"planning"|"json"|"zip";zipDone?:number;zipTotal?:number};
/** Shared weighted work measurement; completion is confirmed only by the returned ZIP. */
export function postZipWorkPercent(p:PostZipProgress):number|null {
  if(p.phase==="planning")return null;
  if(p.phase==="json")return p.total>0?80*Math.max(0,Math.min(1,p.processed/p.total)):null;
  return 80+19*(p.zipTotal?Math.max(0,Math.min(1,(p.zipDone??0)/p.zipTotal)):0);
}

export async function preparePostZip({endpoint=API_URL+"/admin/post-export-manager/",scope="all",category="all",status="published",quality,signal,onProgress}:{endpoint?:string;scope?:string;category?:string;status?:string;quality?:{seo:string;audit:string;priority:string;document:string;issue:string};signal:AbortSignal;onProgress:(p:PostZipProgress)=>void}){
  let worker:Worker|null=null;
  async function request(body:object){
    const response=await adminFetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal,cache:"no-store"});
    if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(typeof data.detail==="string"?data.detail:"Export failed ("+response.status+").");}
    return response.json();
  }
  try{
    onProgress({processed:0,total:0,phase:"planning"});
    const plan=await request({action:"plan",scope,category,status,part_size:BATCH_SIZE,...quality}) as Plan;
    signal.throwIfAborted();
    if(!plan.token||!Number.isInteger(plan.total)||plan.total<1||plan.total>10000||plan.part_size!==BATCH_SIZE||plan.parts!==Math.ceil(plan.total/BATCH_SIZE))throw new Error("Invalid export plan.");
    onProgress({processed:0,total:plan.total,phase:"json"});
    const categories=new Set<string>();
    let slug="";
    worker=new Worker("/post-export/worker.mjs",{type:"module"});
    for(let part=1;part<=plan.parts;part++){
      const batch=await request({action:"documents",token:plan.token,part}) as DocumentBatch;
      signal.throwIfAborted();
      const expected=Math.min(BATCH_SIZE,plan.total-(part-1)*BATCH_SIZE);
      if(batch.part!==part||!Array.isArray(batch.documents)||batch.documents.length!==expected)throw new Error("Incomplete export batch.");
      for(const entry of batch.documents){
        const document=entry.document as {category?:string;post?:{slug?:string}};
        if(typeof document.category==="string")categories.add(document.category);
        if(plan.total===1)slug=document.post?.slug||"";
      }
      const reply=await workerRequest(worker,{type:"batch",documents:batch.documents,adsense_policy:batch.adsense_policy,report_instructions:batch.report_instructions},"batch-done",signal,processed=>onProgress({processed,total:plan.total,phase:"json"}));
      if(reply.type!=="batch-done"||reply.count!==Math.min(part*BATCH_SIZE,plan.total))throw new Error("Unexpected prepared file count.");
    }
    onProgress({processed:plan.total,total:plan.total,phase:"zip"});
    const result=await workerRequest(worker,{type:"finish",total:plan.total},"ready",signal,(zipDone,zipTotal)=>onProgress({processed:plan.total,total:plan.total,phase:"zip",zipDone,zipTotal}));
    if(result.type!=="ready"||!(result.blob instanceof Blob)||!result.blob.size)throw new Error("Invalid prepared ZIP.");
    signal.throwIfAborted();
    return {blob:result.blob,total:plan.total,categories:[...categories],slug};
  }finally{worker?.terminate();}
}
