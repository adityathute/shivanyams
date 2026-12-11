/* File Location: shivanyams/src/components/admin/PostTransfer.tsx
 * Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
 * Repository Commit: d3149e291f9f94b812dc6150f79d3bd991adfeb5
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared admin import/export; SDK Select, FileUpload, Button, Alert and icons reused; native dialog retained for focus/inert behavior. Duplicate-match results and explicit review confirmation added. Scoped import/export toolbar typography and icon spacing; SDK import variant and existing export behavior retained. Runtime pending.
 */
"use client";

import { useRef, useState } from "react";
import "../../styles/legacy/app/admin/admin.css";
import { useRouter } from "next/navigation";
import { Alert, Button, Select, FileUpload, DownloadIcon, CloseIcon, UploadIcon, FileTextIcon, CheckCircleIcon, ShieldCheckIcon, ArrowRightIcon } from "shivanya-ui";
import { API_URL } from "../portal/category/CategoryGrid";
import { adminFetch } from "../../app/admin/admin-utils";

const categories = [["jobs", "Jobs"], ["schemes", "Schemes"], ["exams", "Exams"], ["admit-cards", "Admit Cards"], ["results", "Results"], ["guides", "Guides"], ["videos", "Videos"], ["tools", "Tools"]];
const base = API_URL + "/admin/post-transfer/";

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

