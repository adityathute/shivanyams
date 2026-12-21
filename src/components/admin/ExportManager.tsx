"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from "react";
import { DownloadIcon, Select } from "shivanya-ui";
import { adminFetch } from "../../app/admin/admin-utils";
import { API_URL } from "../portal/category/CategoryGrid";
import { ModalCloseButton } from "./ModalCloseButton";
import "./export-manager.css";

const categories = [["jobs","Jobs"],["schemes","Schemes"],["exams","Examination"],["admit-cards","Admit Cards"],["results","Results"],["guides","Guides"],["videos","Videos"],["tools","Tools"]];
type Plan = { token: string; total: number; parts: number; part_size: number };
type Ready = { part: number; blob: Blob };

export type ExportManagerHandle = { open: () => void };

export function ExportManagerButton({staff = false, allowedCategories, ref}: {staff?: boolean; allowedCategories?: string[]; ref?: Ref<ExportManagerHandle>} = {}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const controller = useRef<AbortController | null>(null);
  const [scope,setScope] = useState(staff ? "mine" : "all");
  const [category,setCategory] = useState("all");
  const [status,setStatus] = useState("published");
  const [size,setSize] = useState("100");
  const [plan,setPlan] = useState<Plan | null>(null);
  const [ready,setReady] = useState<Ready | null>(null);
  const [saved,setSaved] = useState(0);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [received,setReceived] = useState(0);
  const endpoint = API_URL + (staff ? "/staff/posts/export-manager/" : "/admin/post-export-manager/");
  useEffect(() => () => controller.current?.abort(), []);

  function reset() {
    controller.current?.abort();
    controller.current = null;
    setPlan(null); setReady(null); setSaved(0); setBusy(false); setError(""); setReceived(0);
  }
  function open() { if (dialog.current?.open) return; reset(); setCategory("all"); dialog.current?.showModal(); }
  useImperativeHandle(ref, () => ({open}));
  function close() { reset(); dialog.current?.close(); }
  async function request(body: object, signal: AbortSignal) {
    const response = await adminFetch(endpoint, {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal});
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(typeof data.detail === "string" ? data.detail : "Export failed (" + response.status + ").");
    }
    return response;
  }
  async function preparePart(current: Plan, part: number, signal: AbortSignal) {
    setReceived(0);
    const response = await request({action:"part",token:current.token,part},signal);
    if (!response.headers.get("content-type")?.includes("application/zip")) throw new Error("Expected a ZIP archive.");
    const reader = response.body?.getReader();
    if (!reader) {
      const blob = await response.blob();
      if (!signal.aborted) {setReceived(blob.size);setReady({part,blob});}
      return;
    }
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let bytes = 0;
    try {
      while (true) {
        const {done,value} = await reader.read();
        if (done) break;
        if (value) { chunks.push(new Uint8Array(value)); bytes += value.byteLength; if (!signal.aborted) setReceived(bytes); }
      }
    } finally { reader.releaseLock(); }
    if (!signal.aborted) setReady({part,blob:new Blob(chunks,{type:"application/zip"})});
  }
  async function run(current?: Plan, part = 1) {
    if (controller.current) return;
    const active = new AbortController();
    controller.current = active; setBusy(true); setError(""); setReady(null); setReceived(0);
    try {
      let next = current;
      if (!next) {
        const response = await request({action:"plan",scope,category,status:staff&&scope==="accessible"?"published":status,part_size:Number(size)},active.signal);
        next = await response.json() as Plan;
        if (active.signal.aborted) return;
        if (!next.token || !Number.isInteger(next.total) || next.total < 1 || next.total > 10000 || next.part_size !== Number(size) || next.parts !== Math.ceil(next.total/next.part_size)) throw new Error("Invalid export plan.");
        setPlan(next);
      }
      await preparePart(next,part,active.signal);
    } catch (err) {
      if (!active.signal.aborted) setError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      if (controller.current === active) { controller.current = null; setBusy(false); }
    }
  }
  function savePart() {
    if (!ready || !plan || busy) return;
    const url = URL.createObjectURL(ready.blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "shivanyams-posts-part-" + String(ready.part).padStart(3,"0") + ".zip";
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    setSaved(ready.part); setReady(null);
  }
  const processed = plan ? Math.min((ready?.part ?? saved)*plan.part_size,plan.total) : 0;
  const complete = Boolean(plan && saved===plan.parts);
  const validCategory = category==="all" || !staff || allowedCategories?.includes(category);
  return <>
    <button type="button" className="admin-secondary-button admin-export-manager-trigger" onClick={open}><DownloadIcon size={16}/><span>Export Manager</span></button>
    <dialog ref={dialog} className="admin-analytics-modal admin-export-manager-dialog" aria-labelledby={titleId} onCancel={event=>{event.preventDefault();close();}}>
      <header className="admin-analytics-header"><div><h2 id={titleId}>Export Manager</h2><p>Download up to 10,000 posts as JSON ZIP archives.</p></div><ModalCloseButton onClick={close}/></header>
      <div className="admin-export-manager-body">
        <div className="admin-export-manager-fields">
          <Select label="Export scope" fullWidth value={scope} disabled={busy||!!plan} options={staff?[{value:"mine",label:"My posts"},{value:"accessible",label:"Permitted published posts"}]:[{value:"all",label:"All website posts"},{value:"mine",label:"My posts"}]} onChange={e=>{setScope(e.target.value);if(staff&&e.target.value==="accessible")setStatus("published");}}/>
          <Select label="Category" fullWidth value={category} disabled={busy||!!plan} options={[{value:"all",label:staff?"All permitted categories":"All categories"},...categories.filter(([value])=>!staff||allowedCategories?.includes(value)).map(([value,label])=>({value,label}))]} onChange={e=>setCategory(e.target.value)}/>
          <Select label="Status" fullWidth value={status} disabled={busy||!!plan||(staff&&scope==="accessible")} options={[{value:"published",label:"Published"},{value:"all",label:"All permitted statuses"}]} onChange={e=>setStatus(e.target.value)}/>
          <Select label="Posts per ZIP" fullWidth value={size} disabled={busy||!!plan} options={[{value:"100",label:"100 (import-friendly count)"},{value:"250",label:"250"},{value:"500",label:"500"}]} onChange={e=>setSize(e.target.value)}/>
        </div>
        <p className="admin-export-manager-note">{staff?"Assigned active categories only. Other contributors’ unpublished revisions and private submissions are excluded.":"Exports latest saved content, including pending revisions where present."} Keep this window open. Download each ready part before preparing the next. Import ZIP limits remain unchanged.</p>
        {plan&&<div className="admin-export-manager-progress" role="status"><div><strong>{processed.toLocaleString()} / {plan.total.toLocaleString()} posts prepared</strong><span>{Math.floor(processed/plan.total*100)}%</span></div><progress aria-label="Posts prepared" value={processed} max={plan.total}/><small>{saved} / {plan.parts} parts sent to browser download{complete?" · Complete":""}</small></div>}
        {busy&&<p role="status" className="admin-export-manager-note">{plan?"Preparing part "+(saved+1)+" of "+plan.parts+"…":"Checking export scope…"} {received>0&&((received/1024).toFixed(0)+" KB received")}</p>}
        {ready&&<div className="admin-export-manager-ready"><div><strong>Part {ready.part} of {plan?.parts} ready</strong><small>{(ready.blob.size/1024/1024).toFixed(2)} MB · ZIP archive</small></div><button type="button" className="admin-primary-button" onClick={savePart}><DownloadIcon size={16}/>Download ZIP</button></div>}
        {error&&<p className="admin-error" role="alert">{error}</p>}
      </div>
      <footer className="admin-export-manager-footer">
        <button type="button" className="admin-secondary-button" onClick={plan||busy?reset:close}>{busy?"Cancel export":plan?"New export":"Close"}</button>
        {!plan&&!busy&&<button type="button" className="admin-primary-button" disabled={!validCategory} onClick={()=>void run()}>Start export</button>}
        {plan&&!busy&&!ready&&!complete&&<button type="button" className="admin-primary-button" onClick={()=>void run(plan,saved+1)}>{error?"Retry part":"Prepare next part"}</button>}
        {complete&&<button type="button" className="admin-primary-button" onClick={close}>Done</button>}
      </footer>
    </dialog>
  </>;
}
