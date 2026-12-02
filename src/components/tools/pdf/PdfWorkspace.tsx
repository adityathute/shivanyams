/* File Location: shivanyams/src/components/tools/pdf/PdfWorkspace.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: cc7d8c81efdbe508273d55d6a5f6a7313f53b323
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared PDF workspace for nine registered operations. SDK Button, Input, Select, Alert, existing icons and shared responsive utility CSS. Worker termination clears input, output and password memory; no document requests to server. Runtime verification pending.
 */
"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Alert, AlertCircleIcon, Button, CheckCircleIcon, DownloadIcon, FileTextIcon, Input, Select, UploadIcon } from "shivanya-ui";
import { usePortalLanguage } from "../../portal/context/PortalLanguageContext";
import { ToolIcon } from "../icons";
import { titles, type Utility } from "../utilities";
import { pdfCopy } from "./pdfCopy";
import "../utilities.css";
import "../images/image-editor/ImageEditor.css";
import "./PdfWorkspace.css";

export type PdfTool = Extract<Utility, `pdf-${string}`>;
type Result = { unsigned?: boolean; blob: Blob; count: number; extension: "pdf" | "zip"; parts?: number; reduced?: boolean; original: number };
type PdfInfo = { encrypted: boolean; count: number | null; signed: boolean | null; passwordMatched: boolean };
type InspectionReply = ({ ok: true; inspected: true } & PdfInfo) | { ok: false; error: string };
type WorkerReply = { ok: true; unsigned?: boolean; buffer: ArrayBuffer; count: number; extension: "pdf" | "zip"; parts?: number; reduced?: boolean } | { ok: false; error: string };
const MAX_BYTES = 2 * 1024 * 1024;
const fileSize = (bytes: number) => bytes >= 1024 * 1024 ? (bytes / (1024 * 1024)).toFixed(2) + " MB" : (bytes / 1024).toFixed(2) + " KB";
const sizes = { A4: [210, 297], A5: [148, 210], A3: [297, 420], Letter: [215.9, 279.4], Legal: [215.9, 355.6] } as const;

