/* File Location: shivanyams/src/components/admin/PostTransfer.tsx
 * Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
 * Repository Commit: d3149e291f9f94b812dc6150f79d3bd991adfeb5
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared admin import/export; SDK Select, FileUpload, Button, Alert and icons reused; native dialog retained for focus/inert behavior. Duplicate-match results and explicit review confirmation added. Scoped import/export toolbar typography and icon spacing; SDK import variant and existing export behavior retained. Runtime pending.
 */
"use client";

import { postExportFilename } from "../../lib/post-export-filename";

import { ModalCloseButton } from "./ModalCloseButton";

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

function ReviewChanges({ rows }: { rows: ImportRow[] }) {
  const [language, setLanguage] = useState("all");
  return <section className="post-import-review" aria-label="Review changes">
    <h3>Review changes</h3>
    <Select label="Language" value={language} fullWidth size="md" options={[{value:"all",label:"All languages"},{value:"en",label:"English"},{value:"mr",label:"Marathi"},{value:"hi",label:"Hindi"}]} onChange={event => setLanguage(event.target.value)} />
    {rows.filter(row => row.action === "update").map(row => {
      const changes = row.changes || [];
      const visible = changes.filter(change => {
        const key = String(change.path[change.path.length - 1]);
        const suffix = key.match(/_(en|mr|hi)$/)?.[1];
        return language === "all" || !suffix || suffix === language;
      });
      const groups = new Map<string, ReviewChange[]>();
      for (const change of visible) {
        const section = String(change.path[0]);
        groups.set(section, [...(groups.get(section) || []), change]);
      }
      return <article key={row.category + "/" + row.slug} className="post-import-review-post">
        <h4>{row.title}</h4>
        {row.changes === undefined ? <p>Change preview unavailable. Check that the API is updated.</p> : !changes.length ? <p>No changes found.</p> : <>
          <p className="post-import-review-counts">{(["added","modified","removed"] as const).map(kind => <span key={kind} data-kind={kind}>{changes.filter(change => change.kind === kind).length} {kind}</span>)}</p>
          {changes.some(change => change.kind === "removed") && <Alert color="warning" title="Existing information will be removed">Review the removed values before confirming.</Alert>}
          {!visible.length && <p>No changes for this language.</p>}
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
  </section>;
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
  const matches = validated?.flatMap(row => row.matches || []) || [];
  const resetValidation = () => { setValidated(null); setRaw(""); setConfirmed(false); setCompleted(false); setError(""); setErrorMatches([]); };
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
  useEffect(()=>{if(autoOpen&&!dialog.current?.open)dialog.current?.showModal();},[autoOpen]);

  async function run(action: "kit" | "validate" | "import") {
    setBusy(true);
    setPendingAction(action);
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
          for(const file of files){const value=JSON.parse(await file.text());if(inside&&Array.isArray(value))throw new Error("Choose one JSON object.");docs.push(...(Array.isArray(value)?value:[value]));}
          if (!docs.length || docs.length > maxPosts) throw new Error("Select between 1 and " + maxPosts.toLocaleString("en-IN") + " posts.");
          if(inside&&(docs.length!==1||(docs[0] as {category?:string})?.category!==selectedCategory))throw new Error("Choose one JSON file for the current category.");
          body=staffDraft?{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({revision:staffDraft.revision,action:action==="validate"?"validate_import":"import",document:docs[0]})}:importBody(JSON.stringify(docs.length===1?docs[0]:docs));
        }
        if(action==="validate"&&!staffDraft)body.headers={...body.headers,"X-Validate-Import":"1"};
        const response=await adminFetch(API_URL+(staffDraft?"/staff/submissions/"+staffDraft.id+"/":"/staff/submissions/import/"),body);
        const data=await response.json();
        if(!response.ok)throw new Error(JSON.stringify(data,null,2));
        const rows=(staffDraft?[data]:data.rows) as (ImportRow&{id:number})[];
        setValidated(rows.map(row=>({...row,action:staffDraft?"replace":"create"})));
        if(action==="import"){
          setCompleted(true);
          if(rows.length===1){dialog.current?.close();if(onImported)onImported(rows[0].id);else if(staffDraft)window.location.reload();else router.push("/staff/editor?submission="+rows[0].id);}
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
          const result = await requestJson("import/?validate=1&mode=" + importMode, importBody(""));
          setReviewToken(result.review_token || "");
          setValidated(result.results || [result]);
          return;
        }
        const docs: unknown[] = [];
        for (const file of files) {
          if (file.size > 2 * 1024 * 1024 || !file.name.toLowerCase().endsWith(".json")) throw new Error("Choose JSON files up to 2 MB each.");
          const parsed = JSON.parse(await file.text());
          docs.push(...(Array.isArray(parsed) ? parsed : [parsed]));
        }
        if ((inside) && (docs.length !== 1 || Array.isArray(docs[0]) || (docs[0] as { category?: string })?.category !== (target?.category || initialCategory))) throw new Error("Choose one JSON file for the current post category.");
        if (!docs.length || docs.length > maxPosts) throw new Error("Select between 1 and " + maxPosts.toLocaleString("en-IN") + " posts.");
        const content = JSON.stringify(docs.length === 1 ? docs[0] : docs);
        if (new Blob([content]).size > maxBatchBytes) throw new Error("Total JSON batch exceeds 40 MiB. Split the files into smaller imports.");
        const result = await requestJson("import/?validate=1&mode=" + importMode, { method: "POST", headers: { "Content-Type": "application/json" }, body: content });
        setRaw(content);
        setReviewToken(result.review_token || "");
        setValidated(result.results || [result]);
        return;
      }
      if (!validated || (!raw && !zipFile)) throw new Error("Validate the file first.");
      if (updates.length && (!reviewConfirmed || !reviewToken)) throw new Error("Review and confirm the changes first.");
      const result = await requestJson("import/?mode=" + importMode + (confirmed ? "&confirm_duplicates=1" : "") + (updates.length ? "&review_token=" + encodeURIComponent(reviewToken) : ""), importBody(raw));
      const rows = result.results || [result];
      setValidated(rows);
      setCompleted(true);
      setRaw("");
      if (inside) {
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
    <Button type="button" variant="outline-primary" className="admin-post-import-trigger" disabled={disabled} startIcon={<UploadIcon size={16} />} onClick={() => { setMode(defaultMode); setFiles([]); setCompleted(false); setUploadKey(key => key + 1); setRaw(""); setValidated(null); setError(""); setErrorMatches([]); setConfirmed(false); dialog.current?.showModal(); }}>{inside ? "Import JSON" : "Import Post"}</Button>
    <dialog ref={dialog} className="admin-analytics-modal admin-post-import-dialog" aria-labelledby="import-post-title" onCancel={event => { if (busy) event.preventDefault(); }}>
      <header className="admin-analytics-header">
        <div className="post-import-heading">
          <span className="post-import-heading-icon"><UploadIcon size={22} /></span>
          <div><h2 id="import-post-title">Import Post</h2><p>Create or update drafts from one or multiple JSON files.</p></div>
        </div>
        <ModalCloseButton disabled={busy} onClick={()=>dialog.current?.close()}/>
      </header>
      <div className="post-import-body">
        {staffDraft ? <Alert color="info" title="Update current private draft">Only this saved submission will be updated. Administrator approval is still required.</Alert> : target ? <Alert color="info" title="Update current post">Only this existing post will be updated. Published content remains unchanged until you publish the revision.</Alert> : singleCreate ? <Alert color="info" title="Create draft">Import one JSON file for the selected category to create a draft and open it in the editor.</Alert> : staff ? <Alert color="info" title="Create private drafts">Imported posts require administrator review.</Alert> : null}
        <div className="post-import-select-row post-import-select-row-pair">
        <Select label="Import Mode" value={inside||staff?defaultMode:mode} fullWidth size="md" disabled={busy||inside||staff} options={staffDraft||target?[{value:"update",label:"Update current draft"}]:singleCreate||staff?[{value:"create",label:staff?"Create private drafts":"Create new draft"}]:[{value:"create",label:"Create new posts"},{value:"update",label:"Update existing posts"},{value:"upsert",label:"Create or update"}]} onChange={event => { setMode(event.target.value); resetValidation(); }} />
        <Select label="Schema / Template Category" value={selectedCategory} fullWidth size="md" disabled={busy || inside}
          options={categories.filter(([value])=>!allowedCategories||allowedCategories.includes(value)).map(([value, label]) => ({ value, label }))}
          onChange={event => { setCategory(event.target.value); setValidated(null); setRaw(""); setError(""); setErrorMatches([]); setConfirmed(false); }} />
        </div>
        <section className="post-import-resources" aria-label="AI resources">
          <div className="post-import-kit-copy"><h3>Prepare your JSON file</h3><p>All eight category schemas, templates and comprehensive V8 AI review instructions. Upload this kit, your latest authorized published-post export ZIP (including audit reports), and official notices to your AI assistant. Review duplicates, facts, all three languages, SEO, AdSense evidence and related posts. Validate the corrected JSON before importing.</p></div>
          <Button type="button" variant="outline" className="post-import-kit-button" disabled={busy} loading={pendingAction==="kit"} startIcon={<DownloadIcon size={16}/>} onClick={()=>void run("kit")}>Download ZIP</Button>
        </section>
        <section className="post-import-upload" aria-label="Upload JSON">
          <h3>Upload Post File</h3>
          <FileUpload key={uploadKey} files={files} accept={inside ? ".json,application/json" : ".json,.zip,application/json,application/zip,application/x-zip-compressed"} multiple={!inside} maxFiles={maxPosts} maxFileSize={(inside ? 2 : 40) * 1024 * 1024} disabled={busy} removable={!busy} onChange={chooseFile} onError={message => { setFiles([]); setCompleted(false); setValidated(null); setRaw(""); setUploadKey(key => key + 1); setError(message); }}>
            <span className="post-import-upload-icon"><UploadIcon size={24} /></span>
            <strong>{files.length ? zipFile ? zipFile.name : `${files.length} JSON file(s) selected` : "Click to upload or drag and drop"}</strong>
            <span>{inside ? "One JSON file · maximum 2 MB" : "One ZIP or up to " + maxPosts.toLocaleString("en-IN") + " JSON posts · 2 MiB per JSON · 40 MiB total · mixed categories allowed"}</span>
          </FileUpload>
          {!inside && !staff && <p className="post-import-help">For large imports, validate first. The 1,000-post limit is not a performance guarantee; use smaller batches on a busy server.</p>}
        </section>
        {error && <Alert color="danger" title="Unable to complete action"><pre className="post-import-error">{error}</pre>{errorMatches.length > 0 && <DuplicateMatches matches={errorMatches} />}</Alert>}
        {validated && <Alert color="success" icon={<CheckCircleIcon size={18} />} title={completed ? "Import completed" : "Validation successful"}><p>{validated.length} posts · {validated.filter(row => row.action === "update").length} updates · {validated.filter(row => row.action === "create").length} new posts</p><ul>{validated.map(row => <li key={row.slug}>{completed && !staff ? <a href={`/admin/edit-post/${encodeURIComponent(row.category)}/${encodeURIComponent(row.slug)}`}>{row.title}</a> : row.title} · {row.category} · {row.action}</li>)}</ul></Alert>}
        {!completed && updates.length > 0 && <><ReviewChanges rows={updates} /><label className="post-import-review-confirm"><input type="checkbox" checked={reviewConfirmed} disabled={busy || !reviewToken || updates.some(row => row.changes === undefined)} onChange={event => setReviewConfirmed(event.target.checked)} /> I reviewed the changes and want to update the draft.</label></>}
        {!completed && matches.length > 0 && <Alert color="warning" title="Possible duplicate posts"><DuplicateMatches matches={matches} /><label><input type="checkbox" checked={confirmed} disabled={busy} onChange={event => setConfirmed(event.target.checked)} /> I reviewed the matches and want to proceed.</label></Alert>}
        <Alert color="info" size="sm" icon={<ShieldCheckIcon size={18} />} title="Draft only">Imported posts remain unpublished until you review and publish them manually.</Alert>
      </div>
      <footer className="post-import-footer">
        <Button type="button" variant="outline" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</Button>
        <div className="post-import-actions">
          <Button type="button" variant="outline-primary" disabled={busy || !files.length || Boolean(validated)} loading={pendingAction === "validate"} onClick={() => void run("validate")}>{validated ? "Validated" : "Validate File"}</Button>
          <Button type="button" variant="primary" endIcon={<ArrowRightIcon size={16} />} disabled={busy || completed || !validated || (matches.length > 0 && !confirmed) || (updates.length > 0 && (!reviewConfirmed || !reviewToken || updates.some(row => row.changes === undefined)))} loading={pendingAction === "import"} onClick={() => void run("import")}>{updates.length ? "Update Drafts" : "Import Drafts"}</Button>
        </div>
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
