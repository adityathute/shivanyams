import { useEffect, useState, type CSSProperties, type RefObject, type ReactNode } from "react";

const COLORS=["#f5ad32","#ac6bff","#38bdf8","#fb7185","#2dc9a2"];
const BURSTS=[
  {x:103,y:55,delay:.15,color:COLORS[0],radius:49,trail:"M35 156Q51 96 103 55"},
  {x:414,y:59,delay:.38,color:COLORS[2],radius:48,trail:"M487 156Q467 97 414 59"},
  {x:48,y:104,delay:1.24,color:COLORS[1],radius:27,trail:"M8 171Q15 137 48 104"},
  {x:472,y:104,delay:1.48,color:COLORS[3],radius:26,trail:"M512 171Q505 135 472 104"},
] as const;
const point=(angle:number,radius:number)=>[Math.cos(angle)*radius,Math.sin(angle)*radius];
const PIECES=Array.from({length:34},(_,i)=>{
  const side=i%2, n=Math.floor(i/2), x=side?390+(n*17)%115:15+(n*19)%115;
  return {x,y:18+(n*23)%113,color:COLORS[i%COLORS.length],tilt:(i*53)%180,delay:.9+(i%9)*.13,drift:(side?1:-1)*(12+(i*11)%35),fall:40+(i*17)%74};
});
function vars(values:Record<string,string|number>){return values as CSSProperties;}

type Burst={x:number;y:number;delay:number;color:string;radius:number;trail:string};
function Firework({burst}:{burst:Burst}){
  const {x,y,delay,color,radius,trail}=burst;
  return <g style={vars({"--launch-delay":delay+"s","--burst-delay":delay+.64+"s","--spark-color":color})}>
    <path className="staff-welcome-trail" d={trail} pathLength="1"/>
    <path className="staff-welcome-launch" d={trail} pathLength="1"/>
    <g transform={`translate(${x} ${y})`}>
      <circle className="staff-welcome-flare" r="5"/>
      <circle className="staff-welcome-ring" r={radius*.72}/>
      {Array.from({length:18},(_,i)=>{
        const angle=i*Math.PI/9, reach=radius*(.78+(i%4)*.07);
        const [x1,y1]=point(angle,reach*.19),[x2,y2]=point(angle,reach);
        const [cx,cy]=point(angle+.09,reach*.72);
        return <g key={i}><path className="staff-welcome-ray" d={`M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`} pathLength="1" style={vars({"--ray-offset":(i%3)*.035+"s"})}/><circle className="staff-welcome-spark" cx={x2} cy={y2} r={i%3===0?2:1.15} style={vars({"--ray-offset":(i%4)*.05+"s"})}/></g>;
      })}
    </g>
  </g>;
}

