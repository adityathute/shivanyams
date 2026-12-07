/* File Location: shivanyams/src/components/admin/PostTransfer.tsx
 * Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
 * Repository Commit: d3149e291f9f94b812dc6150f79d3bd991adfeb5
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared admin import/export controls; existing analytics modal and button styles reused. Runtime pending.
 */
"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DownloadIcon, CloseIcon } from "shivanya-ui";
import { API_URL } from "../portal/category/CategoryGrid";
import { adminFetch } from "../../app/admin/admin-utils";

const categories = [["jobs", "Jobs"], ["schemes", "Schemes"], ["exams", "Exams"], ["admit-cards", "Admit Cards"], ["results", "Results"], ["guides", "Guides"], ["videos", "Videos"], ["tools", "Tools"]];
const base = API_URL + "/admin/post-transfer/";

async function requestJson(path: string, init?: RequestInit) {
  const response = await adminFetch(base + path, init);
  const data = await response.json();
  if (!response.ok) throw new Error(JSON.stringify(data, null, 2));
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
  const [validated, setValidated] = useState<{ title: string; slug: string; category: string } | null>(null);
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: "schema" | "template" | "instructions" | "validate" | "import") {
    setBusy(true);
    setError("");
    try {
      if (action === "schema" || action === "template" || action === "instructions") {
        const data = await requestJson("contract/" + category + "/");
        download(action === "instructions" ? "SHIVANYAMS-AI-INSTRUCTIONS.md" : "shivanyams-" + category + "-" + action + ".json", data[action], action === "instructions" ? "text/markdown" : "application/json");
        return;
      }
      if (action === "validate") {
        setValidated(null);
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
      const result = await requestJson("import/", { method: "POST", headers: { "Content-Type": "application/json" }, body: raw });
      dialog.current?.close();
      router.push("/admin/edit-post/" + encodeURIComponent(result.category) + "/" + encodeURIComponent(result.slug));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Post transfer failed.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button type="button" className="admin-secondary-button" onClick={() => { setFile(null); setRaw(""); setValidated(null); setError(""); dialog.current?.showModal(); }}>Import Post</button>
    <dialog ref={dialog} className="admin-analytics-modal" aria-labelledby="import-post-title" onCancel={event => { if (busy) event.preventDefault(); }} style={{ maxWidth: 640, width: "calc(100% - 24px)", margin: "auto" }}>
      <header className="admin-analytics-header">
        <div><h2 id="import-post-title">Import Post</h2><p>Validate a JSON file and create an unpublished draft.</p></div>
        <button type="button" className="admin-secondary-button" disabled={busy} aria-label="Close" onClick={() => dialog.current?.close()}><CloseIcon size={16} /></button>
      </header>
      <div style={{ padding: 16, display: "grid", gap: 12 }}>
        <label>Category <select value={category} disabled={busy} onChange={event => { setCategory(event.target.value); setValidated(null); setRaw(""); }} >{categories.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
        <div className="admin-top-actions">
          <button className="admin-secondary-button" type="button" disabled={busy} onClick={() => void run("template")}><DownloadIcon size={16} /> Template</button>
          <button className="admin-secondary-button" type="button" disabled={busy} onClick={() => void run("schema")}>JSON Schema</button>
          <button className="admin-secondary-button" type="button" disabled={busy} onClick={() => void run("instructions")}>AI Instructions</button>
        </div>
        <label>JSON file (maximum 2 MB)<input type="file" accept=".json,application/json" disabled={busy} onChange={event => { setFile(event.target.files?.[0] ?? null); setValidated(null); setRaw(""); setError(""); }} /></label>
        {error && <pre role="alert" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{error}</pre>}
        {validated && <div role="status"><strong>Validation successful — Draft only</strong><p>{validated.title}</p><p>{validated.category} / {validated.slug}</p></div>}
        <div className="admin-top-actions">
          <button type="button" className="admin-secondary-button" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="button" className="admin-secondary-button" disabled={busy || !file} onClick={() => void run("validate")}>Validate File</button>
          <button type="button" className="admin-primary-button" disabled={busy || !validated} onClick={() => void run("import")}>{busy ? "Processing…" : "Import Draft & Open Editor"}</button>
        </div>
      </div>
    </dialog>
  </>;
}

export function ExportPostButton({ category, getSlug, disabled }: { category: string; getSlug: () => string; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <><button type="button" className="admin-secondary-button" disabled={busy || disabled} onClick={async () => {
    setBusy(true); setError("");
    try { const slug = getSlug(); if (!slug) throw new Error("Save the post before exporting."); const data = await requestJson("export/" + encodeURIComponent(category) + "/" + encodeURIComponent(slug) + "/"); download("shivanyams-" + category + "-" + slug + ".json", data); }
    catch (err) { setError(err instanceof Error ? err.message : "Export failed."); }
    finally { setBusy(false); }
  }}><DownloadIcon size={16} /> {busy ? "Exporting…" : "Export Post"}</button>{error && <span role="alert">{error}</span>}</>;
}
