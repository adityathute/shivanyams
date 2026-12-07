/* File Location: shivanyams/src/components/admin/PostTransfer.tsx
 * Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
 * Repository Commit: d3149e291f9f94b812dc6150f79d3bd991adfeb5
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared admin import/export; SDK Select, FileUpload, Button, Alert and icons reused; native dialog retained for focus/inert behavior. Duplicate-match results and explicit review confirmation added. Scoped import/export toolbar typography and icon spacing; SDK import variant and existing export behavior retained. Runtime pending.
 */
"use client";

import { useRef, useState } from "react";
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
  return <ul>{matches.map(match => <li key={match.slug}>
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

export function ImportPostButton() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [category, setCategory] = useState("jobs");
  const [file, setFile] = useState<File | null>(null);
  const [validated, setValidated] = useState<{ title: string; slug: string; category: string; matches?: DuplicateMatch[] } | null>(null);
  const [errorMatches, setErrorMatches] = useState<DuplicateMatch[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [raw, setRaw] = useState("");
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
        const data = await requestJson("contract/" + category + "/");
        download(action === "instructions" ? "SHIVANYAMS-AI-INSTRUCTIONS.md" : "shivanyams-" + category + "-" + action + ".json", data[action], action === "instructions" ? "text/markdown" : "application/json");
        return;
      }
      if (action === "validate") {
        setValidated(null);
        setConfirmed(false);
        if (!file || file.size > 2 * 1024 * 1024 || !file.name.toLowerCase().endsWith(".json")) throw new Error("Choose a JSON file up to 2 MB.");
        const content = await file.text();
        const parsed = JSON.parse(content);
        if (parsed?.category !== category) throw new Error("File category does not match the selected category.");
        const result = await requestJson("import/?validate=1", { method: "POST", headers: { "Content-Type": "application/json" }, body: content });
        setRaw(content);
        setValidated(result);
        return;
      }
      if (!validated || !raw) throw new Error("Validate the file first.");
      const result = await requestJson(confirmed ? "import/?confirm_duplicates=1" : "import/", { method: "POST", headers: { "Content-Type": "application/json" }, body: raw });
      dialog.current?.close();
      router.push("/admin/edit-post/" + encodeURIComponent(result.category) + "/" + encodeURIComponent(result.slug));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Post transfer failed.");
      if (err instanceof TransferError) setErrorMatches(err.matches);
      if (action === "import") { setValidated(null); setConfirmed(false); }
    } finally {
      setBusy(false);
      setPendingAction(null);
    }
  }

  function chooseFile(files: File[]) {
    const next = files[0] ?? null;
    setErrorMatches([]);
    setConfirmed(false);
    setValidated(null);
    setRaw("");
    setError("");
    if (next && !next.name.toLowerCase().endsWith(".json")) {
      setFile(null);
      setUploadKey(key => key + 1);
      setError("Choose a .json file.");
      return;
    }
    setFile(next);
    if (!next) setUploadKey(key => key + 1);
  }

  return <>
    <Button type="button" variant="outline-primary" className="admin-post-import-trigger" startIcon={<UploadIcon size={16} />} onClick={() => { setFile(null); setUploadKey(key => key + 1); setRaw(""); setValidated(null); setError(""); setErrorMatches([]); setConfirmed(false); dialog.current?.showModal(); }}>Import Post</Button>
    <dialog ref={dialog} className="admin-analytics-modal admin-post-import-dialog" aria-labelledby="import-post-title" onCancel={event => { if (busy) event.preventDefault(); }}>
      <header className="admin-analytics-header">
        <div className="post-import-heading">
          <span className="post-import-heading-icon"><UploadIcon size={22} /></span>
          <div><h2 id="import-post-title">Import Post</h2><p>Upload a structured JSON file to create a draft.</p></div>
        </div>
        <button type="button" disabled={busy} aria-label="Close" onClick={() => dialog.current?.close()}><CloseIcon size={18} /></button>
      </header>
      <div className="post-import-body">
        <Select label="Post Category" value={category} fullWidth size="md" disabled={busy}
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
          <FileUpload key={uploadKey} files={file ? [file] : []} accept=".json,application/json" maxFiles={1} maxFileSize={2 * 1024 * 1024} disabled={busy} removable={!busy} onChange={chooseFile} onError={message => { setFile(null); setValidated(null); setRaw(""); setUploadKey(key => key + 1); setError(message); }}>
            <span className="post-import-upload-icon"><UploadIcon size={24} /></span>
            <strong>{file ? "Choose another JSON file" : "Click to upload or drag and drop"}</strong>
            <span>JSON files only · Maximum 2 MB</span>
          </FileUpload>
        </section>
        {error && <Alert color="danger" title="Unable to complete action"><pre className="post-import-error">{error}</pre>{errorMatches.length > 0 && <DuplicateMatches matches={errorMatches} />}</Alert>}
        {validated && <Alert color="success" icon={<CheckCircleIcon size={18} />} title="File validated successfully"><strong>{validated.title}</strong><p>{validated.category} / {validated.slug}</p><p>Ready to create an unpublished draft.</p></Alert>}
        {Boolean(validated?.matches?.length) && <Alert color="warning" title="Possible duplicate posts"><DuplicateMatches matches={validated?.matches ?? []} /><label><input type="checkbox" checked={confirmed} disabled={busy} onChange={event => setConfirmed(event.target.checked)} /> I reviewed the matches and this is a different post.</label></Alert>}
        <Alert color="info" size="sm" icon={<ShieldCheckIcon size={18} />} title="Draft only">Imported posts remain unpublished until you review and publish them manually.</Alert>
      </div>
      <footer className="post-import-footer">
        <Button type="button" variant="outline" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</Button>
        <div className="post-import-actions">
          <Button type="button" variant="outline-primary" disabled={busy || !file || Boolean(validated)} loading={pendingAction === "validate"} onClick={() => void run("validate")}>{validated ? "Validated" : "Validate File"}</Button>
          <Button type="button" variant="primary" endIcon={<ArrowRightIcon size={16} />} disabled={busy || !validated || (Boolean(validated?.matches?.length) && !confirmed)} loading={pendingAction === "import"} onClick={() => void run("import")}>Import Draft</Button>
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
