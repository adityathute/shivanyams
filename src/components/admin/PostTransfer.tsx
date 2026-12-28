/* File Location: shivanyams/src/components/admin/PostTransfer.tsx
 * Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
 * Repository Commit: d3149e291f9f94b812dc6150f79d3bd991adfeb5
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared admin import/export; SDK Select, FileUpload, Button, Alert and icons reused; native dialog retained for focus/inert behavior. Duplicate-match results and explicit review confirmation added. Scoped import/export toolbar typography and icon spacing; SDK import variant and existing export behavior retained. Runtime pending.
 */
"use client";

import { postExportFilename } from "../../lib/post-export-filename";

import { ModalCloseButton } from "./ModalCloseButton";
import { RefreshGlyph } from "./RefreshGlyph";
import { useProgressMotion } from "@/app/admin/use-progress-motion";
import "./export-manager.css";
import "./import-progress.css";

import { useEffect, useRef, useState } from "react";
import "../../styles/legacy/app/admin/admin.css";
import { useRouter } from "next/navigation";
import { Alert, Button, Select, FileUpload, DownloadIcon, UploadIcon, CheckCircleIcon, ShieldCheckIcon, ArrowRightIcon } from "shivanya-ui";
import { API_URL } from "../portal/category/CategoryGrid";
import { adminFetch } from "../../app/admin/admin-utils";

const categories = [["jobs", "Jobs"], ["schemes", "Schemes"], ["exams", "Exams"], ["admit-cards", "Admit Cards"], ["results", "Results"], ["guides", "Guides"], ["videos", "Videos"], ["tools", "Tools"]];
const base = API_URL + "/admin/post-transfer/";

type ReviewChange = { path: (string | number)[]; before: unknown; after: unknown; kind: "added" | "modified" | "removed" };
type ImportRow = { title: string; slug: string; category: string; action?: string; matches?: DuplicateMatch[]; changes?: ReviewChange[] };

function reviewLabel(path: (string | number)[]) {
  return path.map(part => typeof part === "number" ? `Row ${part + 1}` : part.replace(/_/g, " ").replace(/^./, char => char.toUpperCase())).join(" / ");
}

function reviewValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

function ReviewChanges({ row, index, total, onSelect, busy }: { row: ImportRow; index:number; total:number; onSelect:(index:number)=>void; busy:boolean }) {
  const [language, setLanguage] = useState("all");
  const [kindFilter,setKindFilter]=useState<ReviewChange["kind"]|null>(null);
  const changes=row.changes||[];
  const localized=changes.filter(change=>{
    const suffix=change.path.map(part=>String(part).match(/_(en|mr|hi)$/)?.[1]).filter(Boolean).pop();
    return language==="all"||!suffix||suffix===language;
  });
  const visible=localized.filter(change=>kindFilter===null||change.kind===kindFilter);
  const counts=(["added","modified","removed"] as const).map(kind=>({kind,count:localized.filter(change=>change.kind===kind).length}));
  return <section className="post-import-review post-import-review-panel" aria-label="Review changes">
    <div className="post-import-review-heading"><h3><ShieldCheckIcon size={17}/> Review changes</h3><small>{index+1} / {total}</small></div>
    <h4 className="post-import-selected-title">{row.title}</h4>
    {row.action==="update"&&row.changes!==undefined&&<div className="post-import-review-toolbar">
      <div className="post-import-review-counts" role="group" aria-label="Filter changes by type">
        {counts.map(({kind,count})=><button key={kind} type="button" data-kind={kind} aria-pressed={kindFilter===kind} disabled={busy} title={kindFilter===kind?"Show all change types":"Show only "+kind+" changes"} onClick={()=>setKindFilter(current=>current===kind?null:kind)}>{count} {kind}</button>)}
      </div>
      <div className="post-import-review-language"><Select aria-label="Language" value={language} fullWidth size="sm" disabled={busy} options={[{value:"all",label:"All languages"},{value:"en",label:"English"},{value:"mr",label:"Marathi"},{value:"hi",label:"Hindi"}]} onChange={event => setLanguage(event.target.value)} /></div>
    </div>}
    {row.action!=="update"?<p className="post-import-review-message">{row.action==="replace"?"Review the selected private draft replacement before importing.":"New draft — no existing values to compare."}</p>:[row].map(row => {
      const groups = new Map<string, ReviewChange[]>();
      for (const change of visible) {
        const section = String(change.path[0]);
        groups.set(section, [...(groups.get(section) || []), change]);
      }
      return <article key={row.category + "/" + row.slug} className="post-import-review-post">
        {row.changes === undefined ? <p>Change preview unavailable. Check that the API is updated.</p> : !changes.length ? <p>No changes found.</p> : <>
          {changes.some(change => change.kind === "removed") && <Alert color="warning" title="Existing information will be removed">Review the removed values before confirming.</Alert>}
          {!visible.length && <p className="post-import-review-message" role="status">{kindFilter?"No "+kindFilter+" changes for the selected language.":"No changes for this language."}</p>}
          {Array.from(groups, ([section, items]) => <details key={section} className="post-import-review-section">
            <summary>{reviewLabel([section])} ({items.length})</summary>
            {items.map(change => <div key={JSON.stringify(change.path)} className="post-import-review-change">
              <strong>{reviewLabel(change.path)} · <span data-kind={change.kind}>{change.kind}</span></strong>
              <div className="post-import-review-values">
                <div><small>Existing value</small><pre>{reviewValue(change.before)}</pre></div>
                <div><small>Updated value</small><pre>{reviewValue(change.after)}</pre></div>
              </div>
            </div>)}
          </details>)}
        </>}
      </article>;
    })}
    {total>1&&<div className="post-import-page"><button type="button" className="admin-secondary-button" disabled={busy||index===0} onClick={()=>onSelect(index-1)}>Previous post</button><button type="button" className="admin-secondary-button" disabled={busy||index>=total-1} onClick={()=>onSelect(index+1)}>Next post</button></div>}
  </section>;
}


