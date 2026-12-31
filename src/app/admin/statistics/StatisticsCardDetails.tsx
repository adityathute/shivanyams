"use client";

import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { useEffect, useState, type ReactNode } from "react";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { adminFetch } from "../admin-utils";
import { StatisticsDetailDialog } from "../../../components/admin/StatisticsDetailDialog";
import { StatisticsSkeleton } from "../../../components/admin/StatisticsSkeleton";
import { statisticsLabel } from "../../../lib/statistics-labels";
import { recordHref, type RecordKey } from "./statistics-navigation";
import type { StatisticsPeriod } from "./statistics-api";
import Link from "next/link";

export type CardScope = {period: StatisticsPeriod; cutoff:string};
type Report = {start:string|null;end:string;total:number;results:Record<string,unknown>[];value:number|null;definition:string;next_offset:number|null};
const fields = ["label","views","start","end","path","referrer_url","device","browser","language","visitor_id","full_name","visitor_type","total_views","first_seen","last_seen","source","kind","post_id","agent","verification","viewed_at"];
const names:Record<string,string> = {label:"Window / Date",views:"Views",path:"Page",referrer_url:"Referrer",visitor_id:"Visitor",full_name:"Name",kind:"Classification",viewed_at:"Recorded",total_views:"Views",first_seen:"First in period",last_seen:"Last in period"};
function display(value:unknown,key:string) {
  if(value===null||value===undefined||value==="")return "—";
  if(typeof value==="number")return value.toLocaleString("en-IN",{maximumFractionDigits:2});
  if(typeof value==="string"){
    if(["start","end","viewed_at","first_seen","last_seen"].includes(key))return new Date(value).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"});
    return statisticsLabel(value,key);
  }
  return "—";
}

export function CardDetailButton({card,scope,label,children}:{card?:string;scope?:CardScope;label:string;children:ReactNode}) {
  const [open,setOpen]=useState(false);
  if(!card||!scope)return <>{children}</>;
  return <>
    <button type="button" className="statistics-card-drilldown" aria-haspopup="dialog" aria-label={"View details: "+label} onClick={()=>setOpen(true)}>{children}<span className="statistics-card-action">View details <span aria-hidden="true">→</span></span></button>
    {open&&<CardDetailDialog key={card+scope.cutoff} card={card} scope={scope} label={label} onDismiss={()=>setOpen(false)}/>}
  </>;
}

export function EngagementCardLink({metric,scope,label,answered,children}:{metric?:RecordKey;scope?:CardScope;label:string;answered?:"yes"|"no";children:ReactNode}) {
  if(!metric||!scope)return <>{children}</>;
  const href=recordHref(metric,scope.period,scope.cutoff)+(answered?"&answered="+answered:"")+"&from=engagement";
  return <Link className="statistics-card-drilldown" aria-label={"View records: "+label} href={href}>{children}<span className="statistics-card-action">View records <span aria-hidden="true">→</span></span></Link>;
}

function CardDetailDialog({card,scope,label,onDismiss}:{card:string;scope:CardScope;label:string;onDismiss:()=>void}) {
  const [offset,setOffset]=useState(0);
  const [pageSize,setPageSize]=useState(15);
  const [revision,setRevision]=useState(0);
  const query=new URLSearchParams({card,period:scope.period,as_of:scope.cutoff,offset:String(offset),limit:String(pageSize)}).toString();
  const key=query+":"+revision;
  const [state,setState]=useState<{key:string;report?:Report;error?:string}|null>(null);
  useEffect(()=>{
    const controller=new AbortController();
    adminFetch(API_URL+"/admin/statistics/card-details/?"+query,{signal:controller.signal,cache:"no-store"}).then(async response=>{
      if(!response.ok)throw Error("Unable to load card details ("+response.status+").");
      const report:Report=await response.json();
      if(!Array.isArray(report.results)||!Number.isSafeInteger(report.total))throw Error("Invalid detail response.");
      if(!controller.signal.aborted)setState({key,report});
    }).catch(error=>{if(!controller.signal.aborted)setState({key,error:error instanceof Error?error.message:"Unable to load details."});});
    return()=>controller.abort();
  },[query,key]);
  const current=state?.key===key?state:null;
  const report=current?.report;
  const columns=fields.filter(field=>report?.results.some(row=>Object.hasOwn(row,field)));
  const calculation=card==="growth"||card==="median";
  return <StatisticsDetailDialog title={label} subtitle="Statistics · exact displayed cutoff" onDismiss={onDismiss} metrics={report?[{label:calculation?"Calculated value":"Matching records",value:report.value===null?"N/A":report.value.toLocaleString("en-IN",{maximumFractionDigits:2})+(card==="growth"?"%":"")}]:[]} sections={[{label:calculation?"Calculation":"Records",fields:report?[{label:"From (IST)",value:display(report.start,"start")},{label:"Until (IST, exclusive)",value:display(report.end,"end")}]:[],extra:<>
    {!current?<StatisticsSkeleton kind="rows" count={5}/>:current.error?<div role="alert">{current.error} <button type="button" className="admin-secondary-button" onClick={()=>setRevision(n=>n+1)}>Retry</button></div>:report&&<>
      <p className="admin-statistics-note">{report.definition}</p>
      {report.results.length?<div className="statistics-table-scroll" role="region" aria-label={label+" records"} tabIndex={0}><table className="statistics-table"><thead><tr>{columns.map(field=><th key={field} scope="col">{names[field]??field.replaceAll("_"," ")}</th>)}{["new","returning"].includes(card)&&<th scope="col">History</th>}</tr></thead><tbody>{report.results.map((row,index)=><tr key={String(row.id??row.visitor_id??offset+index)}>{columns.map(field=><td key={field}>{display(row[field],field)}</td>)}{["new","returning"].includes(card)&&<td><Link href={recordHref("website_views",scope.period,scope.cutoff,undefined,{visitor_id:String(row.visitor_id)})+"&from=traffic"}>View visits</Link></td>}</tr>)}</tbody></table></div>:<p className="statistics-empty">No matching records in this window.</p>}
      {<div className="admin-table-footer"><span>{report.results.length?offset+1:0}–{report.results.length?offset+report.results.length:0}{report.total==null?"":" of "+report.total} results</span><div className="admin-pagination"><ManagementPageSize value={pageSize} options={[10,15,25,30,50,100]} onChange={size=>{setPageSize(size);setOffset(0);}}/><ManagementPaginationNav page={Math.floor(offset/pageSize)+1} pages={report.total==null?undefined:Math.max(1,Math.ceil(report.total/pageSize))} canNext={report.next_offset!=null} onPage={page=>setOffset((page-1)*pageSize)} onNext={()=>setOffset(report.next_offset??offset)}/></div></div>}
    </>}
  </>}]} />;
}
