"use client";
import { useEffect, useRef, useState } from "react";

/** Retarget from the displayed value, not from the preceding API target. */
export function useProgressMotion(target:number|null,finished=false){
  const [display,setDisplay]=useState(target===null?null:finished?target:0);
  const shown=useRef(display);
  useEffect(()=>{
    let frame=0;
    const from=shown.current??0;
    const apply=(value:number|null)=>{shown.current=value;setDisplay(value);};
    if(target===null||finished||window.matchMedia("(prefers-reduced-motion: reduce)").matches){apply(target);return;}
    if(from===target){apply(target);return;}
    const start=performance.now();
    const tick=(now:number)=>{
      const p=Math.min(1,(now-start)/850);
      apply(from+(target-from)*p);
      if(p<1)frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[target,finished]);
  return target===null?null:finished?target:display??0;
}