export function PdfWorkspace({ tool, titleId, showTitle = true }: { tool: PdfTool; titleId?: string; showTitle?: boolean }) {
  const { language } = usePortalLanguage();
  const t = pdfCopy[language];
  const merge = tool === "pdf-merge", split = tool === "pdf-split", rotate = tool === "pdf-rotate", remove = tool === "pdf-remove-pages", organize = tool === "pdf-organizer", resize = tool === "pdf-resizer", unlock = tool === "pdf-unlock", protect = tool === "pdf-protect", compress = tool === "pdf-compressor";
  const security = unlock || protect;
  const maxBytes = security ? 10 * 1024 * 1024 : MAX_BYTES;
  const [files, setFiles] = useState<File[]>([]);
  const [info, setInfo] = useState<PdfInfo | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [removeSignatures, setRemoveSignatures] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [pages, setPages] = useState("");
  const [rotation, setRotation] = useState("90");
  const [preset, setPreset] = useState("A4");
  const [width, setWidth] = useState("210");
  const [height, setHeight] = useState("297");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [downloaded, setDownloaded] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const worker = useRef<Worker | null>(null);
  const timer = useRef<number | null>(null);
  const request = useRef(0);
  const fileId = useId();
  const hint = useId();
  const title = titles[tool][language === "mr" ? 1 : language === "hi" ? 2 : 0];

  function stop() {
    request.current++;
    worker.current?.terminate(); worker.current = null;
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  }
  useEffect(() => () => {
    request.current++;
    worker.current?.terminate();
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  function invalidate() { setResult(null); setError(""); setDownloaded(false); }
  function reset() {
    stop(); setBusy(false); setInspecting(false); setFiles([]); setInfo(null); setRemoveSignatures(false); setShowPassword(false); setPassword(""); setConfirmation("");
    setPages(""); setRotation("90"); setPreset("A4"); setWidth("210"); setHeight("297");
    if (input.current) input.current.value = "";
    invalidate();
  }
  async function choose(incoming: File[]) {
    if (busy || !incoming.length) return;
    invalidate();
    const id = ++request.current;
    const selected = merge ? [...files, ...incoming] : incoming;
    setBusy(true);
    try {
      if (selected.length > (merge ? 10 : 1)) throw new Error("files");
      for (const file of selected) {
        if (!/\.pdf$/i.test(file.name) || (file.type && file.type !== "application/pdf") || file.size > maxBytes || file.size < 8) throw new Error("file");
        const bytes = new Uint8Array(await file.slice(0, 5).arrayBuffer());
        if (String.fromCharCode(...bytes) !== "%PDF-") throw new Error("file");
      }
      if (request.current !== id) return;
      setFiles(selected);
      if (security) {
        setInfo(null); setRemoveSignatures(false); setShowPassword(false);
        setPassword(""); setConfirmation(""); setInspecting(true);
        const candidate = unlock ? selected[0].name.replace(/\.pdf$/i, "") : "";
        const buffer = await selected[0].arrayBuffer();
        if (request.current !== id) return;
        const current = new Worker("/pdf-engine/worker.js");
        worker.current = current;
        current.onmessage = (event: MessageEvent<InspectionReply>) => {
          if (request.current !== id) return;
          const response = event.data;
          stop(); setBusy(false); setInspecting(false);
          if (!response.ok) { setError(response.error); setFiles([]); return; }
          setInfo(response);
          if (response.passwordMatched) setPassword(candidate);
          if (unlock && !response.encrypted) setError("notLocked");
          if (protect && response.encrypted) setError("locked");
          if (protect && response.signed) setError("signedProtect");
        };
        const failed = (reason: string) => {
          if (request.current !== id) return;
          stop(); setBusy(false); setInspecting(false); setFiles([]); setError(reason);
        };
        current.onerror = () => failed("engine");
        current.onmessageerror = () => failed("engine");
        timer.current = window.setTimeout(() => failed("timeout"), 120_000);
        current.postMessage({ tool, inspect: true, files: [buffer], password: candidate }, [buffer]);
      }
    } catch (reason) {
      if (request.current === id) { stop(); setBusy(false); setInspecting(false); if (security) { setFiles([]); setInfo(null); } setError(reason instanceof Error && reason.message === "files" ? "files" : "file"); }
    } finally { if (request.current === id && !worker.current) setBusy(false); }
  }
  function move(index: number, delta: number) {
    const next = index + delta;
    if (busy || next < 0 || next >= files.length) return;
    setFiles(current => {
      const ordered = [...current]; [ordered[index], ordered[next]] = [ordered[next], ordered[index]]; return ordered;
    }); invalidate();
  }
  function changePreset(value: string) {
    setPreset(value);
    if (Object.hasOwn(sizes, value)) {
      const [w, h] = sizes[value as keyof typeof sizes]; setWidth(String(w)); setHeight(String(h));
    }
    invalidate();
  }

  async function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    invalidate();
    if (!files.length || (merge && files.length < 2)) { setError("files"); return; }
    if (security && (!info || (unlock && !info.encrypted) || (protect && (info.encrypted || info.signed)))) { setError(!info ? "file" : unlock ? "notLocked" : info.encrypted ? "locked" : "signedProtect"); return; }
    if (unlock && info?.signed && !removeSignatures) { setError("signatureConsent"); return; }
    if (security && (password.includes("\0") || new TextEncoder().encode(password).length > 127 || (protect && (!password || password !== confirmation)))) { setError("password"); return; }
    if (resize && ![Number(width), Number(height)].every(n => Number.isFinite(n) && n >= 20 && n <= 1000)) { setError("dimensions"); return; }
    if ((remove || organize) && !pages.trim()) { setError("pages"); return; }
    setBusy(true);
    const id = ++request.current;
    try {
      const buffers = await Promise.all(files.map(file => file.arrayBuffer()));
      if (request.current !== id) return;
      const current = new Worker("/pdf-engine/worker.js");
      worker.current = current;
      const complete = (failure?: string) => {
        if (request.current !== id) return false;
        stop(); setBusy(false);
        if (failure) setError(failure);
        return true;
      };
      current.onmessage = (message: MessageEvent<WorkerReply>) => {
        const response = message.data;
        if (!complete(response.ok ? undefined : response.error)) return;
        if (!response.ok) return;
        setResult({ blob: new Blob([response.buffer], { type: response.extension === "zip" ? "application/zip" : "application/pdf" }), count: response.count, extension: response.extension, parts: response.parts, reduced: response.reduced, unsigned: response.unsigned, original: files.reduce((sum, file) => sum + file.size, 0) });
        if (security) setInfo(current => current ? { ...current, count: response.count, passwordMatched: false, signed: response.unsigned ? true : current.signed } : current);
        setPassword(""); setConfirmation(""); setShowPassword(false);
      };
      current.onerror = () => { complete("engine"); };
      current.onmessageerror = () => { complete("failed"); };
      timer.current = window.setTimeout(() => { complete("timeout"); }, 120_000);
      current.postMessage({ tool, files: buffers, pages, rotation: Number(rotation), width: Number(width), height: Number(height), password, confirmation, removeSignatures }, buffers);
    } catch {
      if (request.current === id) { stop(); setBusy(false); setError("engine"); }
    }
  }

  function download() {
    if (!result) return;
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = url; link.download = security && files[0] ? files[0].name.replace(/\.pdf$/i, "") + (result.unsigned ? "-unlocked-unsigned" : unlock ? "-unlocked" : "-protected") + ".pdf" : tool + "." + result.extension;
    document.body.appendChild(link);
    try { link.click(); reset(); setDownloaded(true); }
    finally { link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 30_000); }
  }
  const errors: Record<string, string> = { file: security ? t.securityFile : t.file, signatureConsent: t.signatureConsent, signatureUnsupported: t.signatureUnsupported, signedProtect: t.signedProtect, files: t.files, count: t.count, pages: t.pagesError, output: t.output, password: t.passwordError, notLocked: t.notLocked, unlock: t.unlock, locked: t.locked, dimensions: t.dimensions, engine: t.engine, processing: t.failed, failed: t.failed, timeout: t.timeout };
  const guidance = merge ? t.merge : split ? t.split : rotate ? t.rotate : remove ? t.remove : organize ? t.organize : resize ? t.resize : unlock ? t.auth : protect ? t.protect : t.compress;

  return (
    <section className="utility-work panel image-editor-maker pdf-workspace" aria-busy={busy}>
      {showTitle && <h2 id={titleId} className="utility-work-title"><ToolIcon toolKey={tool} />{title}</h2>}
      <section className="image-editor-panel pdf-upload-panel">
        <h3 className="image-editor-panel-heading"><UploadIcon size={18} decorative />{merge ? t.mergeUpload : t.upload}</h3>
        <div className="pdf-dropzone" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); if (!busy) void choose(Array.from(event.dataTransfer.files)); }}>
          <FileTextIcon size={32} decorative />
          <strong>{t.drop}</strong>
          <input id={fileId} ref={input} type="file" accept=".pdf,application/pdf" multiple={merge} disabled={busy} hidden onChange={event => { const incoming = Array.from(event.currentTarget.files ?? []); event.currentTarget.value = ""; void choose(incoming); }} />
          <Button type="button" disabled={busy} onClick={() => input.current?.click()}>{t.upload}</Button>
          <p id={hint} className="image-editor-hint">{security ? t.securityLimit : merge ? t.mergeLimit : t.limit}</p>
        </div>
        {files.length > 0 && <div className="pdf-file-list">
          {files.map((file, index) => <div className="pdf-file-row" key={index + ":" + file.name + ":" + file.lastModified}>
            <FileTextIcon size={20} decorative />
            <div className="pdf-file-name"><strong>{file.name}</strong><small>{fileSize(file.size)}{security && (info?.count != null ? ` · ${info.count} ${t.pages}` : ` · ${inspecting ? t.inspecting : t.pagesLocked}`)}</small>{security && info && <small>{info.encrypted ? t.encrypted : t.unencrypted}{info.signed ? ` · ${t.signed}` : ""}</small>}</div>
            <div className="pdf-file-actions">
              {merge && <><Button size="sm" type="button" variant="outline" disabled={busy || index === 0} aria-label={t.up} onClick={() => move(index, -1)}>↑</Button><Button size="sm" type="button" variant="outline" disabled={busy || index === files.length - 1} aria-label={t.down} onClick={() => move(index, 1)}>↓</Button></>}
              <Button size="sm" type="button" variant="outline" disabled={busy} aria-label={t.delete} onClick={() => { if (security) reset(); else { setFiles(current => current.filter((_, i) => i !== index)); invalidate(); } }}>×</Button>
            </div>
          </div>)}
        </div>}
      </section>
      <div className="image-editor-media-grid image-editor-settings-result-grid">
        <form className="image-editor-settings image-editor-panel" noValidate onSubmit={calculate}>
          <h3 className="image-editor-panel-heading">{t.settings}</h3>
          <p className="image-editor-hint">{guidance}</p>
          {(merge || split || rotate || remove || organize) && <p className="image-editor-hint">{t.structure}</p>}
          {(split || rotate || remove || organize) && <Input label={split ? t.groups : organize ? t.order : t.range} placeholder={split ? "1-3;4-6" : organize ? "3,1,2" : "1,3-5"} fullWidth disabled={busy} value={pages} onChange={event => { setPages(event.target.value); invalidate(); }} />}
          {rotate && <Select label={t.rotation} fullWidth disabled={busy} value={rotation} options={["90", "180", "270"].map(value => ({ value, label: value + "°" }))} onChange={event => { setRotation(event.target.value); invalidate(); }} />}
          {resize && <>
            <Select label={t.preset} fullWidth disabled={busy} value={preset} options={[...Object.keys(sizes).map(value => ({ value, label: value })), { value: "custom", label: t.custom }]} onChange={event => changePreset(event.target.value)} />
            <div className="image-editor-fields">
              <Input label={t.width} type="number" min="20" max="1000" step="any" fullWidth disabled={busy} value={width} onChange={event => { setWidth(event.target.value); setPreset("custom"); invalidate(); }} />
              <Input label={t.height} type="number" min="20" max="1000" step="any" fullWidth disabled={busy} value={height} onChange={event => { setHeight(event.target.value); setPreset("custom"); invalidate(); }} />
            </div>
          </>}
          {security && <>
            {unlock && info?.passwordMatched && <p className="image-editor-success" role="status">{t.filenameMatched}</p>}
            {unlock && info?.encrypted && !info.passwordMatched && <p className="image-editor-hint">{t.filenameNotMatched}</p>}
            <Input label={unlock ? t.existing : t.password} type={showPassword ? "text" : "password"} autoComplete="new-password" fullWidth disabled={busy} value={password} onChange={event => { setPassword(event.target.value); if (info) setInfo({ ...info, passwordMatched: false }); invalidate(); }} />
            {protect && <Input label={t.confirm} type={showPassword ? "text" : "password"} autoComplete="new-password" fullWidth disabled={busy} value={confirmation} onChange={event => { setConfirmation(event.target.value); invalidate(); }} />}
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setShowPassword(value => !value)}>{showPassword ? t.hidePassword : t.showPassword}</Button>
            {unlock && <label className="image-editor-hint"><input type="checkbox" checked={removeSignatures} disabled={busy} onChange={event => { setRemoveSignatures(event.target.checked); invalidate(); }} /> {t.removeSignatures}</label>}
            <p className="image-editor-hint">{unlock ? t.signatureWarning : t.protectWarning}</p>
          </>}
          {error && <Alert className="utility-validation-alert" color="danger" size="sm" icon={<AlertCircleIcon size={20} color="current" decorative />}>{errors[error] || t.failed}</Alert>}
          <div className="image-editor-output-row">
            <Button type="button" variant="outline" fullWidth onClick={reset}>{t.reset}</Button>
            <Button type="submit" fullWidth disabled={busy || files.length < (merge ? 2 : 1) || (security && (!info || (unlock && !info.encrypted) || (protect && (info.encrypted || info.signed))))}>{busy ? inspecting ? t.inspecting : t.processing : unlock ? t.unlockAction : protect ? t.protectAction : t.run}</Button>
          </div>
        </form>
        {result && <section className="image-editor-panel image-editor-result pdf-result-panel">
          <h3 className="image-editor-panel-heading"><FileTextIcon size={18} decorative />{t.result}</h3>
          <div className="pdf-result-icon"><FileTextIcon size={54} decorative /><strong>{result.extension.toUpperCase()}</strong></div>
          {result.unsigned && <p className="image-editor-hint">{t.unsignedResult}</p>}
          <dl className="pdf-result-details">
            <div><dt>{t.pages}</dt><dd>{result.count}</dd></div>
            {Boolean(result.parts) && <div><dt>{t.parts}</dt><dd>{result.parts}</dd></div>}
            <div><dt>{t.original}</dt><dd>{fileSize(result.original)}</dd></div>
            <div><dt>{t.size}</dt><dd>{fileSize(result.blob.size)}</dd></div>
          </dl>
          <p className={result.reduced === false ? "image-editor-hint" : "image-editor-success image-editor-result-status"} role="status">
            {result.reduced !== false && <CheckCircleIcon size={18} decorative />}{result.reduced === false ? t.noReduction : result.reduced ? t.reduced : t.ready}
          </p>
          <Button fullWidth onClick={download} startIcon={<DownloadIcon size={18} decorative />}>{t.download} {result.extension.toUpperCase()}</Button>
        </section>}
      </div>
      {downloaded && <p className="image-editor-success" role="status"><CheckCircleIcon size={18} decorative />{t.downloaded}</p>}
      <p className="image-editor-hint">{t.privacy}</p>
    </section>
  );
}
