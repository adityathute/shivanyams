"use client";

import { useState } from "react";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import { getPortalApiUrl } from "../portal/category/CategoryGrid";

type Finding={issue:string;priority:string;status:string};
type PostRow={post_id:number;title:string;slug:string;category:string;status:string;findings:Finding[]};
type Report={checked_at:string|null;policies:Record<string,string>;website_checks:{group:string;label:string;status:string;evidence:string}[];summary:Record<string,number>;posts:PostRow[];limitations:string};

export function AdsenseReadinessPanel(){
  const [report,setReport]=useState<Report|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [filter,setFilter]=useState("all");
  const [page,setPage]=useState(0);
  async function load(){
    setBusy(true);setError("");
    try{
      const response=await authenticatedFetch(getPortalApiUrl("seo/adsense-readiness/"),{cache:"no-store"});
      if(!response.ok)throw new Error("Readiness report unavailable ("+response.status+").");
      setReport(await response.json() as Report);setPage(0);
    }catch(err){setError(err instanceof Error?err.message:"Report unavailable.");}
    finally{setBusy(false);}
  }
  function download(){
    if(!report)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="adsense-readiness.json";a.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const rows=(report?.posts??[]).filter(row=>filter==="all"||(filter==="high"?row.findings.some(f=>f.priority==="high"):row.status===filter));
  return <section className="admin-post-panel audit-panel">
    <div className="admin-panel-heading"><div><h2>AdSense Readiness Audit</h2><p>Advisory policy review using saved findings. No approval prediction or automatic audit.</p></div></div>
    <div className="admin-top-actions"><button type="button" className="admin-primary-button" disabled={busy} onClick={()=>void load()}>{busy?"Loading…":report?"Refresh readiness":"View readiness report"}</button>{report&&<button type="button" className="admin-secondary-button" onClick={download}>Download JSON</button>}</div>
    {error&&<p className="admin-error" role="alert">{error}</p>}
    {report&&<>
      <p className="audit-note">Content audit: {report.checked_at?new Date(report.checked_at).toLocaleString():"Not checked"}. {report.limitations}</p>
      <div className="audit-summary">{Object.entries(report.summary).map(([status,total])=><div className="audit-stat" key={status}><small>{status.replaceAll("_"," ")}</small><strong>{total}</strong></div>)}</div>
      <p>{Object.entries(report.policies).map(([name,url])=><a key={name} href={url} target="_blank" rel="noreferrer">{name} policy · </a>)}</p>
      {report.website_checks.length>0&&<details><summary>Website policy checklist ({report.website_checks.length} manual checks)</summary>{[...new Set(report.website_checks.map(c=>c.group))].map(group=><details key={group}><summary>{group}</summary><ul>{report.website_checks.filter(c=>c.group===group).map(c=><li key={c.label}>{c.label} — Not verified</li>)}</ul></details>)}</details>}
      <div className="audit-filters"><select aria-label="Readiness priority" value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}}><option value="all">All posts</option><option value="high">High priority findings</option>{Object.keys(report.summary).map(s=><option value={s} key={s}>{s.replaceAll("_"," ")}</option>)}</select></div>
      {rows.slice(page*15,(page+1)*15).map(row=><details className="staff-audit-row" key={row.post_id}><summary>{row.title||row.slug} · #{row.post_id} · {row.status.replaceAll("_"," ")}</summary><ul>{row.findings.map((f,i)=><li key={i}>{f.priority}: {f.issue}</li>)}</ul><p>Manual originality, accuracy, translation and policy review remains required.</p></details>)}
      <div className="audit-pagination"><button className="admin-secondary-button" disabled={page===0} onClick={()=>setPage(p=>p-1)}>Previous</button><small>{rows.length} posts</small><button className="admin-secondary-button" disabled={(page+1)*15>=rows.length} onClick={()=>setPage(p=>p+1)}>Next</button></div>
    </>}
  </section>;
}
