"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Select, EyeIcon, UsersIcon, TrendingUpIcon, LayersIcon } from "shivanya-ui";
import { authenticatedFetch } from "@/lib/authenticated-fetch";
import { getPortalApiUrl } from "@/components/portal/category/CategoryGrid";
import { recordHref, statisticsHref } from "./statistics/statistics-navigation";
import { CommandNumber } from "./CommandNumber";
import { CommandTrafficChart } from "./CommandTrafficChart";
import { CHART_MODES, TRAFFIC_PERIODS, METRIC_LABELS, comparisonLabel, growthText, validTrafficReport, type TrafficMetric, type TrafficPeriod, type TrafficReport, type TrafficRow, type ChartMode } from "./command-traffic-types";
import "./command-traffic.css";

const columns:TrafficMetric[]=["visitors","registered","anonymous","views","registered_views","anonymous_views","post_views","post_visitors"];
const tableLabels=["Visitors","Registered","Anonymous","Views","Registered views","Anonymous views","Post views","Post visitors"];
const periodOptions=TRAFFIC_PERIODS.map(([value,label])=>({value,label}));
const stamp=(value:string)=>new Date(value).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"});

function metricHref(key:TrafficMetric,period:TrafficPeriod,end:string) {
  switch(key) {
    case "views":return recordHref("website_views",period,end);
    case "visitors":return recordHref("website_visitors",period,end);
    case "registered":return recordHref("users",period,end);
    case "anonymous":return recordHref("website_visitors",period,end,"anonymous");
    case "registered_views":return recordHref("website_views",period,end,"registered");
    case "anonymous_views":return recordHref("website_views",period,end,"anonymous");
    case "post_views":return recordHref("post_views",period,end);
    case "post_visitors":return recordHref("post_visitors",period,end);
  }
}
function MetricLink({ metric, period, row }: {metric:TrafficMetric;period:TrafficPeriod;row:TrafficRow|undefined}) {
  return row?<Link href={metricHref(metric,period,row.end)} prefetch={false} aria-label={METRIC_LABELS[metric]+", "+periodOptions.find(p=>p.value===period)?.label+", "+row[metric].toLocaleString("en-IN")}><CommandNumber value={row[metric]}/></Link>:<>—</>;
}
function Growth({value,period}:{value:number|null|undefined;period:TrafficPeriod}) {
  return <small className="command-traffic-growth" data-direction={value==null?"none":value>0?"up":value<0?"down":"same"} title={comparisonLabel(period)}>{growthText(value)}</small>;
}
const primary = [
  {key:"views",icon:EyeIcon},{key:"visitors",icon:UsersIcon},{key:"registered",icon:UsersIcon},
  {key:"anonymous",icon:UsersIcon},{key:"post_views",icon:LayersIcon},{key:"ratio",icon:TrendingUpIcon},
] as const;
function Tile({label,children,note,growth}:{label:string;children:ReactNode;note?:string;growth?:ReactNode}) {
  return <div className="command-traffic-tile"><small>{label}</small><strong>{children}</strong>{growth??(note&&<small>{note}</small>)}</div>;
}

