"use client";

import { ModalCloseButton } from "./ModalCloseButton";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ConfirmDialog, HistoryIcon, EyeIcon, SearchIcon, Select } from "shivanya-ui";
import { adminFetch } from "../../app/admin/admin-utils";
import { API_URL } from "../portal/category/CategoryGrid";
import { formatAuthorName } from "../../lib/format-author-name";

type Entry = {id:number;content_version:string;version_number?:number;author_label?:string;publisher_label?:string|null;actor_label?:string;created_at?:string;published_at?:string|null;is_published?:boolean;action?:string;payload?:Record<string,unknown>};

export function RevisionHistory({endpoint,previewHref,adminPost=false,onRestore}:{endpoint:string;previewHref:(id:number)=>string;adminPost?:boolean;onRestore?:()=>void}) {
  const [open,setOpen]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const node=dialog.current;if(open&&node&&!node.open)node.showModal();return()=>{if(node?.open)node.close();};},[open]);
  const [rows,setRows]=useState<Entry[]>([]);
  const [query,setQuery]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [left,setLeft]=useState("");
  const [right,setRight]=useState("");
  const [restore,setRestore]=useState<Entry|null>(null);
  async function load(){
    setOpen(true);setBusy(true);setError("");setRows([]);setLeft("");setRight("");setQuery("");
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
  const close=()=>{if(restore){setRestore(null);return;}if(!busy)setOpen(false);};
  const versionOptions=[{value:"",label:"Select version"},...rows.map(row=>({value:String(row.id),label:"v"+row.content_version+" · #"+(row.version_number??row.id)}))];
  return <><button className="portal-preview-button" type="button" onClick={()=>void load()}><HistoryIcon size={16} decorative/>Version History</button>
    {open&&<dialog ref={dialog} className="revision-history-panel" aria-labelledby="revision-history-title" onCancel={event=>{event.preventDefault();close();}} onClick={event=>{if(event.target===event.currentTarget)close();}}>
      <header className="revision-history-header"><div><span className="admin-eyebrow">SHIVANYAMS CONTENT MANAGEMENT</span><h2 id="revision-history-title">Version History</h2></div><ModalCloseButton label="Close version history" onClick={close}/></header>
      <div className="revision-history-body">
        <div className="revision-history-search"><SearchIcon size={16} decorative/><input aria-label="Filter version history" placeholder="Filter by version, author or action" value={query} onChange={event=>setQuery(event.target.value)}/></div>
        {busy&&<p role="status">Loading history…</p>}{error&&<p role="alert">{error}</p>}
        <div className="revision-history-list">{filtered.map(row=><article className="revision-history-row" key={row.id}>
          <div className="revision-history-meta"><div className="revision-history-version"><strong>v{row.content_version}</strong><span className="revision-history-status" data-published={!!row.is_published}>{row.is_published?"Published":row.action?row.action.replaceAll("_"," "):row.published_at?"Previously published":"Saved revision"}</span></div><small>{formatAuthorName(row.author_label??row.actor_label)}{row.publisher_label?" · Published by "+formatAuthorName(row.publisher_label):""}</small><small>{row.created_at?new Date(row.created_at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"}):""}</small></div>
          <div className="revision-history-actions"><Link className="portal-preview-button" href={previewHref(row.id)} onClick={()=>setOpen(false)}><EyeIcon size={15} decorative/>Preview</Link>{adminPost&&!row.is_published&&<button className="portal-preview-button" type="button" disabled={busy} onClick={()=>setRestore(row)}><HistoryIcon size={15} decorative/>Restore</button>}</div>
        </article>)}</div>
        {!busy&&!filtered.length&&<p>No saved history found.</p>}
        {adminPost&&rows.length>1&&<>
          <section className="revision-history-comparison revision-history-compare-sticky">
            <h3>Compare saved versions</h3>
            <div className="revision-history-compare">{[left,right].map((value,index)=><Select key={index} aria-label={index?"Second version":"First version"} fullWidth size="sm" value={value} onChange={event=>(index?setRight:setLeft)(event.target.value)} options={versionOptions}/>)}</div>
            <p>{a&&b?fields.length+" changed fields · Open a field to inspect its values.":"Select two versions to compare."}</p>
          </section>
          {a&&b&&<section className="revision-history-comparison revision-history-diffs post-import-review" key={left+":"+right}>
            {fields.length?fields.map(field=>{
              const label=field.replace(/_/g," ").replace(/^./,char=>char.toUpperCase());
              const kind=!(field in a)?"added":!(field in b)?"removed":"modified";
              const value=(item:unknown)=>item===null||item===undefined||item===""?"—":typeof item==="string"?item:JSON.stringify(item,null,2);
              return <details key={field} className="post-import-review-section">
                <summary>{label} (1)</summary>
                <div className="post-import-review-change">
                  <strong>{label} · <span data-kind={kind}>{kind}</span></strong>
                  <div className="post-import-review-values">
                    <div className="revision-before"><small>Existing value</small><pre>{value(a[field])}</pre></div>
                    <div className="revision-after"><small>Updated value</small><pre>{value(b[field])}</pre></div>
                  </div>
                </div>
              </details>;
            }):<p>No differences.</p>}
          </section>}
        </>}
      </div>
      <footer className="revision-history-footer"><span>{rows.length} saved entries</span><button type="button" className="admin-secondary-button" disabled={busy} onClick={close}>Close</button></footer>
      <ConfirmDialog open={restore!==null} title="Restore saved version?" message="Create a new private administrator revision using this saved content. The live post remains unchanged. Review the restored content before publishing." confirmText="Restore Draft" cancelText="Cancel" loading={busy} onCancel={()=>setRestore(null)} onConfirm={()=>void restoreVersion()}/>
    </dialog>}</>;
}
