"use client";
import { useEffect, useState } from "react";
import { authenticatedFetch, subscribePortalDataChanges } from "../../lib/authenticated-fetch";
import { getPortalApiUrl } from "../portal/category/CategoryGrid";

export type AdminNotificationCounts = Partial<Record<"seo"|"contact"|"comments"|"questions"|"reports"|"content"|"staff"|"achievements"|"achievement_website"|"achievement_team"|"achievement_personal", number>>;

export function useAdminNotificationCounts(account: string | null) {
  const [snapshot,setSnapshot]=useState<{account:string;counts:AdminNotificationCounts}|null>(null);
  useEffect(()=>{
    if(!account)return;
    const controller=new AbortController();
    let running=false,again=false;
    async function load(){
      if(document.visibilityState!=="visible"||controller.signal.aborted)return;
      if(running){again=true;return;}
      running=true;
      try{
        const response=await authenticatedFetch(getPortalApiUrl("admin/notification-counts/"),{signal:controller.signal,cache:"no-store"});
        if(!response.ok)throw new Error("Unavailable");
        const counts=await response.json() as AdminNotificationCounts;
        if(!controller.signal.aborted)setSnapshot({account:account!,counts});
      }catch{if(!controller.signal.aborted)setSnapshot(null);}
      finally{running=false;if(again&&!controller.signal.aborted){again=false;void load();}}
    }
    void load();
    const timer=window.setInterval(()=>void load(),60000);
    const unsubscribe=subscribePortalDataChanges(()=>void load());
    document.addEventListener("visibilitychange",load);
    return()=>{controller.abort();window.clearInterval(timer);unsubscribe();document.removeEventListener("visibilitychange",load);};
  },[account]);
  return snapshot?.account===account?snapshot.counts:{};
}
export function AdminNotificationCount({count,label}:{count?:number;label:string}){
  if(typeof count!=="number"||!Number.isSafeInteger(count)||count<=0)return null;
  return <span className="admin-notification-count" title={count+" "+label} aria-label={count+" "+label}>{count>99?"99+":count}</span>;
}
