"use client";
import { useState, type ReactNode } from "react";
import { SearchIcon, Select } from "shivanya-ui";

export type AuditStatus = "passed"|"warning"|"failed"|"critical"|"not verified"|"not applicable";
export type SeoAuditRow = {id:string;label:string;group:string;weight:number;status:AuditStatus;detail:string};
const statuses:AuditStatus[]=["passed","warning","failed","critical","not verified","not applicable"];
const needsWork=(status:AuditStatus)=>["warning","failed","critical"].includes(status);
const titles:Record<AuditStatus,string>={passed:"Passed",warning:"Warnings",failed:"Failed",critical:"Critical","not verified":"Not verified","not applicable":"Not applicable"};

export function SeoAuditSummary({score,coverage,rows}:{score:number|null;coverage:number;rows:SeoAuditRow[]}){
  const tone=score===null?"neutral":score>=70?"good":score>=40?"warning":"poor";
  const improvements=rows.filter(row=>needsWork(row.status)).length;
  return <div className="seo-audit-summary">
    <div className="seo-audit-ring" data-tone={tone}>
      <svg viewBox="0 0 120 120" role="img" aria-label={score===null?"Score unavailable":score+" out of 100"}>
        <circle cx="60" cy="60" r="50" stroke="currentColor" opacity=".14" strokeWidth="8" fill="none"/>
        <circle cx="60" cy="60" r="50" stroke="currentColor" strokeWidth="8" fill="none" pathLength="100" strokeDasharray={(score??0)+" 100"} strokeLinecap="round" transform="rotate(-90 60 60)"/>
        <text x="60" y="65" textAnchor="middle" fontSize="34" fontWeight="700" fill="currentColor">{score??"—"}</text>
        <text x="60" y="83" textAnchor="middle" fontSize="11" fill="currentColor">out of 100</text>
      </svg>
    </div>
    <div className="seo-audit-summary-copy">
      <h3>{score===null?"Score unavailable":score>=90?"Excellent":score>=70?"Good":score>=40?"Needs improvement":"Poor"}</h3>
      <p>Provisional weighted SEO score · {rows.length} checks</p>
      <strong>{improvements} improvements required</strong>
      <div className="seo-audit-coverage"><span>Verified audit coverage</span><strong>{coverage}%</strong></div>
      <progress max={100} value={coverage} aria-label="Verified audit coverage"/>
      <small>Unverified and non-applicable checks do not contribute to the score.</small>
    </div>
  </div>;
}

export function SeoAuditChecks({rows,initialFilter="improve",renderEdit}:{rows:SeoAuditRow[];initialFilter?:string;renderEdit?:(row:SeoAuditRow)=>ReactNode}){
  const [filter,setFilter]=useState(initialFilter);
  const [group,setGroup]=useState("all");
  const [query,setQuery]=useState("");
  const groups=Array.from(new Set(rows.map(row=>row.group)));
  const visible=rows.filter(row=>(filter==="all"||(filter==="improve"?needsWork(row.status):row.status===filter))&&(group==="all"||row.group===group)&&[row.label,row.group,row.detail].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="seo-audit-checks">
    <div className="seo-audit-count-grid">
      {statuses.map(status=><button key={status} type="button" className="seo-audit-count" data-status={status} aria-pressed={filter===status} onClick={()=>setFilter(status)}><strong>{rows.filter(row=>row.status===status).length}</strong><span>{titles[status]}</span></button>)}
    </div>
    <div className="seo-audit-filters">
      <div className="seo-audit-tabs" aria-label="Audit status filters">{[{key:"all",label:"All checks"},{key:"improve",label:"Improve ("+rows.filter(row=>needsWork(row.status)).length+")"},{key:"passed",label:"Passed"},{key:"not verified",label:"Unverified"}].map(tab=><button type="button" key={tab.key} aria-pressed={filter===tab.key} onClick={()=>setFilter(tab.key)}>{tab.label}</button>)}</div>
      <div className="seo-audit-search"><div className="portal-topbar-search seo-audit-search-box" role="search"><SearchIcon size={17} aria-hidden="true"/><input placeholder="Search checks…" aria-label="Search audit checks" value={query} onChange={event=>setQuery(event.target.value)}/></div><Select size="sm" fullWidth aria-label="Audit category" value={group} onChange={event=>setGroup(event.target.value)} options={[{value:"all",label:"All categories"},...groups.map(value=>({value,label:value}))]}/></div>
    </div>
    <div className="seo-audit-results">
      {visible.length===0?<p className="admin-empty">No checks match these filters.</p>:visible.map(row=><article className="seo-audit-check" key={row.id}>
        <div className="seo-audit-check-head"><div><small>{row.group} · Weight {Number(row.weight.toFixed(2))}</small><h4>{row.label}</h4></div><span className="seo-audit-status" data-status={row.status}>{titles[row.status]}</span></div>
        <p>{row.detail}</p>{renderEdit?.(row)}
      </article>)}
    </div>
  </div>;
}
