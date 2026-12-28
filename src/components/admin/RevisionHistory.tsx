"use client";

import { ModalCloseButton } from "./ModalCloseButton";
import { useState } from "react";
import Link from "next/link";
import { ConfirmDialog, HistoryIcon } from "shivanya-ui";
import { adminFetch } from "../../app/admin/admin-utils";
import { API_URL } from "../portal/category/CategoryGrid";
import { formatAuthorName } from "../../lib/format-author-name";

type Entry = {id:number;content_version:string;version_number?:number;author_label?:string;publisher_label?:string|null;actor_label?:string;created_at?:string;published_at?:string|null;is_published?:boolean;action?:string;payload?:Record<string,unknown>};

export function RevisionHistory({endpoint,previewHref,adminPost=false,onRestore}:{endpoint:string;previewHref:(id:number)=>string;adminPost?:boolean;onRestore?:()=>void}) {
  const [open,setOpen]=useState(false);
  const [rows,setRows]=useState<Entry[]>([]);
  const [query,setQuery]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [left,setLeft]=useState("");
  const [right,setRight]=useState("");
  const [restore,setRestore]=useState<Entry|null>(null);
  async function load(){
    setOpen(true);setBusy(true);setError("");
    try {
      const response=await adminFetch(API_URL+endpoint,{cache:"no-store"});
      if(!response.ok)throw new Error("Unable to load version history.");
      const data=await response.json();
      setRows(Array.isArray(data)?data:data.events??[]);
    }catch(e){setError(e instanceof Error?e.message:"Unable to load history.");}
    finally{setBusy(false);}
  }
  async function restoreVersion(){
    if(!restore||busy)return;
    setBusy(true);setError("");
    try{
      const latest=Math.max(...rows.map(row=>row.version_number??0));
      const response=await adminFetch(API_URL+endpoint+restore.id+"/restore/",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({expected_version_number:latest})});
      if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(typeof data.detail==="string"?data.detail:"Unable to restore revision.");}
      setRestore(null);setOpen(false);onRestore?.();
    }catch(e){setError(e instanceof Error?e.message:"Restore failed.");setRestore(null);}
    finally{setBusy(false);}
  }
  const filtered=rows.filter(row=>[row.content_version,row.author_label,row.actor_label,row.publisher_label,row.action,row.is_published?"Published":"Saved"].join(" ").toLowerCase().includes(query.toLowerCase()));
  const a=rows.find(row=>String(row.id)===left)?.payload;
  const b=rows.find(row=>String(row.id)===right)?.payload;
  const fields=a&&b?[...new Set([...Object.keys(a),...Object.keys(b)])].filter(key=>JSON.stringify(a[key])!==JSON.stringify(b[key])):[];
  return <><button className="portal-preview-button" type="button" onClick={()=>void load()}><HistoryIcon size={16} decorative/>Version History</button>
    {open&&<div className="revision-history-overlay" role="presentation"><section className="revision-history-panel" role="dialog" aria-modal="true" aria-label="Version history">
      <header className="revision-history-header"><h2>Version History</h2><ModalCloseButton onClick={()=>setOpen(false)}/></header>
      <input aria-label="Filter version history" placeholder="Filter by version, author or action" value={query} onChange={event=>setQuery(event.target.value)}/>
      {busy&&<p role="status">Loading history…</p>}{error&&<p role="alert">{error}</p>}
      {filtered.map(row=><div className="revision-history-row" key={row.id}><div><strong>v{row.content_version} · {row.is_published?"Published":row.action?row.action.replaceAll("_"," "):row.published_at?"Previously published":"Saved revision"}</strong><small>{formatAuthorName(row.author_label??row.actor_label)}{row.publisher_label?" · Published by "+formatAuthorName(row.publisher_label):""}</small><small>{row.created_at?new Date(row.created_at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"}):""}</small></div><Link className="portal-preview-button" href={previewHref(row.id)} onClick={()=>setOpen(false)}>Preview</Link>{adminPost&&!row.is_published&&<button className="portal-preview-button" type="button" disabled={busy} onClick={()=>setRestore(row)}>Restore</button>}</div>)}
      {!busy&&!filtered.length&&<p>No saved history found.</p>}
      {adminPost&&rows.length>1&&<div><h3>Compare saved versions</h3><div className="revision-history-compare">{[left,right].map((value,index)=><select key={index} aria-label={index?"Second version":"First version"} value={value} onChange={event=>(index?setRight:setLeft)(event.target.value)}><option value="">Select version</option>{rows.map(row=><option key={row.id} value={row.id}>v{row.content_version} · #{row.version_number}</option>)}</select>)}</div>{a&&b&&(fields.length?fields.map(field=><div key={field}><strong>{field.replaceAll("_"," ")}</strong><div className="revision-history-compare"><pre>{JSON.stringify(a[field],null,2)??"Not present"}</pre><pre>{JSON.stringify(b[field],null,2)??"Not present"}</pre></div></div>):<p>No differences.</p>)}</div>}
    </section></div>}
    <ConfirmDialog open={restore!==null} title="Restore saved version?" message="Create a new private administrator revision using this saved content. The live post remains unchanged. Review the restored content before publishing." confirmText="Restore Draft" cancelText="Cancel" loading={busy} onCancel={()=>setRestore(null)} onConfirm={()=>void restoreVersion()}/></>;
}
