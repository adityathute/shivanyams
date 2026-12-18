"use client";
import { CloseIcon, ChevronRightIcon, CheckIcon } from "shivanya-ui";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import { getPortalApiUrl } from "../portal/category/CategoryGrid";
import { fmt, day } from "./achievement-types";
import { acknowledgeAchievements } from "./achievements-api";
import "./achievements.css";

type Inbox={count:number;items:{id:number;scope:string;title:string;threshold:number;observed_at:string}[]};
export function AchievementInbox({admin}:{admin:boolean}){
  const [data,setData]=useState<Inbox|null>(null);
  const [open,setOpen]=useState(false);
  const root=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(!open)return;const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false);};const escape=(event:KeyboardEvent)=>{if(event.key==="Escape"){setOpen(false);trigger.current?.focus();}};document.addEventListener("pointerdown",outside);document.addEventListener("keydown",escape);return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);};},[open]);
  const [revision,setRevision]=useState(0);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{
    const controller=new AbortController();
    let pending=false;
    const load=async()=>{
      if(pending||document.visibilityState!=="visible")return;
      pending=true;
      try{
        const response=await authenticatedFetch(getPortalApiUrl("achievements/inbox/"),{signal:controller.signal,cache:"no-store"});
        if(!response.ok){if(!controller.signal.aborted)setData(null);return;}
        const next=await response.json() as Inbox;
        if(!controller.signal.aborted)setData(next);
      }catch{if(!controller.signal.aborted)setData(null);}
      finally{pending=false;}
    };
    void load();
    const timer=window.setInterval(()=>void load(),300000);
    document.addEventListener("visibilitychange",load);
    return()=>{controller.abort();window.clearInterval(timer);document.removeEventListener("visibilitychange",load);};
  },[revision]);
  async function mark(){
    if(!data?.items.length||busy)return;
    setBusy(true);setError("");
    try{await acknowledgeAchievements(data.items.map(item=>item.id),AbortSignal.timeout(20000));setRevision(value=>value+1);}
    catch{setError("Unable to acknowledge achievements.");}
    finally{setBusy(false);}
  }
  return <div ref={root} className="achievement-inbox">
    <button ref={trigger} type="button" className="achievement-inbox-trigger" aria-label={"Achievement notifications"+(data?": "+data.count+" unread":"")} aria-expanded={open} onClick={()=>{setOpen(value=>!value);setRevision(value=>value+1);}}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M7 3h10v6a5 5 0 0 1-10 0V3ZM7 5H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5M12 14v6m-5 0h10" strokeLinecap="round" strokeLinejoin="round"/></svg>{!!data?.count&&<span className="achievement-inbox-count">{data.count>99?"99+":data.count}</span>}</button>
    {open&&<section className="achievement-inbox-panel" aria-label="Achievement notifications"><div className="achievement-inbox-heading"><div><strong>Achievements</strong><small>Milestone notifications</small></div><button type="button" className="achievement-inbox-close" aria-label="Close achievement notifications" onClick={()=>{setOpen(false);trigger.current?.focus();}}><CloseIcon size={12}/></button></div>{!data?<p>Notifications unavailable or loading.</p>:!data.count?<div className="achievement-inbox-empty"><CheckIcon size={18}/><div><strong>You are all caught up</strong><small>No unread achievements.</small></div></div>:<><p>{fmt(data.count)} unread milestones</p>{data.items.map(item=><div key={item.id} className="achievement-inbox-row"><strong>{fmt(item.threshold)} · {item.title}</strong><small>{item.scope} · {day(item.observed_at)}</small></div>)}<button type="button" className="admin-secondary-button" disabled={busy} onClick={()=>void mark()}>Mark displayed as read</button></>}{error&&<p role="alert">{error}</p>}<Link className="achievement-inbox-footer" href={admin?"/admin/achievements":"/staff/achievements"} onClick={()=>setOpen(false)}><span>View all achievements</span><ChevronRightIcon size={14}/></Link></section>}
  </div>;
}