function ReviewConfirmation({checked,disabled,onChange,title,description}:{checked:boolean;disabled:boolean;onChange:(checked:boolean)=>void;title:string;description:string}){
  return <label className="post-import-confirm-card" data-checked={checked} data-disabled={disabled}>
    <input type="checkbox" checked={checked} disabled={disabled} onChange={event=>onChange(event.target.checked)}/>
    <span className="post-import-confirm-copy"><strong>{title}</strong><small>{description}</small></span>
    <ShieldCheckIcon size={20} aria-hidden="true"/>
  </label>;
}

function ImportReview({rows,completed,staff,reviewOpen,busy,error}:{rows:ImportRow[];completed:boolean;staff:boolean;reviewOpen:boolean;busy:boolean;error:string}){
  const [page,setPage]=useState(0);
  const [selected,setSelected]=useState(0);
  const [expanded,setExpanded]=useState(false);
  const changed=rows.filter(row=>row.action!=="unchanged");
  const unchanged=rows.filter(row=>row.action==="unchanged");
  const [skippedPage,setSkippedPage]=useState(0);
  const [showSkipped,setShowSkipped]=useState(false);
  const skipPage=Math.min(skippedPage,Math.max(0,Math.ceil(unchanged.length/5)-1));
  const current=Math.min(page,Math.max(0,Math.ceil(changed.length/5)-1));
  const index=Math.min(selected,Math.max(0,changed.length-1));
  const active=changed[index];
  const select=(i:number)=>{setSelected(i);setPage(Math.floor(i/5));};
  const counts=[{label:"New posts",kind:"new",value:rows.filter(row=>row.action==="create").length},{label:"Updates",kind:"update",value:rows.filter(row=>row.action==="update"||row.action==="replace").length},{label:"Unchanged",kind:"unchanged",value:unchanged.length},{label:"Errors",kind:"error",value:error?"—":0}] as const;
  const open=reviewOpen||completed||expanded;
  // Allow collapsing after Review Import is opened, without losing review state.
  const [collapsed,setCollapsed]=useState(false);
  return <>
    <section className="post-import-summary" aria-label={completed?"Import summary":"Validation summary"}>
      <div className="post-import-summary-head">
        <div className="post-import-review-heading"><h3><CheckCircleIcon size={17}/>{completed?"Import summary":"Validation summary"}</h3><small>{rows.length.toLocaleString("en-IN")} posts</small></div>
        <div className="post-import-summary-counts">{counts.map(metric=><div key={metric.kind} data-kind={metric.kind}><small><span className="post-import-metric-symbol" aria-hidden="true">{metric.kind==="new"?"+":metric.kind==="update"?"↻":metric.kind==="unchanged"?"=":"!"}</span>{metric.label}</small><strong>{typeof metric.value==="number"?metric.value.toLocaleString("en-IN"):metric.value}</strong></div>)}</div>
      </div>
      {!changed.length&&<div className="post-import-no-changes"><CheckCircleIcon size={24}/><div><strong>Everything is up to date</strong><small>All {unchanged.length.toLocaleString("en-IN")} posts match their saved content. Nothing to import.</small></div></div>}
      {changed.length>0&&<button type="button" className="post-import-list-toggle" aria-expanded={open&&!collapsed} onClick={()=>{if(open){setCollapsed(!collapsed);}else{setExpanded(true);setCollapsed(false);}}}><span>{completed?"Imported":"Review"} {changed.length.toLocaleString("en-IN")} {completed?"posts":"changed posts"}</span><span className="post-import-chevron" aria-hidden="true"/></button>}
      {changed.length>0&&open&&!collapsed&&<div className="post-import-list-body">
        <ol className="post-import-result-list" start={current*5+1}>{changed.slice(current*5,(current+1)*5).map((row,i)=>{
          const n=current*5+i;
          const action=row.action==="update"?"Update":row.action==="replace"?"Replace":row.action==="create"?"New":row.action||"Post";
          const content=<><span className="post-import-row-number">{String(n+1).padStart(2,"0")}</span><span className="post-import-row-copy"><strong>{row.title}</strong><small>{categories.find(([value])=>value===row.category)?.[1]||row.category}</small></span><span className="post-import-row-action" data-kind={row.action}>{action}</span><ArrowRightIcon size={14} aria-hidden="true"/></>;
          return <li key={row.category+"/"+row.slug}>{completed&&!staff?<a className="post-import-result-card" href={`/admin/edit-post/${encodeURIComponent(row.category)}/${encodeURIComponent(row.slug)}`}>{content}</a>:<button type="button" className="post-import-result-card" disabled={busy} aria-pressed={index===n} onClick={()=>select(n)}>{content}</button>}</li>;
        })}</ol>
        {changed.length>5&&<div className="post-import-page"><button type="button" className="admin-secondary-button" disabled={busy||current===0} onClick={()=>setPage(current-1)}>Previous</button><small>{current*5+1}–{Math.min(current*5+5,changed.length)} of {changed.length}</small><button type="button" className="admin-secondary-button" disabled={busy||(current+1)*5>=changed.length} onClick={()=>setPage(current+1)}>Next</button></div>}
      </div>}
      {unchanged.length>0&&<><button type="button" className="post-import-list-toggle post-import-skipped-toggle" aria-expanded={showSkipped} onClick={()=>setShowSkipped(value=>!value)}><span>{unchanged.length.toLocaleString("en-IN")} unchanged posts · automatically skipped</span><span className="post-import-chevron" aria-hidden="true"/></button>
      {showSkipped&&<div className="post-import-list-body"><ol className="post-import-result-list" start={skipPage*5+1}>{unchanged.slice(skipPage*5,(skipPage+1)*5).map((row,i)=><li key={row.category+"/"+row.slug}><div className="post-import-skipped-row"><span className="post-import-row-number">{String(skipPage*5+i+1).padStart(2,"0")}</span><span className="post-import-row-copy"><strong>{row.title}</strong><small>{categories.find(([value])=>value===row.category)?.[1]||row.category}</small></span><span className="post-import-row-action" data-kind="unchanged">Unchanged</span></div></li>)}</ol>
      {unchanged.length>5&&<div className="post-import-page"><button type="button" className="admin-secondary-button" disabled={skipPage===0} onClick={()=>setSkippedPage(skipPage-1)}>Previous</button><small>{skipPage*5+1}–{Math.min(skipPage*5+5,unchanged.length)} of {unchanged.length}</small><button type="button" className="admin-secondary-button" disabled={(skipPage+1)*5>=unchanged.length} onClick={()=>setSkippedPage(skipPage+1)}>Next</button></div>}</div>}</>}
    </section>
    {reviewOpen&&!completed&&active&&<ReviewChanges key={active.category+"/"+active.slug} row={active} index={index} total={changed.length} onSelect={select} busy={busy}/>}
  </>;
}

