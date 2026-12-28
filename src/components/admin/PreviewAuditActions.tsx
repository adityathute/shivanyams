"use client";
import { useEffect, useState } from "react";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import { getPortalApiUrl } from "../portal/category/CategoryGrid";
import { PostSeoAuditModal, type SeoAuditTarget } from "./PostSeoAuditModal";
import { CONTENT_AUDIT_UPDATED } from "../../lib/admin-audit-actions";
import "../../styles/legacy/app/admin/admin.css";

const paths={seo:"m21 21-5-5M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0",audit:"M12 3 4 6v6c0 4 4 7 8 9 4-2 8-5 8-9V6zM8 12l3 3 5-6",edit:"m14 5 5 5M4 20l4-1 12-12-4-4L4 15z",publish:"M12 16V4m-5 5 5-5 5 5M4 20h16",review:"M6 3h9l3 3v15H6zM9 10h6m-6 4h6",approve:"m8 12 3 3 5-6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0",download:"M12 3v12m-5-5 5 5 5-5M4 20h16",send:"M3 4l18 8-18 8 4-8zM7 12h14"};
export function PreviewActionIcon({name}:{name:keyof typeof paths}){return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;}
export function PreviewAuditScoreButtons({seo=null,audit=null,disabled=false,onOpen}:{seo?:number|null;audit?:number|null;disabled?:boolean;onOpen?:(tab:"improve"|"content")=>void}={}){
  const scores={seo,audit};
  const tone=(score:number|null)=>score===null?"neutral":score>=90?"good":score>=60?"warning":"poor";
  return <>{(["seo","audit"] as const).map(kind=><button key={kind} className="portal-preview-button portal-preview-score" data-tone={tone(scores[kind])} type="button" disabled={disabled} aria-haspopup="dialog" onClick={()=>onOpen?.(kind==="seo"?"improve":"content")} aria-label={(kind==="seo"?"SEO":"Content audit")+" score "+(scores[kind]??"unavailable")}><PreviewActionIcon name={kind}/><span>{kind==="seo"?"SEO":"Audit"}</span><strong>{scores[kind]??"—"}</strong></button>)}</>;
}
export function PreviewAuditActions({target}:{target:SeoAuditTarget}){
  const [open,setOpen]=useState<"seo"|"content"|null>(null);
  const [scores,setScores]=useState<{seo:number|null;audit:number|null}>({seo:null,audit:null});
  const [revision,setRevision]=useState(0);
  useEffect(()=>{const update=()=>setRevision(v=>v+1);window.addEventListener(CONTENT_AUDIT_UPDATED,update);return()=>window.removeEventListener(CONTENT_AUDIT_UPDATED,update);},[]);
  useEffect(()=>{
    const controller=new AbortController();
    const options={cache:"no-store" as const,signal:controller.signal};
    async function load(){
      const seo=authenticatedFetch(getPortalApiUrl("seo/audit/"+target.kind+"/"+target.id+"/?language=en"),{...options,...(target.preview?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(target.preview)}:{})});
      const audit=authenticatedFetch(getPortalApiUrl(target.preview?"seo/content-audit/document/":"seo/content-audit/item/"+target.kind+"/"+target.id+"/"),{...options,...(target.preview?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({category:target.preview.category,document:target.preview.document})}:{})});
      const results=await Promise.allSettled([seo.then(r=>r.ok?r.json():null),audit.then(r=>r.ok?r.json():null)]);
      if(controller.signal.aborted)return;
      const a=results[0].status==="fulfilled"?results[0].value?.score:null,b=results[1].status==="fulfilled"?results[1].value?.row?.audit_score:null;
      setScores({seo:typeof a==="number"?a:null,audit:typeof b==="number"?b:null});
    }
    void load();return()=>controller.abort();
  },[target.kind,target.id,target.preview,revision]);
  return <><PreviewAuditScoreButtons seo={scores.seo} audit={scores.audit} onOpen={tab=>setOpen(tab==="improve"?"seo":"content")}/>{open&&<PostSeoAuditModal target={target} initialTab={open==="content"?"content":"improve"} onClose={()=>{setOpen(null);setRevision(v=>v+1);}}/>}</>;
}