export function CommandTraffic({account}:{account:string}) {
  const [period,setPeriod]=useState<TrafficPeriod>("7");
  const [mode,setMode]=useState<ChartMode>("split");
  const [snapshot,setSnapshot]=useState<TrafficReport|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState(false);
  const [revision,retry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    let running=false;
    async function load() {
      if(running||controller.signal.aborted||document.visibilityState!=="visible")return;
      running=true;setLoading(true);setError(false);
      try {
        const response=await authenticatedFetch(getPortalApiUrl("admin/command-traffic/")+"?"+new URLSearchParams({period}),{signal:controller.signal,cache:"no-store"});
        if(!response.ok)throw Error("Traffic unavailable");
        const data:unknown=await response.json();
        if(!validTrafficReport(data,period))throw Error("Invalid traffic response");
        if(!controller.signal.aborted)setSnapshot(data);
      }catch{if(!controller.signal.aborted)setError(true);}
      finally{running=false;if(!controller.signal.aborted)setLoading(false);}
    }
    void load();
    const timer=window.setInterval(()=>void load(),300000);
    document.addEventListener("visibilitychange",load);
    return()=>{controller.abort();window.clearInterval(timer);document.removeEventListener("visibilitychange",load);};
  },[period,account,revision]);
  const row=snapshot?.periods[period];
  const ready=snapshot?.period===period;
  const label=periodOptions.find(p=>p.value===period)?.label??period;
  return <section className="command-center-card command-center-traffic command-traffic" aria-busy={loading}>
    <div className="command-center-heading command-traffic-heading">
      <div><h2>Traffic intelligence</h2><p>Public website activity · IST</p></div>
      <Select size="sm" aria-label="Traffic reporting period" value={period} options={periodOptions} onChange={event=>setPeriod(event.target.value as TrafficPeriod)}/>
    </div>
    {error&&<p role="alert" className="command-center-error">Traffic report unavailable. {snapshot?"Showing saved totals. ":""}<button type="button" className="admin-secondary-button" onClick={()=>retry(n=>n+1)}>Retry</button></p>}
    <div className="command-traffic-tiles">{primary.map(({key,icon:Icon})=><div key={key} className="command-traffic-tile">
      <div className="command-traffic-tile-top"><small>{key==="ratio"?"Views / visitor":METRIC_LABELS[key]}</small><Icon size={16}/></div>
      <strong>{key==="ratio"?<CommandNumber value={row?.views_per_visitor} decimals={2}/>:<MetricLink metric={key} period={period} row={row}/>}</strong>
      {key==="ratio"?<small>{label} · average</small>:<div className="command-traffic-tile-growth"><Growth value={row?.growth[key]} period={period}/><small>{comparisonLabel(period)}</small></div>}
    </div>)}</div>
    <div className="command-traffic-chart-panel">
      <div className="command-center-heading command-traffic-heading"><div><h2>Traffic breakdown</h2><p>{ready?(snapshot.chart.context?"Last 7 calendar dates · selected day highlighted":snapshot.chart.unit==="day"?"Daily intervals":snapshot.chart.unit==="week"?"Weekly intervals":snapshot.chart.unit==="month"?"Monthly intervals":"Yearly intervals"):"Selected reporting period"} · IST</p></div>
      <Select size="sm" aria-label="Traffic chart type" value={mode} options={CHART_MODES.map(option=>({...option}))} onChange={event=>setMode(event.target.value as ChartMode)}/></div>
      {ready?<CommandTrafficChart key={period+":"+mode} report={snapshot} mode={mode}/>:<p role="status" className="command-traffic-empty">{loading?"Loading chart…":"Chart unavailable"}</p>}
    </div>
    <div className="command-traffic-extra">
      {(["registered_views","anonymous_views","post_visitors"] as const).map(key=><Tile key={key} label={METRIC_LABELS[key]} growth={<Growth value={row?.growth[key]} period={period}/>}><MetricLink metric={key} period={period} row={row}/></Tile>)}
      <Tile label="Registered visitor share" note={label}><CommandNumber value={row&&row.visitors?row.registered/row.visitors*100:null} decimals={1} suffix="%"/></Tile>
    </div>
    <h2>Detailed traffic overview</h2>
    <div className="command-traffic-table-wrap" tabIndex={0} aria-label="Traffic overview table, scroll horizontally if needed">
      <table className="command-traffic-table"><thead><tr><th scope="col">Period</th>{tableLabels.map(label=><th key={label} scope="col">{label}</th>)}<th scope="col">Views / visitor</th><th scope="col">Views growth</th><th scope="col">Visitors growth</th></tr></thead>
      <tbody>{TRAFFIC_PERIODS.map(([key,label])=>{
        const current=snapshot?.periods[key];
        return <tr key={key} data-selected={period===key}><th scope="row"><button type="button" aria-pressed={period===key} onClick={()=>setPeriod(key)}>{label}</button></th>
          {columns.map(metric=><td key={metric}><MetricLink metric={metric} period={key} row={current}/></td>)}
          <td><CommandNumber value={current?.views_per_visitor} decimals={2}/></td>
          <td><Growth value={current?.growth.views} period={key}/></td><td><Growth value={current?.growth.visitors} period={key}/></td>
        </tr>;
      })}</tbody></table>
    </div>
    <div className="command-traffic-foot"><small>{snapshot?"Updated: "+stamp(snapshot.checked_at)+" IST":"No saved traffic report"} · Registered uses resolved visitor identity, not account totals. Visitors are distinct per window; do not add chart buckets. Growth unavailable for zero baseline/all time.</small><Link href={statisticsHref("overview",period)} prefetch={false}>Full statistics →</Link></div>
  </section>;
}
