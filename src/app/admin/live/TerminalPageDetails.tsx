"use client";
import { useEffect, useRef, useState } from "react";
import { authenticatedFetch } from "@/lib/authenticated-fetch";
import { getPortalApiUrl } from "@/components/portal/category/CategoryGrid";
import { count, type Row, type PageDetails } from "./terminal-types";

export function TerminalPageDetails({row,onClose,demoDetails}:{row:Row;onClose:()=>void;demoDetails?:PageDetails}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [data,setData]=useState<PageDetails|null>(demoDetails??null),[error,setError]=useState("");
 useEffect(()=>{const el=dialog.current;if(el&&!el.open)el.showModal();return()=>{if(el?.open)el.close();};},[]);
 useEffect(()=>{
  if(demoDetails)return;
  if(!row.path)return;
  const controller=new AbortController();
  void (async()=>{try{
   const res=await authenticatedFetch(getPortalApiUrl("admin/live-terminal/page/")+"?path="+encodeURIComponent(row.path!),{signal:controller.signal,cache:"no-store"});
   if(!res.ok)throw Error(res.status===401||res.status===403?"Access denied.":"Page details unavailable.");
   const result=await res.json() as PageDetails;if(!controller.signal.aborted)setData(result);
  }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:"Page details unavailable.");}})();
  return()=>controller.abort();
 },[row.path,demoDetails]);
 const shown=demoDetails??data;
 const path=shown?.path;
 const displayError=error||(!demoDetails&&!row.path?"Destination was not retained.":"");
 const url=path&&path.startsWith("/")&&!path.startsWith("//")&&typeof window!=="undefined"?window.location.origin+path:null;
 return <dialog ref={dialog} className="lt-dialog" aria-label="Page information" onCancel={e=>{e.preventDefault();onClose();}}>
  <div className="lt-dialog-head"><strong>&gt;_ PAGE INFORMATION</strong><button type="button" onClick={onClose} aria-label="Close page information">×</button></div>
  <div className="lt-dialog-body"><small>DESTINATION</small><h2>{shown?.page??row.page}</h2>
  {url?<a href={url} target="_blank" rel="noopener noreferrer">{url}</a>:<p className="lt-dim">-</p>}
  {displayError?<p role="alert">{displayError}</p>:!shown?<p role="status">Loading recorded details…</p>:<>
   <div className="lt-metrics">{[["Total page views",shown.total_views],["Unique recorded IPs",shown.unique_ips],["Unique visitors",shown.unique_visitors],["Registered visitors",shown.registered_visitors]].map(([label,value])=><div key={String(label)}><small>{label}</small><strong>{count(value as number|null)}</strong></div>)}</div>
   {shown.referrers.length>0&&<><h3>TOP REFERRERS</h3>{shown.referrers.slice(0,5).map(ref=><div className="lt-ref-row" key={ref.name}><span>{ref.name}</span><i><b style={{width:100*ref.views/Math.max(1,shown.referrers[0].views)+"%"}}/></i><strong>{count(ref.views)}</strong></div>)}</>}
  </>}
  </div>
 </dialog>;
}