/** Decorative vector fireworks; no image, canvas, timer or network request. */
export function StaffWelcomeCelebration({emblem}:{emblem?:ReactNode}={}){
  return <div className="staff-welcome-stage" aria-hidden="true">
    <div className="staff-welcome-glow"/>
    <svg className="staff-welcome-fireworks" viewBox="0 0 520 180" preserveAspectRatio="xMidYMid meet" focusable="false">
      {BURSTS.map(burst=><Firework key={burst.x} burst={burst}/>)}
      <g className="staff-welcome-confetti">{PIECES.map((piece,i)=><g key={i} transform={`translate(${piece.x} ${piece.y})`}><g className="staff-welcome-confetti-piece" style={vars({"--confetti-delay":piece.delay+"s","--confetti-x":piece.drift+"px","--confetti-y":piece.fall+"px"})}><rect x="-2" y="-4" width={i%3===0?3:4} height={i%3===0?4:9} rx="1.5" fill={piece.color} transform={`rotate(${piece.tilt})`}/></g></g>)}</g>
      <g className="staff-welcome-static-stars" fill="none" strokeWidth="1.8" strokeLinecap="round"><path d="M161 27v12m-6-6h12M352 29v14m-7-7h14M137 127v10m-5-5h10M377 132v10m-5-5h10" stroke="#ae79f5"/><path d="M77 125v10m-5-5h10M443 124v10m-5-5h10" stroke="#e8ab46"/></g>
    </svg>
    <div className="staff-welcome-emblem">
      <span className="staff-welcome-halo"/>
      {emblem??<div className="staff-welcome-icon"><svg width="48" height="48" viewBox="0 0 48 48" fill="none" focusable="false"><path className="staff-welcome-check" d="M12 24l8 8 17-19" pathLength="1" stroke="white" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"/><path className="staff-welcome-emblem-stars" d="M10 7v8M6 11h8M38 32v8M34 36h8" stroke="#f1dcff" strokeWidth="2.5" strokeLinecap="round"/></svg></div>}
    </div>
  </div>;
}


type Frame={width:number;height:number;left:number;top:number;right:number;bottom:number};
function outsideBursts(f:Frame):Burst[]{
  const {width:w,height:h,left:l,top:t,right:r,bottom:b}=f;
  const bursts:Burst[]=[];
  const add=(x:number,y:number,startX:number,startY:number,radius:number,delay:number,color:string)=>{
    const safe=Math.min(radius,x-3,w-x-3,y-3,h-y-3);
    if(safe<3)return;
    const bendX=startX+(x-startX)*.34, bendY=startY+(y-startY)*.68;
    bursts.push({x,y,delay,color,radius:safe,trail:`M${startX} ${startY}Q${bendX} ${bendY} ${x} ${y}`});
  };
  const side=Math.min(l,w-r), upper=t, lower=h-b;
  if(side>=55){
    const distance=Math.min(side*.56,150), radius=Math.min(side*.42,78);
    for(const [index,y] of [t+(b-t)*.13,t+(b-t)*.55,t+(b-t)*.82].entries()){
      add(l-distance,y,l+4,Math.min(b-4,y+70),radius,index*.52+.12,COLORS[index]);
      add(r+distance,y,r-4,Math.min(b-4,y+70),radius,index*.52+.34,COLORS[(index+2)%COLORS.length]);
    }
  }
  if(upper>=12){
    const y=upper*.5,radius=Math.min(upper*.40,70);
    for(const [index,fraction] of [.19,.81].entries()){
      const x=l+(r-l)*fraction;
      add(x,y,x+(index===0?25:-25),t+5,radius,.65+index*.22,COLORS[(index+1)%COLORS.length]);
    }
  }
  if(side<55&&lower>=12){
    const y=b+lower*.52,radius=Math.min(lower*.40,52);
    for(const [index,fraction] of [.2,.8].entries()){
      const x=l+(r-l)*fraction;
      add(x,y,x+(index===0?20:-20),b-4,radius,1.1+index*.2,COLORS[(index+3)%COLORS.length]);
    }
  }
  return bursts;
}

/** The effect belongs to the native dialog's top layer, outside its scrollable panel. */
export function StaffWelcomeOutsideFireworks({dialog,panel}:{dialog:RefObject<HTMLDialogElement|null>;panel:RefObject<HTMLDivElement|null>}){
  const [frame,setFrame]=useState<Frame|null>(null);
  useEffect(()=>{
    const host=dialog.current,card=panel.current;
    if(!host||!card)return;
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf=0;
    const measure=()=>{
      cancelAnimationFrame(raf);
      raf=requestAnimationFrame(()=>{
        if(!host.open||motion.matches){setFrame(null);return;}
        // Offset geometry is stable even while the panel entrance transform runs.
        const width=host.clientWidth,height=host.clientHeight;
        const left=card.offsetLeft,top=card.offsetTop;
        const next={width,height,left,top,right:left+card.offsetWidth,bottom:top+card.offsetHeight};
        if(width>0&&height>0)setFrame(old=>old&&Object.keys(next).every(key=>old[key as keyof Frame]===next[key as keyof Frame])?old:next);
      });
    };
    const resize=new ResizeObserver(measure);
    resize.observe(host);resize.observe(card);
    window.addEventListener("resize",measure);
    motion.addEventListener("change",measure);
    measure();
    return()=>{cancelAnimationFrame(raf);resize.disconnect();window.removeEventListener("resize",measure);motion.removeEventListener("change",measure);};
  },[dialog,panel]);
  if(!frame)return null;
  return <svg className="staff-welcome-outside-fireworks" aria-hidden="true" focusable="false" viewBox={`0 0 ${frame.width} ${frame.height}`} preserveAspectRatio="none">
    {outsideBursts(frame).map((burst,i)=><Firework key={i} burst={burst}/>)}
  </svg>;
}

export function WelcomeLaurel({right=false}:{right?:boolean}){
  return <svg className={"staff-welcome-laurel"+(right?" is-right":"")} aria-hidden="true" focusable="false" viewBox="0 0 26 42" fill="none"><path d="M21 39C8 34 3 22 8 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>{Array.from({length:5},(_,i)=><g key={i} fill="currentColor" transform={`translate(${7+i*i*.38} ${8+i*6})`}><ellipse cx="-2" cy="-2" rx="2.2" ry="4.7" transform="rotate(-35)"/><ellipse cx="3.5" cy="-1" rx="2.2" ry="4.5" transform="rotate(42 3.5 -1)"/></g>)}</svg>;
}
