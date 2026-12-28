"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from "react";
import { DownloadIcon, FileTextIcon, CheckCircleIcon, Select } from "shivanya-ui";
import { API_URL } from "../portal/category/CategoryGrid";
import { ModalCloseButton } from "./ModalCloseButton";
import { useProgressMotion } from "@/app/admin/use-progress-motion";
import { RefreshGlyph } from "./RefreshGlyph";
import { preparePostZip, postZipWorkPercent, type PostZipProgress } from "@/lib/prepare-post-zip";
import { postExportFilename } from "../../lib/post-export-filename";
import "./export-manager.css";

const categories = [["jobs","Jobs"],["schemes","Schemes"],["exams","Examination"],["admit-cards","Admit Cards"],["results","Results"],["guides","Guides"],["videos","Videos"],["tools","Tools"]];
type Stage = "idle"|"planning"|"json"|"zip"|"ready";
type Ready = {blob:Blob;filename:string; naming:Parameters<typeof postExportFilename>[0]};

export type ExportManagerHandle = {open:()=>void};

export function ExportManagerButton({staff=false,allowedCategories,canExportOthers=false,disabled=false,ref}:{staff?:boolean;allowedCategories?:string[];canExportOthers?:boolean;disabled?:boolean;ref?:Ref<ExportManagerHandle>}={}){
  const titleId=useId();
  const dialog=useRef<HTMLDialogElement>(null);
  const controller=useRef<AbortController|null>(null);
  const downloadUrls=useRef(new Set<string>());
  const [scope,setScope]=useState(staff?"mine":"all");
  const [category,setCategory]=useState("all");
  const [status,setStatus]=useState("published");
  const [stage,setStage]=useState<Stage>("idle");
  const [total,setTotal]=useState(0);
  const [processed,setProcessed]=useState(0);
  const [work,setWork]=useState<PostZipProgress|null>(null);
  const [ready,setReady]=useState<Ready|null>(null);
  const [sent,setSent]=useState(false);
  const [error,setError]=useState("");
  const [startedAt,setStartedAt]=useState(0);
  const [elapsed,setElapsed]=useState(0);
  const endpoint=API_URL+(staff?"/staff/posts/export-manager/":"/admin/post-export-manager/");
  const busy=stage==="planning"||stage==="json"||stage==="zip";
  const validCategory=(category==="all"||!staff||allowedCategories?.includes(category))&&(!staff||scope!=="accessible"||canExportOthers);
  const percent=stage==="ready"?100:work?postZipWorkPercent(work):0;
  const shown=useProgressMotion(percent,!busy);
  const countShown=useProgressMotion(processed,!busy);
  const number=(value:number|null,decimals=0)=>value===null?"—":value.toLocaleString("en-IN",{minimumFractionDigits:decimals,maximumFractionDigits:decimals});
  const doneCount=Math.min(processed,Math.floor(countShown??0));
  const stageLabel=busy?"Preparing export…":stage==="ready"?"ZIP ready to download":error?"Preparation failed":"Ready to prepare";
  const activity=stage==="planning"?"Checking selected posts and export scope…":
    stage==="json"?`Preparing post JSON · ${number(processed)} / ${number(total)}`:
    stage==="zip"?zipActivity(work):stage==="ready"?(sent?"ZIP download requested.":"All selected posts and reports packaged."):
    error?"Change the selection or retry preparation.":"Select export options and prepare your ZIP.";
  const duration=String(Math.floor(elapsed/60)).padStart(2,"0")+":"+String(elapsed%60).padStart(2,"0");
  useEffect(()=>{
    if(!busy||!startedAt)return;
    const timer=window.setInterval(()=>setElapsed(Math.floor((Date.now()-startedAt)/1000)),250);
    return()=>window.clearInterval(timer);
  },[busy,startedAt]);

  useEffect(()=>{const urls=downloadUrls.current;return()=>{
    controller.current?.abort();
    for(const url of urls)URL.revokeObjectURL(url);
    urls.clear();
  };},[]);

  function reset(){
    setStartedAt(0);setElapsed(0);
    controller.current?.abort();controller.current=null;
    setStage("idle");setTotal(0);setProcessed(0);setWork(null);setReady(null);setSent(false);setError("");
  }
  function open(){if(dialog.current?.open)return;reset();setCategory("all");if(staff&&!canExportOthers)setScope("mine");dialog.current?.showModal();}
  useImperativeHandle(ref,()=>({open}));
  function close(){reset();dialog.current?.close();}
  async function prepare(){
    if(controller.current||!validCategory)return;
    reset();
    const active=new AbortController();
    controller.current=active;setStartedAt(Date.now());setStage("planning");
    try{
      const selectedStatus=staff&&scope==="accessible"?"published":status;
      const result=await preparePostZip({endpoint,scope,category,status:selectedStatus,signal:active.signal,onProgress:p=>{
        if(!active.signal.aborted){setStage(p.phase);setTotal(p.total);setProcessed(p.processed);setWork(p);}
      }});
      if(active.signal.aborted)return;
      const naming={categories:result.categories,count:result.total,slug:result.slug,scope,status:selectedStatus,extension:"zip" as const};
      setReady({blob:result.blob,filename:postExportFilename(naming),naming});setStage("ready");
    }catch(err){
      if(!active.signal.aborted){setStage("idle");setTotal(0);setProcessed(0);setWork(null);setReady(null);setError(err instanceof Error?err.message:"Export failed.");}
    }finally{if(controller.current===active)controller.current=null;}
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
    <button type="button" className="admin-secondary-button admin-export-manager-trigger" disabled={disabled} onClick={open}><DownloadIcon size={16}/><span>Export Manager</span></button>
    <dialog ref={dialog} className="admin-analytics-modal admin-export-manager-dialog" aria-labelledby={titleId} onCancel={event=>{event.preventDefault();close();}}>
      <header className="admin-analytics-header"><div><h2 id={titleId}>Export Manager</h2><p>Prepare one JSON ZIP with V8 audit, SEO, AdSense and AI review instructions.</p></div><ModalCloseButton onClick={close}/></header>
      <div className="admin-export-manager-body">
        <div className="admin-export-manager-fields">
          <Select label="Export scope" fullWidth value={scope} disabled={busy} options={staff?[{value:"mine",label:"My posts"},...(canExportOthers?[{value:"accessible",label:"Permitted published posts"}]:[])]:[{value:"all",label:"All website posts"},{value:"mine",label:"My posts"}]} onChange={e=>{reset();setScope(e.target.value);if(staff&&e.target.value==="accessible")setStatus("published");}}/>
          <Select label="Category" fullWidth value={category} disabled={busy} options={[{value:"all",label:staff?"All permitted categories":"All categories"},...categories.filter(([value])=>!staff||allowedCategories?.includes(value)).map(([value,label])=>({value,label}))]} onChange={e=>{reset();setCategory(e.target.value);}}/>
          <Select label="Status" fullWidth value={status} disabled={busy||(staff&&scope==="accessible")} options={[{value:"published",label:"Published"},{value:"all",label:"All permitted statuses"}]} onChange={e=>{reset();setStatus(e.target.value);}}/>
        </div>
        <div className="admin-export-manager-progress" data-ready={stage==="ready"} data-busy={busy}>
          <div className="admin-export-progress-heading"><strong>{busy?<RefreshGlyph size={16} spinning/>:stage==="ready"?<CheckCircleIcon size={16}/>:<FileTextIcon size={16}/>} {stageLabel}</strong><strong className="admin-export-percent">{number(shown,1)}%</strong></div>
          <div className="admin-export-track" role="progressbar" aria-label="Export preparation progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent??undefined}>
            {percent===null?<span className="admin-export-indeterminate"/>:<span className="admin-export-fill" style={{width:(shown??0)+"%"}}/>}
          </div>
          <div className="admin-export-counts">
            <div><small>JSON files created</small><strong>{number(doneCount)}</strong></div>
            <div><small>Remaining</small><strong>{number(total?Math.max(0,total-doneCount):null)}</strong></div>
            <div><small>Total posts</small><strong>{number(total||null)}</strong></div>
          </div>
          <div className="admin-export-activity" data-active={busy} data-ready={stage==="ready"} title={activity}>
            {stage==="ready"?<CheckCircleIcon size={14}/>:<span className="admin-export-activity-dot" aria-hidden="true"/>}
            <span>{activity}</span>
          </div>
          <span className="admin-export-live-status" role="status">{stageLabel}</span>
        </div>
        {ready&&<div className="admin-export-manager-ready"><DownloadIcon size={18}/><div><strong>{ready.filename}</strong><small>{total.toLocaleString()} JSON files · {(ready.blob.size/1024/1024).toFixed(2)} MB{sent?" · Download requested":""}</small></div></div>}
        {error&&<p className="admin-error" role="alert">{error}</p>}
        <p className="admin-export-manager-note">{staff?"Assigned categories only. ":""}{status==="all"?"May include permitted revisions. ":""}Keep open until ZIP is ready. Export: 10,000 posts / 128 MiB. Import: {staff?"100":"1,000"} posts / 40 MiB per batch.</p>
      </div>
      <footer className="admin-export-manager-footer">
        <span className="admin-export-footer-status" data-ready={stage==="ready"}>{busy?"Elapsed: "+duration:stage==="ready"?"Preparation completed":""}</span>
        <button type="button" className="admin-secondary-button admin-export-main-action" disabled={busy||!validCategory} aria-busy={busy} onClick={ready?download:()=>void prepare()}>
          {busy?<RefreshGlyph size={16} spinning/>:ready?<DownloadIcon size={16}/>:<FileTextIcon size={16}/>}
          <span>{busy?"Preparing…":ready?"Download ZIP":"Prepare ZIP"}</span>
        </button>
      </footer>
    </dialog>
  </>;
}

/** Worker finalizes individual reports followed by six known archive entries. */
function zipActivity(work:PostZipProgress|null){
  if(work?.zipTotal==null)return "Preparing reports for ZIP…";
  const done=work.zipDone??0;
  const individual=Math.max(0,work.zipTotal-6);
  if(done<individual)return "Packing individual reports · "+done+" / "+individual;
  return ["Combining SEO reports…","Combining content audit reports…","Combining AdSense readiness reports…","Combining issue reports…","Adding export summary…","Adding AI review instructions…"][done-individual]??"Finalizing ZIP archive…";
}