type DuplicateMatch = { title: string; slug: string; category: string; status: string; reasons: string[] };

class TransferError extends Error {
  constructor(message: string, readonly matches: DuplicateMatch[] = []) { super(message); }
}

function DuplicateMatches({ matches }: { matches: DuplicateMatch[] }) {
  const grouped = new Map<string, DuplicateMatch>();
  for (const match of matches) {
    const key = JSON.stringify([match.category, match.slug]);
    const previous = grouped.get(key);
    grouped.set(key, {
      ...match,
      reasons: [...new Set([...(previous?.reasons || []), ...match.reasons])],
    });
  }
  return <ul>{Array.from(grouped, ([key, match]) => <li key={key}>
    <a href={`/admin/edit-post/${encodeURIComponent(match.category)}/${encodeURIComponent(match.slug)}`} target="_blank" rel="noopener noreferrer"><strong>{match.title}</strong></a>
    <div>{match.category} / {match.slug} · {match.status}</div>
    <small>{match.reasons.join(" · ")}</small>
  </li>)}</ul>;
}

async function requestJson(path: string, init?: RequestInit) {
  const response = await adminFetch(base + path, init);
  const data = await response.json();
  if (!response.ok) {
    const { matches, ...errors } = data;
    const message = matches ? Object.values(errors).flat().join(" ") : JSON.stringify(data, null, 2);
    throw new TransferError(message, Array.isArray(matches) ? matches : []);
  }
  return data;
}

