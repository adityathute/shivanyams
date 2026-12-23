"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from "react";
import { DownloadIcon, Select } from "shivanya-ui";
import { adminFetch } from "../../app/admin/admin-utils";
import { API_URL } from "../portal/category/CategoryGrid";
import { ModalCloseButton } from "./ModalCloseButton";
import { postExportFilename } from "../../lib/post-export-filename";
import "./export-manager.css";

const categories = [["jobs","Jobs"],["schemes","Schemes"],["exams","Examination"],["admit-cards","Admit Cards"],["results","Results"],["guides","Guides"],["videos","Videos"],["tools","Tools"]];
const BATCH_SIZE=20;
type Plan = {token:string;total:number;parts:number;part_size:number};
type DocumentBatch = {part:number;documents:{name:string;document:object}[];adsense_policy?:object;report_instructions?:string};
type WorkerReply = {type:"progress"|"batch-done";count:number}|{type:"ready";blob:Blob}|{type:"error";message:string};
type Stage = "idle"|"planning"|"json"|"zip"|"ready";
type Ready = {blob:Blob;filename:string; naming:Parameters<typeof postExportFilename>[0]};

export type ExportManagerHandle = {open:()=>void};

function workerRequest(worker:Worker, message:object, expected:"batch-done"|"ready", signal:AbortSignal, progress:(count:number)=>void):Promise<WorkerReply>{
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
      if(reply.type==="progress"){progress(reply.count);return;}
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

export function ExportManagerButton({staff=false,allowedCategories,canExportOthers=false,ref}:{staff?:boolean;allowedCategories?:string[];canExportOthers?:boolean;ref?:Ref<ExportManagerHandle>}={}){
  const titleId=useId();
  const dialog=useRef<HTMLDialogElement>(null);
  const controller=useRef<AbortController|null>(null);
  const workerRef=useRef<Worker|null>(null);
  const downloadUrls=useRef(new Set<string>());
  const [scope,setScope]=useState(staff?"mine":"all");
  const [category,setCategory]=useState("all");
  const [status,setStatus]=useState("published");
  const [stage,setStage]=useState<Stage>("idle");
  const [total,setTotal]=useState(0);
  const [processed,setProcessed]=useState(0);
  const [ready,setReady]=useState<Ready|null>(null);
  const [sent,setSent]=useState(false);
  const [error,setError]=useState("");
  const endpoint=API_URL+(staff?"/staff/posts/export-manager/":"/admin/post-export-manager/");
  const busy=stage==="planning"||stage==="json"||stage==="zip";
  const validCategory=(category==="all"||!staff||allowedCategories?.includes(category))&&(!staff||scope!=="accessible"||canExportOthers);
  const percent=stage==="ready"?100:total?Math.min(99,Math.floor(processed/total*100)):0;
  const stageLabel=stage==="planning"?"Checking export scope…":stage==="json"?"Preparing JSON files…":stage==="zip"?"Finalizing ZIP…":stage==="ready"?"ZIP ready to download":"Ready to prepare";

  useEffect(()=>{const urls=downloadUrls.current;return()=>{
    controller.current?.abort();workerRef.current?.terminate();
    for(const url of urls)URL.revokeObjectURL(url);
    urls.clear();
  };},[]);

  function reset(){
    controller.current?.abort();controller.current=null;
    workerRef.current?.terminate();workerRef.current=null;
    setStage("idle");setTotal(0);setProcessed(0);setReady(null);setSent(false);setError("");
  }
  function open(){if(dialog.current?.open)return;reset();setCategory("all");if(staff&&!canExportOthers)setScope("mine");dialog.current?.showModal();}
  useImperativeHandle(ref,()=>({open}));
  function close(){reset();dialog.current?.close();}
  async function request(body:object,signal:AbortSignal){
    const response=await adminFetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal,cache:"no-store"});
    if(!response.ok){
      const data=await response.json().catch(()=>({}));
      throw new Error(typeof data.detail==="string"?data.detail:"Export failed ("+response.status+").");
    }
    return response;
  }
  async function prepare(){
    if(controller.current||!validCategory)return;
    reset();
    const active=new AbortController();
    controller.current=active;setStage("planning");
    let worker:Worker|null=null;
    try{
      const response=await request({action:"plan",scope,category,status:staff&&scope==="accessible"?"published":status,part_size:BATCH_SIZE},active.signal);
      const plan=await response.json() as Plan;
      if(active.signal.aborted)return;
      if(!plan.token||!Number.isInteger(plan.total)||plan.total<1||plan.total>10000||plan.part_size!==BATCH_SIZE||plan.parts!==Math.ceil(plan.total/BATCH_SIZE))throw new Error("Invalid export plan.");
      setTotal(plan.total);setStage("json");
      const exportedCategories = new Set<string>();
      let singleSlug = "";
      for(let part=1;part<=plan.parts;part++){
        const batchResponse=await request({action:"documents",token:plan.token,part},active.signal);
        const batch=await batchResponse.json() as DocumentBatch;
        if(active.signal.aborted)return;
        const expected=Math.min(BATCH_SIZE,plan.total-(part-1)*BATCH_SIZE);
        if(batch.part!==part||!Array.isArray(batch.documents)||batch.documents.length!==expected)throw new Error("Incomplete export batch.");
        for (const entry of batch.documents) {
          const document = entry.document as {category?: string; post?: {slug?: string}};
          if (typeof document.category === "string") exportedCategories.add(document.category);
          if (plan.total === 1) singleSlug = document.post?.slug || "";
        }
        if(!worker){worker=new Worker("/post-export/worker.mjs",{type:"module"});workerRef.current=worker;}
        const reply=await workerRequest(worker,{type:"batch",documents:batch.documents,adsense_policy:batch.adsense_policy,report_instructions:batch.report_instructions},"batch-done",active.signal,count=>{
          if(!active.signal.aborted)setProcessed(count);
        });
        if(reply.type!=="batch-done"||reply.count!==Math.min(part*BATCH_SIZE,plan.total))throw new Error("Unexpected prepared file count.");
      }
      if(active.signal.aborted)return;
      if(!worker)throw new Error("No export documents prepared.");
      setStage("zip");
      const result=await workerRequest(worker,{type:"finish",total:plan.total},"ready",active.signal,()=>{});
      if(active.signal.aborted)return;
      if(result.type!=="ready"||!(result.blob instanceof Blob)||!result.blob.size)throw new Error("Invalid prepared ZIP.");
      const naming = {categories:[...exportedCategories], count:plan.total, slug:singleSlug, scope, status:staff&&scope==="accessible"?"published":status, extension:"zip" as const};
      setReady({blob:result.blob,filename:postExportFilename(naming),naming});
      setStage("ready");
    }catch(err){
      if(!active.signal.aborted){setStage("idle");setTotal(0);setProcessed(0);setReady(null);setError(err instanceof Error?err.message:"Export failed.");}
    }finally{
      worker?.terminate();
      if(workerRef.current===worker)workerRef.current=null;
      if(controller.current===active)controller.current=null;
    }
  }
  function download(){
    if(!ready||busy)return;
    const url=URL.createObjectURL(ready.blob);
    downloadUrls.current.add(url);
    const filename = sent ? postExportFilename(ready.naming) : ready.filename;
    const anchor=document.createElement("a");anchor.href=url;anchor.download=filename;
    if (sent) setReady({...ready,filename});
    document.body.appendChild(anchor);anchor.click();anchor.remove();
    window.setTimeout(()=>{URL.revokeObjectURL(url);downloadUrls.current.delete(url);},30000);
    setSent(true);
  }
  return <>
    <button type="button" className="admin-secondary-button admin-export-manager-trigger" onClick={open}><DownloadIcon size={16}/><span>Export Manager</span></button>
    <dialog ref={dialog} className="admin-analytics-modal admin-export-manager-dialog" aria-labelledby={titleId} onCancel={event=>{event.preventDefault();close();}}>
      <header className="admin-analytics-header"><div><h2 id={titleId}>Export Manager</h2><p>Prepare one JSON ZIP with V8 audit, SEO, AdSense and AI review instructions.</p></div><ModalCloseButton onClick={close}/></header>
      <div className="admin-export-manager-body">
        <div className="admin-export-manager-fields">
          <Select label="Export scope" fullWidth value={scope} disabled={busy} options={staff?[{value:"mine",label:"My posts"},...(canExportOthers?[{value:"accessible",label:"Permitted published posts"}]:[])]:[{value:"all",label:"All website posts"},{value:"mine",label:"My posts"}]} onChange={e=>{reset();setScope(e.target.value);if(staff&&e.target.value==="accessible")setStatus("published");}}/>
          <Select label="Category" fullWidth value={category} disabled={busy} options={[{value:"all",label:staff?"All permitted categories":"All categories"},...categories.filter(([value])=>!staff||allowedCategories?.includes(value)).map(([value,label])=>({value,label}))]} onChange={e=>{reset();setCategory(e.target.value);}}/>
          <Select label="Status" fullWidth value={status} disabled={busy||(staff&&scope==="accessible")} options={[{value:"published",label:"Published"},{value:"all",label:"All permitted statuses"}]} onChange={e=>{reset();setStatus(e.target.value);}}/>
        </div>
        <div className="admin-export-manager-progress" role="status" aria-live="polite" data-ready={stage==="ready"}>
          <div><strong>{stageLabel}</strong><strong className="admin-export-percent">{percent}%</strong></div>
          <progress aria-label="Export preparation progress" value={percent} max={100}/>
          <div><small>JSON files created</small><strong>{processed.toLocaleString()} / {total?total.toLocaleString():"—"}</strong></div>
          <div className="admin-export-manager-steps"><small data-complete={total>0}>1. Collect data</small><small data-complete={total>0&&processed===total}>2. JSON files</small><small data-complete={stage==="ready"}>3. ZIP ready</small></div>
        </div>
        {ready&&<div className="admin-export-manager-ready"><DownloadIcon size={18}/><div><strong>{ready.filename}</strong><small>{total.toLocaleString()} JSON files · {(ready.blob.size/1024/1024).toFixed(2)} MB{sent?" · Download requested":""}</small></div></div>}
        {error&&<p className="admin-error" role="alert">{error}</p>}
        <p className="admin-export-manager-note">{staff?"Assigned active categories only. Other contributors’ unpublished revisions and private submissions are excluded. ":"Published selection exports published content; all statuses may include pending revisions. "}ZIP stays in browser memory. Keep this window open. Max 10,000 posts and 128 MiB ZIP; Import accepts up to {staff ? "100" : "1,000"} posts and 40 MiB total per batch; split larger exports before re-importing.</p>
      </div>
      <footer className="admin-export-manager-footer">
        {busy&&<button type="button" className="admin-secondary-button" onClick={reset}>Cancel</button>}
        <button type="button" className="admin-secondary-button" disabled={busy||!validCategory} onClick={()=>void prepare()}>{busy?"Preparing…":ready?"Prepare again":"Prepare ZIP"}</button>
        <button type="button" className="admin-primary-button" disabled={!ready||busy||!validCategory} onClick={download}><DownloadIcon size={16}/>Download ZIP</button>
      </footer>
    </dialog>
  </>;
}
