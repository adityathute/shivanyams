"use client";

import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { useEffect, useState } from "react";
import { Select } from "shivanya-ui";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { adminFetch } from "../admin-utils";
import { StatisticsSkeleton } from "../../../components/admin/StatisticsSkeleton";
import { ResponsiveNumber } from "../../../components/admin/ResponsiveNumber";
import { statisticsLabel } from "../../../lib/statistics-labels";
import type { StatisticsPeriod } from "./statistics-api";

const sections = [
  ["website","Website visits"],["posts","Post views"],["usage","Tool, guide & video activity"],
  ["likes","Likes"],["dislikes","Dislikes"],["saved","Saved posts"],["shares","Shares"],
  ["comments","Comments"],["replies","Replies"],["questions","Questions"],["reports","Reports"],
] as const;
type Section = typeof sections[number][0];
type Row = Record<string,unknown>;
type Report = {total:number|null;next_offset:number|null;available:boolean;results:Row[];definition:string};

export function VisitorActivityProfile({visitor,period,cutoff}:{visitor:string;period:StatisticsPeriod;cutoff:string}) {
  const [section,setSection]=useState<Section>("website");
  const [offset,setOffset]=useState(0);
  const [pageSize,setPageSize]=useState(15);
  const [retry,setRetry]=useState(0);
  const query=new URLSearchParams({visitor_id:visitor,period,as_of:cutoff,section,offset:String(offset),limit:String(pageSize)}).toString();
  const key=query+":"+retry;
  const [state,setState]=useState<{key:string;report?:Report;error?:string}|null>(null);
  useEffect(()=>{
    const controller=new AbortController();
    adminFetch(API_URL+"/admin/statistics/visitor-profile/?"+query,{signal:controller.signal,cache:"no-store"})
      .then(async response=>{
        if(!response.ok)throw Error(response.status===403?"Administrator access required.":"Unable to load visitor activity.");
        const report:Report=await response.json();
        if(!Array.isArray(report.results))throw Error("Invalid activity response.");
        if(!controller.signal.aborted)setState({key,report});
      }).catch(error=>{if(!controller.signal.aborted)setState({key,error:error instanceof Error?error.message:"Unable to load visitor activity."});});
    return()=>controller.abort();
  },[query,key]);
  const current=state?.key===key?state:null;
  const report=current?.report;
  const columns: [string,string][] = section==="website"?[["Page","path"],["Device","device"],["Browser","browser"],["OS","operating_system"],["Language","language"],["Viewed","viewed_at"]]:
    section==="posts"?[["Post","post__title_en"],["Type","view_type"],["Device","device"],["Language","language"],["Viewed","viewed_at"]]:
    section==="usage"?[["Activity","kind"],["Page","path"],["Tool","tool_key"],["Active seconds","active_seconds"],["Scroll %","scroll_percent"],["Video %","video_percent"],["Recorded","started_at"]]:
    [["Post","title"],["Record type","source"],["Recorded","created_at"]];
  function value(row:Row,field:string) {
    const raw=row[field];
    if(raw===null||raw===undefined||raw==="")return "—";
    if(field.endsWith("_at")&&typeof raw==="string")return new Date(raw).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"});
    if(typeof raw==="number")return <ResponsiveNumber value={raw}/>;
    if(typeof raw==="string")return statisticsLabel(raw,field==="kind"||field==="source"?"category":field);
    return "—";
  }
  return <div className="statistics-breakdown">
    <div className="statistics-breakdown-header"><h3>Visitor activity</h3><Select size="sm" aria-label="Activity type" value={section} options={sections.map(([value,label])=>({value,label}))} onChange={event=>{setSection(event.target.value as Section);setOffset(0);}}/></div>
    <div className="statistics-record-summary"><div><small>{sections.find(([value])=>value===section)?.[1]}</small><strong>{report?.total!=null?<ResponsiveNumber value={report.total}/>:"—"}</strong></div><p>Selected reporting period · all associated pages</p></div>
    <div className="statistics-table-scroll" role="region" aria-label="Visitor activity records" aria-busy={!current} tabIndex={0}><table className="statistics-table"><thead><tr>{columns.map(([label,field])=><th scope="col" key={field}>{label}</th>)}</tr></thead><tbody>
    {report?.results.map(row=><tr key={String(row.source??section)+":"+String(row.id)}>{columns.map(([,field])=><td key={field}>{value(row,field)}</td>)}</tr>)}
    {!current?<tr><td colSpan={columns.length}><StatisticsSkeleton kind="rows" count={5}/></td></tr>:!report?.results.length&&<tr><td colSpan={columns.length} className="statistics-empty">{current.error??(report?.available===false?"Account-linked activity is unavailable for anonymous visitors.":"No recorded activity in this period.")}</td></tr>}
    </tbody></table></div>
    {current?.error&&<button type="button" className="admin-secondary-button" onClick={()=>setRetry(n=>n+1)}>Retry</button>}
    {report&&<div className="admin-table-footer"><span>{report.results.length?offset+1:0}–{report.results.length?offset+report.results.length:0}{report.total==null?"":" of "+report.total} results</span><div className="admin-pagination"><ManagementPageSize value={pageSize} options={[10,15,25,30,50,100]} onChange={size=>{setPageSize(size);setOffset(0);}}/><ManagementPaginationNav page={Math.floor(offset/pageSize)+1} pages={report.total==null?undefined:Math.max(1,Math.ceil(report.total/pageSize))} canNext={report.next_offset!=null} onPage={page=>setOffset((page-1)*pageSize)} onNext={()=>setOffset(report.next_offset??offset)}/></div></div>}
    <p className="admin-statistics-note">{report?.definition??"Activity is loaded only when this section is opened."}</p>
  </div>;
}