function download(name: string, content: unknown, type = "application/json") {
  const blob = new Blob([typeof content === "string" ? content : JSON.stringify(content, null, 2)], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

type ImportProgress = {phase:"reading"|"sending"|"processing"|"finalizing"|"complete";processed:number;total:number|null};
function validProgress(value:unknown):value is ImportProgress {
  if(!value||typeof value!=="object")return false;
  const p=value as ImportProgress;
  return ["reading","processing","finalizing"].includes(p.phase)&&Number.isSafeInteger(p.processed)&&p.processed>=0&&(p.total===null||Number.isSafeInteger(p.total)&&p.total>=p.processed);
}
function ImportProgressPanel({progress,busy,action,error,completed}:{progress:ImportProgress|null;busy:boolean;action:"validate"|"import";error:string;completed:boolean}){
  const posts=progress&&progress.phase!=="reading"&&progress.phase!=="sending"?progress:null;
  const target=progress?.phase==="complete"?100:progress?.phase==="finalizing"?99:progress?.total?(progress.phase==="reading"||progress.phase==="sending")?20*progress.processed/progress.total:20+79*progress.processed/progress.total:null;
  const shown=useProgressMotion(target,!busy);
  const count=useProgressMotion(posts?.processed??null,!busy);
  const done=posts&&count!==null?Math.min(posts.processed,Math.floor(count)):null;
  const ready=progress?.phase==="complete"&&!error;
  const fmt=(n:number|null|undefined,d=0)=>n==null?"—":n.toLocaleString("en-IN",{minimumFractionDigits:d,maximumFractionDigits:d});
  const heading=error?"Action failed":ready?completed?"Import completed":"Validation completed":busy?action==="import"?"Importing drafts…":"Validating posts…":"Ready to validate";
  const activity=error?"Review the error and validate again.":ready?completed?"Drafts saved successfully.":"Review results before importing.":progress?.phase==="finalizing"?action==="import"?"Finalizing transaction…":"Finalizing review and rolling back validation…":progress?.phase==="processing"?action==="import"?"Processing draft changes…":"Checking schemas, content and duplicates…":progress?.phase==="reading"&&progress.total?"Reading files · "+fmt(progress.processed)+" / "+fmt(progress.total):busy?"Sending files / checking archive…":"Select files to begin.";
  return <div className="admin-export-manager-progress post-import-progress" data-ready={ready} data-busy={busy} data-error={!!error}>
    <div className="admin-export-progress-heading"><strong>{busy?<RefreshGlyph size={16} spinning/>:ready?<CheckCircleIcon size={16}/>:<ShieldCheckIcon size={16}/>} {heading}</strong><strong className="admin-export-percent">{target===null?busy?"—%":"0.0%":fmt(shown,1)+"%"}</strong></div>
    <div className="admin-export-track" role="progressbar" aria-label={heading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={target??undefined}>{target===null&&busy?<span className="admin-export-indeterminate"/>:<span className="admin-export-fill" style={{width:(shown??0)+"%"}}/>}</div>
    <div className="admin-export-counts"><div><small>{action==="import"?"Processed":"Validated"}</small><strong>{fmt(done)}</strong></div><div><small>Remaining</small><strong>{fmt(posts?.total!=null&&done!==null?Math.max(0,posts.total-done):null)}</strong></div><div><small>Total posts</small><strong>{fmt(posts?.total)}</strong></div></div>
    <div className="admin-export-activity" data-active={busy} data-ready={ready} title={activity}><span className="admin-export-activity-dot" aria-hidden="true"/><span>{activity}</span></div>
    <span className="admin-export-live-status" role="status">{heading}</span>
  </div>;
}

export function ImportPostButton({ target, initialCategory = "jobs", disabled = false, singleCreate = false, staff = false, staffDraft, allowedCategories, onImported, onImportComplete, autoOpen = false }: { target?: { id: number; category: string }; initialCategory?: string; disabled?: boolean; singleCreate?: boolean; staff?: boolean; staffDraft?: {id:number;revision:number;category:string}; allowedCategories?: string[]; onImported?: (id:number)=>void; onImportComplete?:()=>void; autoOpen?:boolean } = {}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [category, setCategory] = useState(staffDraft?.category || target?.category || initialCategory);
  const selectedCategory=staffDraft?.category || target?.category || (singleCreate ? initialCategory : category);
  const inside=Boolean(target || singleCreate || staffDraft);
  const maxPosts = inside ? 1 : staff ? 100 : 1000;
  const maxBatchBytes = 40 * 1024 * 1024;
  const [files, setFiles] = useState<File[]>([]);
  const defaultMode = target || staffDraft ? "update" : singleCreate || staff ? "create" : "upsert";
  const [mode, setMode] = useState(defaultMode);
  const importMode = target ? "update&target_id=" + encodeURIComponent(String(target.id)) : singleCreate ? "create" : mode;
  const [completed, setCompleted] = useState(false);
  const [validated, setValidated] = useState<ImportRow[] | null>(null);
  const [reviewToken, setReviewToken] = useState("");
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const updates = validated?.filter(row => row.action === "update") || [];
  const actionable=validated?.filter(row=>row.action!=="unchanged")||[];
  const unchangedCount=validated?.filter(row=>row.action==="unchanged").length||0;
  const noChanges=Boolean(validated?.length&&!actionable.length);
  const matches = actionable.flatMap(row => row.matches || []);
  const resetValidation = () => { setValidated(null); setRaw(""); setConfirmed(false); setReviewConfirmed(false); setReviewToken(""); setReviewOpen(false); setProgress(null); setProgressAction("validate"); setCompleted(false); setError(""); setErrorMatches([]); };
  const [errorMatches, setErrorMatches] = useState<DuplicateMatch[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [raw, setRaw] = useState("");
  const zipFile = files.length === 1 && files[0].name.toLowerCase().endsWith(".zip") ? files[0] : null;
  function importBody(content: string): RequestInit {
    if (zipFile) {
      const body = new FormData();
      body.append("archive", zipFile);
      return { method: "POST", body };
    }
    return { method: "POST", headers: { "Content-Type": "application/json" }, body: content };
  }
  const [busy, setBusy] = useState(false);
  const [uploadKey, setUploadKey] = useState(0);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [reviewOpen,setReviewOpen]=useState(false);
  const [progress,setProgress]=useState<ImportProgress|null>(null);
  const [progressAction,setProgressAction]=useState<"validate"|"import">("validate");
  const [elapsed,setElapsed]=useState(0);
  const reviewBlocked=(matches.length>0&&!confirmed)||(updates.length>0&&(!reviewConfirmed||!reviewToken||updates.some(row=>row.changes===undefined)));
  const readyToImport=Boolean(validated&&actionable.length&&reviewOpen&&!reviewBlocked&&!completed&&!busy);
  const running=useRef(false);
  const polling=useRef<AbortController|null>(null);
  useEffect(()=>()=>polling.current?.abort(),[]);
  useEffect(()=>{if(!busy)return;const start=Date.now();const timer=window.setInterval(()=>setElapsed(Math.floor((Date.now()-start)/1000)),250);return()=>window.clearInterval(timer);},[busy]);
  useEffect(()=>{if(autoOpen&&!dialog.current?.open)dialog.current?.showModal();},[autoOpen]);

  async function run(action: "kit" | "validate" | "import") {
    if(running.current)return;
    if(action==="import"&&(!validated||noChanges||!reviewOpen||completed||(matches.length>0&&!confirmed)||(updates.length>0&&(!reviewConfirmed||!reviewToken||updates.some(row=>row.changes===undefined)))))return;
    running.current=true;setBusy(true);setElapsed(0);
    setPendingAction(action);
    if(action!=="kit"){setProgressAction(action);setProgress({phase:"reading",processed:0,total:null});}
    if(action==="validate")setReviewOpen(false);
    const runId=action!=="kit"&&!staffDraft?globalThis.crypto?.randomUUID?.():undefined;
    const poll=new AbortController();polling.current=poll;
    let timer:number|undefined,inFlight=false;
    const endpoint=staff?API_URL+"/staff/submissions/import/":base+"import/";
    const tracked=(init:RequestInit):RequestInit=>{
      setProgress(previous=>({phase:"sending",processed:previous?.processed??0,total:previous?.total??null}));
      if(!runId)return init;
      const headers=new Headers(init.headers);headers.set("X-Import-Run",runId);
      const read=async()=>{if(inFlight||poll.signal.aborted)return;inFlight=true;try{const response=await adminFetch(endpoint+"?progress="+encodeURIComponent(runId),{signal:poll.signal,cache:"no-store"});if(response.ok){const data=(await response.json()).progress;if(!poll.signal.aborted&&validProgress(data))setProgress(previous=>data.phase==="reading"&&previous?.phase==="sending"&&previous.total!==null&&data.total===null?previous:data);}}catch{/* Optional progress; response remains authoritative. */}finally{inFlight=false;}};
      timer=window.setInterval(()=>void read(),300);
      poll.signal.addEventListener("abort",()=>window.clearInterval(timer),{once:true});
      return {...init,headers};
    };
    const finish=(rows:ImportRow[])=>{poll.abort();setProgress({phase:"complete",processed:rows.length,total:rows.length});};
    setError("");
    setErrorMatches([]);
    try {
      if(action==="kit"){
        const response=await adminFetch(API_URL+(staff?"/staff/contract/":"/admin/post-transfer/contract/")+"all/?download=zip");
        if(!response.ok)throw new Error("Unable to download import kit.");
        const url=URL.createObjectURL(await response.blob());
        const anchor=document.createElement("a");anchor.href=url;anchor.download="shivanyams-universal-import-kit.zip";anchor.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
        return;
      }
      if(staff){
        if(!files.length)throw new Error("Choose a file first.");
        let body:RequestInit;
        if(zipFile){if(inside)throw new Error("Choose one JSON file.");body=importBody("");}
        else{
          const docs:unknown[]=[];
          for(const [index,file] of files.entries()){const value=JSON.parse(await file.text());if(inside&&Array.isArray(value))throw new Error("Choose one JSON object.");docs.push(...(Array.isArray(value)?value:[value]));setProgress({phase:"reading",processed:index+1,total:files.length});}
          if (!docs.length || docs.length > maxPosts) throw new Error("Select between 1 and " + maxPosts.toLocaleString("en-IN") + " posts.");
          if(inside&&(docs.length!==1||(docs[0] as {category?:string})?.category!==selectedCategory))throw new Error("Choose one JSON file for the current category.");
          body=staffDraft?{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({revision:staffDraft.revision,action:action==="validate"?"validate_import":"import",document:docs[0]})}:importBody(JSON.stringify(docs.length===1?docs[0]:docs));
        }
        if(action==="validate"&&!staffDraft)body.headers={...body.headers,"X-Validate-Import":"1"};
        const response=await adminFetch(API_URL+(staffDraft?"/staff/submissions/"+staffDraft.id+"/":"/staff/submissions/import/"),tracked(body));
        const data=await response.json();
        if(!response.ok)throw new Error(JSON.stringify(data,null,2));
        const rows=(staffDraft?[data]:data.rows) as (ImportRow&{id:number})[];
        setValidated(rows.map(row=>({...row,action:row.action==="unchanged"?"unchanged":staffDraft?"replace":"create"})));finish(rows);
        if(action==="import"){
          setCompleted(true);
          if(rows.length===1&&rows[0].action!=="unchanged"){dialog.current?.close();if(onImported)onImported(rows[0].id);else if(staffDraft)window.location.reload();else router.push("/staff/editor?submission="+rows[0].id);}
          else {onImportComplete?.();router.refresh();}
        }
        return;
      }
      if (action === "validate") {
        setValidated(null);
        setConfirmed(false);
        setReviewConfirmed(false);
        setReviewToken("");
        if (!files.length) throw new Error("Choose JSON files first.");
        if (zipFile) {
          const result = await requestJson("import/?validate=1&mode=" + importMode, tracked(importBody("")));
          setReviewToken(result.review_token || "");
          setValidated(result.results || [result]);finish(result.results || [result]);
          return;
        }
        const docs: unknown[] = [];
        for (const [index,file] of files.entries()) {
          if (file.size > 2 * 1024 * 1024 || !file.name.toLowerCase().endsWith(".json")) throw new Error("Choose JSON files up to 2 MB each.");
          const parsed = JSON.parse(await file.text());
          docs.push(...(Array.isArray(parsed) ? parsed : [parsed]));
          setProgress({phase:"reading",processed:index+1,total:files.length});
        }
        if ((inside) && (docs.length !== 1 || Array.isArray(docs[0]) || (docs[0] as { category?: string })?.category !== (target?.category || initialCategory))) throw new Error("Choose one JSON file for the current post category.");
        if (!docs.length || docs.length > maxPosts) throw new Error("Select between 1 and " + maxPosts.toLocaleString("en-IN") + " posts.");
        const content = JSON.stringify(docs.length === 1 ? docs[0] : docs);
        if (new Blob([content]).size > maxBatchBytes) throw new Error("Total JSON batch exceeds 40 MiB. Split the files into smaller imports.");
        const result = await requestJson("import/?validate=1&mode=" + importMode, tracked({ method: "POST", headers: { "Content-Type": "application/json" }, body: content }));
        setRaw(content);
        setReviewToken(result.review_token || "");
        setValidated(result.results || [result]);finish(result.results || [result]);
        return;
      }
      if (!validated || (!raw && !zipFile)) throw new Error("Validate the file first.");
      if (updates.length && (!reviewConfirmed || !reviewToken)) throw new Error("Review and confirm the changes first.");
      const result = await requestJson("import/?mode=" + importMode + (confirmed ? "&confirm_duplicates=1" : "") + (reviewToken ? "&review_token=" + encodeURIComponent(reviewToken) : ""), tracked(importBody(raw)));
      const rows = result.results || [result];
      setValidated(rows);finish(rows);
      setCompleted(true);
      setRaw("");
      if (inside && rows.some((row:ImportRow)=>row.action!=="unchanged")) {
        const editorPath = "/admin/edit-post/" + encodeURIComponent(target?.category || result.category) + "/" + encodeURIComponent(result.slug);
        // Reload even on the same slug: the editor holds local draft state that
        // must be reinitialized after the server-side import replaces the draft.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign(editorPath);
      } else router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Post transfer failed.");
      if (err instanceof TransferError) setErrorMatches(err.matches);
      if (action === "import") { setValidated(null); setConfirmed(false); }
    } finally {
      poll.abort();if(timer!==undefined)window.clearInterval(timer);polling.current=null;running.current=false;
      setBusy(false);
      setPendingAction(null);
    }
  }

  function chooseFile(next: File[]) {
    resetValidation();
    if ((inside) && (next.length > 1 || next.some(file => !file.name.toLowerCase().endsWith(".json")))) {
      setFiles([]); setUploadKey(key => key + 1); setError("Choose one JSON file for this post."); return;
    }
    if (next.length > maxPosts || next.reduce((sum, file) => sum + file.size, 0) > maxBatchBytes || (next.some(file => file.name.toLowerCase().endsWith(".zip")) ? next.length !== 1 || next[0].size > 40 * 1024 * 1024 : next.some(file => !file.name.toLowerCase().endsWith(".json") || file.size > 2 * 1024 * 1024))) {
      setFiles([]);
      setUploadKey(key => key + 1);
      setError("Choose one ZIP or up to " + maxPosts.toLocaleString("en-IN") + " JSON files (2 MiB each, 40 MiB total).");
      return;
    }
    setFiles(next);
    if (!next.length) setUploadKey(key => key + 1);
  }

  return <>
    <Button type="button" variant="outline-primary" className="admin-post-import-trigger" disabled={disabled} startIcon={<UploadIcon size={16} />} onClick={() => { setMode(defaultMode); setFiles([]); setUploadKey(key => key + 1); resetValidation(); dialog.current?.showModal(); }}>{inside ? "Import JSON" : "Import Post"}</Button>
    <dialog ref={dialog} className="admin-analytics-modal admin-post-import-dialog" aria-labelledby="import-post-title" onCancel={event => { if (busy) event.preventDefault(); }}>
      <header className="admin-analytics-header">
        <div className="post-import-heading">
          <span className="post-import-heading-icon"><UploadIcon size={22} /></span>
          <div><h2 id="import-post-title">Import Post</h2><p>Validate and import JSON or ZIP files.</p></div>
        </div>
        <ModalCloseButton disabled={busy} onClick={()=>dialog.current?.close()}/>
      </header>
      <div className="post-import-body">
        {staffDraft ? <Alert color="info" title="Update current private draft">Only this saved submission will be updated. Administrator approval is still required.</Alert> : target ? <Alert color="info" title="Update current post">Only this existing post will be updated. Published content remains unchanged until you publish the revision.</Alert> : singleCreate ? <Alert color="info" title="Create draft">Import one JSON file for the selected category to create a draft and open it in the editor.</Alert> : staff ? <Alert color="info" title="Create private drafts">Imported posts require administrator review.</Alert> : null}
        <div className="post-import-select-row post-import-select-row-pair">
        <Select label="Import Mode" value={inside||staff?defaultMode:mode} fullWidth size="md" disabled={busy||inside||staff} options={staffDraft||target?[{value:"update",label:"Update current draft"}]:singleCreate||staff?[{value:"create",label:staff?"Create private drafts":"Create new draft"}]:[{value:"create",label:"Create new posts"},{value:"update",label:"Update existing posts"},{value:"upsert",label:"Create or update"}]} onChange={event => { setMode(event.target.value); resetValidation(); }} />
        <Select label="Schema / Template Category" value={selectedCategory} fullWidth size="md" disabled={busy || inside}
          options={categories.filter(([value])=>!allowedCategories||allowedCategories.includes(value)).map(([value, label]) => ({ value, label }))}
          onChange={event => { setCategory(event.target.value); resetValidation(); }} />
        </div>
        <section className="post-import-resources" aria-label="AI resources">
          <div className="post-import-kit-copy"><h3>Universal import kit</h3><p>8 category schemas, templates and AI review instructions.</p></div>
          <Button type="button" variant="outline" className="post-import-kit-button" disabled={busy} loading={pendingAction==="kit"} startIcon={<DownloadIcon size={16}/>} onClick={()=>void run("kit")}>Download Kit</Button>
        </section>
        <section className="post-import-upload" data-selected={files.length>0} aria-label="Upload JSON">
          <h3>Upload Post File</h3>
          <FileUpload key={uploadKey} className={files.length?"post-import-files-selected":undefined} files={files} accept={inside ? ".json,application/json" : ".json,.zip,application/json,application/zip,application/x-zip-compressed"} multiple={!inside} maxFiles={maxPosts} maxFileSize={(inside ? 2 : 40) * 1024 * 1024} disabled={busy} removable={!busy} onChange={chooseFile} onError={message => { resetValidation(); setFiles([]); setUploadKey(key => key + 1); setError(message); }}>
            {files.length?<><UploadIcon size={15}/><strong>Change files</strong></>:<>
              <span className="post-import-upload-icon"><UploadIcon size={24} /></span>
              <strong>Click to upload or drag and drop</strong>
              <span>{inside ? "One JSON file · maximum 2 MB" : "One ZIP or up to " + maxPosts.toLocaleString("en-IN") + " JSON posts · 2 MiB per JSON · 40 MiB total · mixed categories allowed"}</span>
            </>}
          </FileUpload>
          {!inside && !staff && <p className="post-import-help">Use smaller batches on busy servers. Validate before importing.</p>}
        </section>
        {progress&&<ImportProgressPanel progress={progress} busy={busy&&pendingAction!=="kit"} action={progressAction} error={error} completed={completed}/>}
        {error && <Alert color="danger" title="Unable to complete action"><pre className="post-import-error">{error}</pre>{errorMatches.length > 0 && <DuplicateMatches matches={errorMatches} />}</Alert>}
        {validated&&<ImportReview rows={validated} completed={completed} staff={staff} reviewOpen={reviewOpen} busy={busy} error={error}/>}
        {reviewOpen && !completed && updates.length > 0 && <ReviewConfirmation checked={reviewConfirmed} disabled={busy || !reviewToken || updates.some(row => row.changes === undefined)} onChange={setReviewConfirmed} title="I reviewed the changes" description={`I confirm updating ${updates.length.toLocaleString("en-IN")} changed draft${updates.length===1?"":"s"}.`}/>}
        {reviewOpen && !completed && matches.length > 0 && <Alert color="warning" title="Possible duplicate posts"><DuplicateMatches matches={matches}/><ReviewConfirmation checked={confirmed} disabled={busy} onChange={setConfirmed} title="I reviewed the matches" description="I confirm proceeding with these possible duplicates."/></Alert>}
        {!noChanges&&<Alert color="info" size="sm" icon={<ShieldCheckIcon size={18} />} title="Draft only">Imported posts remain unpublished until you review and publish them manually.</Alert>}
      </div>
      <footer className="post-import-footer post-import-progress-footer">
        <small className="admin-export-footer-status" data-ready={completed||readyToImport||noChanges}>{busy&&pendingAction!=="kit"?"Elapsed: "+String(Math.floor(elapsed/60)).padStart(2,"0")+":"+String(elapsed%60).padStart(2,"0"):noChanges?unchangedCount.toLocaleString("en-IN")+" posts skipped · No changes":completed?"Import completed":readyToImport?updates.length?"Ready to update":"Ready to import":validated?reviewOpen?"Confirmation required":"Review required":""}</small>
        <button type="button" className="admin-secondary-button admin-export-main-action" aria-busy={busy&&pendingAction!=="kit"} disabled={busy||!files.length||completed||noChanges||(reviewOpen&&reviewBlocked)} onClick={()=>{if(!validated)void run("validate");else if(!reviewOpen)setReviewOpen(true);else void run("import");}}>
          {busy&&pendingAction!=="kit"?<RefreshGlyph size={16} spinning/>:noChanges||completed?<CheckCircleIcon size={16}/>:validated?<ArrowRightIcon size={16}/>:<ShieldCheckIcon size={16}/>}
          <span>{pendingAction==="validate"?"Validating…":pendingAction==="import"?"Importing…":noChanges?"No changes found":completed?"Imported":validated?reviewOpen?updates.length===actionable.length?`Update ${updates.length} Drafts`:`Import ${actionable.length} Drafts`:"Review Import":"Validate Files"}</span>
        </button>
      </footer>
    </dialog>
  </>;
}

export function ExportPostButton({ category, getSlug, disabled }: { category: string; getSlug: () => string; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <><button type="button" className="admin-secondary-button admin-post-export-trigger" disabled={busy || disabled} onClick={async () => {
    setBusy(true); setError("");
    try { const slug = getSlug(); if (!slug) throw new Error("Save the post before exporting."); const data = await requestJson("export/" + encodeURIComponent(category) + "/" + encodeURIComponent(slug) + "/"); download(postExportFilename({categories:[category],count:1,slug,extension:"json"}), data); }
    catch (err) { setError(err instanceof Error ? err.message : "Export failed."); }
    finally { setBusy(false); }
  }}><DownloadIcon size={16} aria-hidden="true" /> <span>{busy ? "Exporting…" : "Export Post"}</span></button>{error && <span role="alert">{error}</span>}</>;
}
