"use client";

import { useEffect, useRef, useState } from "react";
import { CommandNumber } from "./CommandNumber";
import { METRIC_LABELS, trafficChartMode, type TrafficBucket, type ChartMode, type TrafficReport } from "./command-traffic-types";

const stamp=(value:string)=>new Date(value).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"});
const fmt=(n:number)=>n.toLocaleString("en-IN");

export function CommandTrafficChart({ report, mode }: {report:TrafficReport;mode:ChartMode}) {
  const { keys, stacked }=trafficChartMode(mode);
  const buckets=report.chart.buckets;
  const [hover,setHover]=useState<number|null>(null);
  const chartRef=useRef<HTMLDivElement>(null);
  const [measuredWidth,setMeasuredWidth]=useState(1000);
  useEffect(()=>{
    const element=chartRef.current;
    if(!element)return;
    const measure=()=>setMeasuredWidth(Math.max(1,Math.floor(element.clientWidth)));
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(element);
    return()=>observer.disconnect();
  },[]);
  const selected=hover==null?undefined:buckets[hover];
  const max=Math.max(1,...buckets.map(b=>stacked?keys.reduce((sum,key)=>sum+b[key],0):Math.max(...keys.map(key=>b[key]))));
  const power=10**Math.floor(Math.log10(max/4));
  const rough=max/(4*power);
  const step=(rough<=1?1:rough<=2?2:rough<=5?5:10)*power;
  const limit=Math.max(4,4*step);
  const width=Math.max(240,measuredWidth);
  const compact=width<600;
  const left=compact?42:70, right=compact?10:16, bottom=206, plot=172;
  const cell=(width-left-right)/Math.max(1,buckets.length);
  const labels=Math.max(1,Math.ceil(buckets.length/Math.max(2,Math.floor((width-left-right)/(compact?46:70)))));
  const axisFormat=(n:number)=>compact&&n>=1000?Intl.NumberFormat("en-IN",{notation:"compact",maximumFractionDigits:1}).format(n):fmt(n);
  function tooltip(b:TrafficBucket) {
    return stamp(b.start)+" – "+stamp(b.end)+" IST · "+keys.map(key=>METRIC_LABELS[key]+": "+fmt(b[key])).join(" · ");
  }
  return <div ref={chartRef} className="command-traffic-chart">
    {!buckets.length?<p className="command-traffic-empty">No recorded traffic in this window.</p>:<svg viewBox={"0 0 "+width+" 246"} role="group" aria-label="Traffic by reporting interval, focus columns for details" onMouseLeave={()=>setHover(null)}>
      {[0,1,2,3,4].map(i=><g key={i}><line x1={left} x2={width-right} y1={bottom-i*plot/4} y2={bottom-i*plot/4} className="command-traffic-gridline"/><text x={left-8} y={bottom-i*plot/4+4} textAnchor="end">{axisFormat(limit*i/4)}</text></g>)}
      {buckets.map((b,i)=><g key={b.start} tabIndex={0} role="img" aria-label={tooltip(b)} onFocus={()=>setHover(i)} onBlur={()=>setHover(null)} onMouseEnter={()=>setHover(i)} onClick={()=>setHover(i)}>
        <title>{tooltip(b)}</title>
        <rect x={left+i*cell+1} y={26} width={Math.max(0,cell-2)} height={bottom-26} rx={3} className="command-traffic-highlight" data-highlight={b.highlight||hover===i}/>
        {keys.map((key,j)=>{
          const sum=stacked?keys.slice(0,j+1).reduce((n,k)=>n+b[k],0):b[key];
          const bar=Math.min(56,cell*.68)/(stacked?1:keys.length);
          return <rect key={key} x={left+(i+.5)*cell-Math.min(56,cell*.68)/2+(stacked?0:j*bar)} y={bottom-sum/limit*plot} width={bar} height={b[key]/limit*plot} className={"command-traffic-series-"+j}/>;
        })}
        {((i%labels===0&&i<buckets.length-labels/2)||i===buckets.length-1)&&<text x={left+(i+.5)*cell} y={bottom+21} textAnchor="middle" className="command-traffic-axis-label">{b.label}</text>}
      </g>)}
    </svg>}
    <div className="command-traffic-legend">{keys.map((key,i)=><span key={key}><i className={"command-traffic-series-"+i}/>{METRIC_LABELS[key]}</span>)}</div>
    <div className="command-traffic-tooltip" aria-live="polite">{selected?<><small>{stamp(selected.start)} – {stamp(selected.end)} IST</small>{keys.map(key=><span key={key}>{METRIC_LABELS[key]}: <strong><CommandNumber value={selected[key]}/></strong></span>)}</>:<small>Hover or focus a column for its exact reporting interval and counts.</small>}</div>
  </div>;
}