export function ImportPostButton({ target, initialCategory = "jobs", disabled = false, singleCreate = false }: { target?: { id: number; category: string }; initialCategory?: string; disabled?: boolean; singleCreate?: boolean } = {}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [category, setCategory] = useState(target?.category || initialCategory);
  const [files, setFiles] = useState<File[]>([]);
  const [mode, setMode] = useState(target ? "update" : "create");
  const importMode = target ? "update&target_id=" + encodeURIComponent(String(target.id)) : singleCreate ? "create" : mode;
  const [completed, setCompleted] = useState(false);
  const [validated, setValidated] = useState<{ title: string; slug: string; category: string; action?: string; matches?: DuplicateMatch[] }[] | null>(null);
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

  async function run(action: "schema" | "template" | "instructions" | "validate" | "import") {
    setBusy(true);
    setPendingAction(action);
    setError("");
    setErrorMatches([]);
    try {
      if (action === "schema" || action === "template" || action === "instructions") {
        const data = await requestJson("contract/" + (target?.category || (singleCreate ? initialCategory : category)) + "/");
        download(action === "instructions" ? "SHIVANYAMS-AI-INSTRUCTIONS.md" : "shivanyams-" + category + "-" + action + ".json", data[action], action === "instructions" ? "text/markdown" : "application/json");
        return;
      }
      if (action === "validate") {
        setValidated(null);
        setConfirmed(false);
        if (!files.length) throw new Error("Choose JSON files first.");
        if (zipFile) {
          const result = await requestJson("import/?validate=1&mode=" + importMode, importBody(""));
          setValidated(result.results || [result]);
          return;
        }
        const docs: unknown[] = [];
        for (const file of files) {
          if (file.size > 2 * 1024 * 1024 || !file.name.toLowerCase().endsWith(".json")) throw new Error("Choose JSON files up to 2 MB each.");
          const parsed = JSON.parse(await file.text());
          docs.push(...(Array.isArray(parsed) ? parsed : [parsed]));
        }
        if ((target || singleCreate) && (docs.length !== 1 || Array.isArray(docs[0]) || (docs[0] as { category?: string })?.category !== (target?.category || initialCategory))) throw new Error("Choose one JSON file for the current post category.");
        if (!docs.length || docs.length > 100) throw new Error("Select between 1 and 100 posts.");
        const content = JSON.stringify(docs.length === 1 ? docs[0] : docs);
        const result = await requestJson("import/?validate=1&mode=" + importMode, { method: "POST", headers: { "Content-Type": "application/json" }, body: content });
        setRaw(content);
        setValidated(result.results || [result]);
        return;
      }
      if (!validated || (!raw && !zipFile)) throw new Error("Validate the file first.");
      const result = await requestJson("import/?mode=" + importMode + (confirmed ? "&confirm_duplicates=1" : ""), importBody(raw));
      const rows = result.results || [result];
      setValidated(rows);
      setCompleted(true);
      setRaw("");
      if (target || singleCreate) {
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
    if ((target || singleCreate) && (next.length > 1 || next.some(file => !file.name.toLowerCase().endsWith(".json")))) {
      setFiles([]); setUploadKey(key => key + 1); setError("Choose one JSON file for this post."); return;
    }
    if (next.length > 100 || (next.some(file => file.name.toLowerCase().endsWith(".zip")) ? next.length !== 1 || next[0].size > 40 * 1024 * 1024 : next.some(file => !file.name.toLowerCase().endsWith(".json") || file.size > 2 * 1024 * 1024))) {
      setFiles([]);
      setUploadKey(key => key + 1);
      setError("Choose one ZIP up to 40 MB or up to 100 JSON files (2 MB each).");
      return;
    }
    setFiles(next);
    if (!next.length) setUploadKey(key => key + 1);
  }

  return <>
    <Button type="button" variant="outline-primary" className="admin-post-import-trigger" disabled={disabled} startIcon={<UploadIcon size={16} />} onClick={() => { setFiles([]); setCompleted(false); setUploadKey(key => key + 1); setRaw(""); setValidated(null); setError(""); setErrorMatches([]); setConfirmed(false); dialog.current?.showModal(); }}>{target || singleCreate ? "Import JSON" : "Import Post"}</Button>
    <dialog ref={dialog} className="admin-analytics-modal admin-post-import-dialog" aria-labelledby="import-post-title" onCancel={event => { if (busy) event.preventDefault(); }}>
      <header className="admin-analytics-header">
        <div className="post-import-heading">
          <span className="post-import-heading-icon"><UploadIcon size={22} /></span>
          <div><h2 id="import-post-title">Import Post</h2><p>Create or update drafts from one or multiple JSON files.</p></div>
        </div>
        <button type="button" disabled={busy} aria-label="Close" onClick={() => dialog.current?.close()}><CloseIcon size={18} /></button>
      </header>
      <div className="post-import-body">
        {target ? <Alert color="info" title="Update current post">Only this existing post will be updated. Published content remains unchanged until you publish the revision.</Alert> : singleCreate ? <Alert color="info" title="Create draft">Import one JSON file for the selected category to create a draft and open it in the editor.</Alert> : <Select label="Import Mode" value={mode} fullWidth size="md" disabled={busy} options={[{value:"create",label:"Create new posts"},{value:"update",label:"Update existing posts"},{value:"upsert",label:"Create or update"}]} onChange={event => { setMode(event.target.value); resetValidation(); }} />}
        <Select label="Schema / Template Category" value={target?.category || (singleCreate ? initialCategory : category)} fullWidth size="md" disabled={busy || Boolean(target) || singleCreate}
          options={categories.map(([value, label]) => ({ value, label }))}
          onChange={event => { setCategory(event.target.value); setValidated(null); setRaw(""); setError(""); setErrorMatches([]); setConfirmed(false); }} />
        <section className="post-import-resources" aria-label="AI resources">
          <div><h3>Prepare your JSON file</h3><p>Download these files and use them with your AI assistant.</p></div>
          <div className="post-import-downloads">
            {([{ action: "template", title: "Category Template", subtitle: "JSON · Field examples" }, { action: "schema", title: "JSON Schema", subtitle: "JSON · Field rules" }, { action: "instructions", title: "AI Instructions", subtitle: "MD · Generation guide" }] as const).map(item => (
              <Button key={item.action} type="button" variant="outline" disabled={busy} className="post-import-download" onClick={() => void run(item.action)}>
                <span className="post-import-download-icon"><FileTextIcon size={19} /></span>
                <span className="post-import-download-copy"><strong>{item.title}</strong><small>{item.subtitle}</small></span>
                <DownloadIcon size={16} />
              </Button>
            ))}
          </div>
        </section>
        <section className="post-import-upload" aria-label="Upload JSON">
          <h3>Upload Post File</h3>
          <FileUpload key={uploadKey} files={files} accept={target || singleCreate ? ".json,application/json" : ".json,.zip,application/json,application/zip,application/x-zip-compressed"} maxFiles={target || singleCreate ? 1 : 100} maxFileSize={(target || singleCreate ? 2 : 40) * 1024 * 1024} disabled={busy} removable={!busy} onChange={chooseFile} onError={message => { setFiles([]); setCompleted(false); setValidated(null); setRaw(""); setUploadKey(key => key + 1); setError(message); }}>
            <span className="post-import-upload-icon"><UploadIcon size={24} /></span>
            <strong>{files.length ? zipFile ? zipFile.name : `${files.length} JSON file(s) selected` : "Click to upload or drag and drop"}</strong>
            <span>{target || singleCreate ? "One JSON file · maximum 2 MB" : "One ZIP or up to 100 JSON files · 2 MB per JSON · mixed categories allowed"}</span>
          </FileUpload>
        </section>
        {error && <Alert color="danger" title="Unable to complete action"><pre className="post-import-error">{error}</pre>{errorMatches.length > 0 && <DuplicateMatches matches={errorMatches} />}</Alert>}
        {validated && <Alert color="success" icon={<CheckCircleIcon size={18} />} title={completed ? "Import completed" : "Validation successful"}><p>{validated.length} posts · {validated.filter(row => row.action === "update").length} updates · {validated.filter(row => row.action === "create").length} new posts</p><ul>{validated.map(row => <li key={row.slug}>{completed ? <a href={`/admin/edit-post/${encodeURIComponent(row.category)}/${encodeURIComponent(row.slug)}`}>{row.title}</a> : row.title} · {row.category} · {row.action}</li>)}</ul></Alert>}
        {!completed && matches.length > 0 && <Alert color="warning" title="Possible duplicate posts"><DuplicateMatches matches={matches} /><label><input type="checkbox" checked={confirmed} disabled={busy} onChange={event => setConfirmed(event.target.checked)} /> I reviewed the matches and want to proceed.</label></Alert>}
        <Alert color="info" size="sm" icon={<ShieldCheckIcon size={18} />} title="Draft only">Imported posts remain unpublished until you review and publish them manually.</Alert>
      </div>
      <footer className="post-import-footer">
        <Button type="button" variant="outline" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</Button>
        <div className="post-import-actions">
          <Button type="button" variant="outline-primary" disabled={busy || !files.length || Boolean(validated)} loading={pendingAction === "validate"} onClick={() => void run("validate")}>{validated ? "Validated" : "Validate File"}</Button>
          <Button type="button" variant="primary" endIcon={<ArrowRightIcon size={16} />} disabled={busy || completed || !validated || (matches.length > 0 && !confirmed)} loading={pendingAction === "import"} onClick={() => void run("import")}>Import Drafts</Button>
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
    try { const slug = getSlug(); if (!slug) throw new Error("Save the post before exporting."); const data = await requestJson("export/" + encodeURIComponent(category) + "/" + encodeURIComponent(slug) + "/"); download("shivanyams-" + category + "-" + slug + ".json", data); }
    catch (err) { setError(err instanceof Error ? err.message : "Export failed."); }
    finally { setBusy(false); }
  }}><DownloadIcon size={16} aria-hidden="true" /> <span>{busy ? "Exporting…" : "Export Post"}</span></button>{error && <span role="alert">{error}</span>}</>;
}
