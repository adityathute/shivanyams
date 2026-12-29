"use client";

import { useEffect, useRef, useState } from "react";
import { StocksIcon } from "shivanya-ui";
import { ResponsiveNumber } from "./ResponsiveNumber";
import "./ManagementSegmentedTabs.css";

type Bucket = { date: string; created: number; submitted: number; published: number };
export type ContributionTimeline = { granularity: string; recent_only: boolean; rows: Bucket[] };
const SERIES = [
  {key:"created",label:"Created drafts"},
  {key:"submitted",label:"Submission rounds"},
  {key:"published",label:"Publications"},
] as const;
type SeriesKey = typeof SERIES[number]["key"];
type Mode = "bar" | "line";
const count=(n:number)=>n.toLocaleString("en-IN");

export function StaffTimelineHeading({recentOnly=false,mode="bar",onMode}:{recentOnly?:boolean;mode?:Mode;onMode?:(value:Mode)=>void}) {
  return <div className="admin-panel-heading staff-timeline-heading"><div><h2><StocksIcon size={18}/><span>Contribution timeline</span></h2><p>{recentOnly?"Latest 12 calendar months; overview remains all-time.":"Calendar periods in India Standard Time."}</p></div>
    <div className="management-segmented-tabs staff-timeline-modes" role="group" aria-label="Chart type">{(["bar","line"] as const).map(value=><button key={value} type="button" aria-pressed={mode===value} disabled={!onMode} onClick={()=>onMode?.(value)}>{value==="bar"?"Bar":"Line"}</button>)}</div>
  </div>;
}

export function StaffContributionTimeline({data}:{data:ContributionTimeline}) {
  const [mode,setMode]=useState<Mode>("bar");
  const [hidden,setHidden]=useState<SeriesKey[]>([]);
  const [selected,setSelected]=useState<string|null>(null);
  const chart=useRef<HTMLDivElement>(null);
  const [width,setWidth]=useState(800);
  useEffect(()=>{
    const el=chart.current;
    if(!el)return;
    const measure=()=>setWidth(Math.max(240,Math.floor(el.clientWidth)));
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(el);
    return()=>observer.disconnect();
  },[]);
  const rows=data.rows;
  const visible=SERIES.filter(s=>!hidden.includes(s.key));
  const max=Math.max(1,...rows.flatMap(row=>visible.map(s=>row[s.key])));
  const step=Math.max(1,Math.ceil(max/4));
  const limit=step*4;
  const left=width<500?42:64, right=12, bottom=160, plot=140;
  const cell=(width-left-right)/Math.max(1,rows.length);
  const stride=Math.max(1,Math.ceil(rows.length/Math.max(1,Math.floor((width-left-right)/58))));
  const x=(i:number)=>left+(i+.5)*cell;
  const y=(value:number)=>bottom-value/limit*plot;
  const bar=Math.min(24,cell*.76/Math.max(1,visible.length));
  const active=rows.find(row=>row.date===selected);
  const label=(row:Bucket)=>data.granularity==="month"?row.date.slice(0,7):row.date.slice(5);
  const details=(row:Bucket)=>row.date+" IST · "+SERIES.map(s=>s.label+": "+count(row[s.key])).join(" · ");
  return <section className="admin-post-panel staff-contribution-timeline">
    <StaffTimelineHeading recentOnly={data.recent_only} mode={mode} onMode={setMode}/>
    <div className="staff-timeline-totals">{SERIES.map(s=><div key={s.key}><span>{s.label}</span><strong data-kind={s.key}><ResponsiveNumber value={rows.reduce((sum,row)=>sum+row[s.key],0)}/></strong></div>)}</div>
    <div className="staff-timeline-legend" role="group" aria-label="Visible chart series">{SERIES.map(s=><button key={s.key} type="button" data-kind={s.key} aria-pressed={!hidden.includes(s.key)} onClick={()=>setHidden(old=>old.includes(s.key)?old.filter(key=>key!==s.key):[...old,s.key])}><i aria-hidden="true"/>{s.label}</button>)}</div>
    <div className="staff-timeline-chart" ref={chart}>
      {!rows.length?<p className="staff-timeline-empty">No recorded contributions in this period.</p>:<svg viewBox={`0 0 ${width} 186`} role="group" aria-label="Contribution counts by calendar period" onMouseLeave={()=>setSelected(null)}>
        {[0,1,2,3,4].map(i=><g key={i}><line x1={left} x2={width-right} y1={y(i*step)} y2={y(i*step)} className="staff-timeline-gridline"/><text x={left-7} y={y(i*step)+4} textAnchor="end">{i*step>=1000?Intl.NumberFormat("en-IN",{notation:"compact",maximumFractionDigits:1}).format(i*step):count(i*step)}</text></g>)}
        <g key={mode} className="staff-timeline-series">
          {mode==="bar"?rows.map((row,i)=><g key={row.date}>{visible.map((s,j)=><rect key={s.key} data-kind={s.key} x={x(i)-visible.length*bar/2+j*bar} y={y(row[s.key])} width={Math.max(0,bar-1)} height={bottom-y(row[s.key])} rx={2}/>)}</g>):visible.map(s=><g key={s.key} data-kind={s.key}><polyline points={rows.map((row,i)=>x(i)+","+y(row[s.key])).join(" ")} fill="none" strokeWidth="2" strokeLinejoin="round"/>{rows.map((row,i)=><circle key={row.date} cx={x(i)} cy={y(row[s.key])} r="2.5"/>)}</g>)}
        </g>
        {rows.map((row,i)=><g key={row.date} role="img" tabIndex={0} aria-label={details(row)} onMouseEnter={()=>setSelected(row.date)} onFocus={()=>setSelected(row.date)} onBlur={()=>setSelected(null)} onClick={()=>setSelected(row.date)}>
          <title>{details(row)}</title><rect className="staff-timeline-hit" data-active={selected===row.date} x={left+i*cell} y={12} width={cell} height={bottom-12} rx={2}/>
          {(i===0||i===rows.length-1||i%stride===0&&i<rows.length-stride/2)&&<text x={x(i)} y={178} textAnchor="middle">{label(row)}</text>}
        </g>)}
      </svg>}
    </div>
    <div className="staff-timeline-details" aria-live="polite">{active?<><strong>{active.date} IST</strong>{SERIES.map(s=><span key={s.key}>{s.label}: <b>{count(active[s.key])}</b></span>)}</>:<span>{hidden.length===SERIES.length?"Select a legend to display a series.":"Hover, tap or focus a period for exact counts."}</span>}</div>
  </section>;
}
