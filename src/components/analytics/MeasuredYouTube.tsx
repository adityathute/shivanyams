"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "shivanya-auth";
import { hasActivityConsent } from "./AnalyticsConsent";
import { activityId, sendActivity } from "../../lib/portal-activity";
import { addObservedPlayback, observedPlaybackPercent, type MediaRange } from "../../lib/activity-math";
import { getInlineYouTubePlayerUrl } from "../../lib/video-availability";

type Player = { getPlayerState():number; getCurrentTime():number; getDuration():number; getPlaybackRate():number; destroy():void };
type YouTubeWindow = Window & {YT?:{Player:new (frame:HTMLIFrameElement)=>Player}};
let apiPromise: Promise<NonNullable<YouTubeWindow["YT"]>> | undefined;

function youtubeAPI() {
  const host=window as YouTubeWindow;
  if(host.YT?.Player) return Promise.resolve(host.YT);
  if(apiPromise) return apiPromise;
  apiPromise=new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.src="https://www.youtube.com/iframe_api";
    script.async=true;
    const started=Date.now();
    const timer=window.setInterval(()=>{
      if(host.YT?.Player){window.clearInterval(timer);resolve(host.YT);}
      else if(Date.now()-started>15000){window.clearInterval(timer);script.remove();reject(new Error("Player API unavailable"));}
    },100);
    script.onerror=()=>{window.clearInterval(timer);script.remove();reject(new Error("Player API unavailable"));};
    document.head.appendChild(script);
  });
  apiPromise.catch(()=>{apiPromise=undefined;});
  return apiPromise;
}

/** Keep the existing visual embed; sample only consented foreground playing intervals. */
export function MeasuredYouTube({src,title,path,origin}:{src:string;title:string;path:string;origin?:string}) {
  const frameRef=useRef<HTMLIFrameElement>(null);
  const playerRef=useRef<Player|undefined>(undefined);
  const {user,loading}=useAuth();
  const admin=user?.roles?.includes("admin")===true;
  const account=user?.id??"";
  const eligibility=useRef(false);
  const accountRef=useRef(account);
  useEffect(()=>{eligibility.current=!admin&&!loading;accountRef.current=account;},[admin,loading,account]);
  const playerSrc=getInlineYouTubePlayerUrl(src,origin);
  useEffect(()=>{
    const frame=frameRef.current;
    if(!frame) return;
    let stopped=false, requested=false;
    let previousAccount=accountRef.current;
    let ranges:MediaRange[]=[], previous:number|null=null, stamp=0, lastSent=-1;
    let id:string|null=null, lastSendTime=0;
    const reset=()=>{previous=null;stamp=0;ranges=[];id=null;lastSent=-1;lastSendTime=0;};
    const poll=()=>{
      if(stopped) return;
      if(previousAccount!==accountRef.current){reset();previousAccount=accountRef.current;}
      if(!eligibility.current || !hasActivityConsent()){reset();return;}
      const player=playerRef.current;
      if(!player){
        if(!requested){
          requested=true;
          void youtubeAPI().then(api=>{if(!stopped && eligibility.current && hasActivityConsent() && !playerRef.current) playerRef.current=new api.Player(frame);else requested=false;}).catch(()=>{/* Optional measurement must not interrupt playback. */});
        }
        return;
      }
      try{
        const now=performance.now();
        if(document.visibilityState!=="visible" || player.getPlayerState()!==1){previous=null;stamp=now;return;}
        const current=player.getCurrentTime();
        if(previous!==null) ranges=addObservedPlayback(ranges,previous,current,(now-stamp)/1000,player.getPlaybackRate());
        previous=current;stamp=now;
        const coverage=observedPlaybackPercent(player.getDuration(),ranges);
        if(coverage===null || coverage<=lastSent || (lastSent>=0 && now-lastSendTime<15000)) return;
        id??=activityId();
        if(id){sendActivity({id,kind:"youtube_sample",path,video_percent:coverage});lastSent=coverage;lastSendTime=now;}
      }catch{/* Player not ready or unsupported. */}
    };
    const timer=window.setInterval(poll,1000);
    return ()=>{stopped=true;window.clearInterval(timer);queueMicrotask(()=>{if(!frame.isConnected){try{playerRef.current?.destroy();}catch{/* Already removed. */}playerRef.current=undefined;}});};
  },[playerSrc,path]);
  return <div className="portal-measured-youtube"><iframe ref={frameRef} src={playerSrc} title={title} loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div>;
}
