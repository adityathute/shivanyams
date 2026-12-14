/* File Location: shivanyams/src/components/tools/pdf/PdfWorkspace.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 2f64dd4c63c46fca5d85ed67628a291637aad067
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared PDF workspace for nine registered operations. SDK UI: Button, Checkbox, Input, Select, Alert (5), AlertCircleIcon, CheckCircleIcon, DownloadIcon, EyeIcon, EyeOffIcon, FileTextIcon, UploadIcon (7); app-local ToolIcon (1). SDK Input endAddon reuses eye icons; native password toggle and file input; SDK Checkbox replaces all five native checkbox render sites. CSS: PdfWorkspace.css and existing utilities/ImageEditor styles; Protect reuses the existing Alert and checkbox for explicit unsigned-copy consent; Compressor reuses SDK Select, Input, Alert and existing eye icons, adds native progress elements and protection checkbox; combined selector audit pending. Worker termination clears input, output and password memory; no document requests to server. Compressor measures actual candidate blobs sequentially with cancellable browser workers, reuses selected output, and displays size per option and actual percentage in label. Result keeps the original-size summary, one compressed-size meter and the SDK danger-colored PDF icon/label; ZIP retains its normal color. Existing SDK Checkbox reused; no new custom UI components. Unlock PDF skips credentials, consent, and submit for confirmed unencrypted files; shows success alert and reset only, with no file modification. All six page tools reuse SDK password fields, inspection, explicit signed-copy and merge consent, and display per-file metadata; responsive verification row wraps to fit the panel with the SDK primary button. No new dependencies. All nine PDF tools share exact filename-stem extraction; verified filename passwords populate the current credential, never the new protection password. Rotate PDF uses direction icons and a disposable one-page browser PDF viewer, with localized fallback and consent gating. Rotate page-range controls appear only for confirmed multi-page PDFs; a single page always rotates without a range. Rotation preview is mounted only inside the completed result. Single-page Remove PDF Pages hides inapplicable settings and blocks submission after inspection; reset and replacement remain available. Runtime verification pending. Lint fixes: single-assignment compression debounce timer is const; password-field change logic runs in the native SDK Input event handler, not through a render-helper callback that captures worker refs. Existing verification, cancellation and invalidation retained. Follow-up: removed the passwordField render helper entirely; three direct SDK Input sites keep ref-dependent preview cancellation in the password onChange event, with unchanged labels, credentials, visibility toggle and CSS. Runtime pending. Normalize signed PDF submit guard to a strict boolean; existing consent semantics retained.
 */
"use client";

import { recordToolSuccess } from "../../../lib/portal-activity";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Alert, AlertCircleIcon, Button, Checkbox, CheckCircleIcon, DownloadIcon, EyeIcon, EyeOffIcon, FileTextIcon, Input, Select, UploadIcon } from "shivanya-ui";
import { usePortalLanguage } from "../../portal/context/PortalLanguageContext";
import { ToolIcon } from "../icons";
import { titles, type Utility } from "../utilities";
import { pdfCopy } from "./pdfCopy";
import "../utilities.css";
import "../images/image-editor/ImageEditor.css";
import "./PdfWorkspace.css";

export type PdfTool = Extract<Utility, `pdf-${string}`>;
type Result = { unsigned?: boolean; blob: Blob; count: number; extension: "pdf" | "zip"; parts?: number; reduced?: boolean; protectedOutput?: boolean; targetMet?: boolean; original: number };
type PdfInfo = { encrypted: boolean; count: number | null; signed: boolean | null; passwordMatched: boolean };
type InspectionReply = ({ ok: true; inspected: true } & PdfInfo) | { ok: false; error: string };
type PageInspectionReply = { ok: true; inspected: true; items: PdfInfo[] } | { ok: false; error: string };
type PageFileState = { info: PdfInfo; password: string; filenameMatched: boolean };
type WorkerReply = { ok: true; previewPage?: number; unsigned?: boolean; buffer: ArrayBuffer; count: number; extension: "pdf" | "zip"; parts?: number; reduced?: boolean; protectedOutput?: boolean; targetMet?: boolean } | { ok: false; error: string; pdfInfo?: PdfInfo };
const compressionModes = ["lossless", "recommended", "maximum", "custom"] as const;
type CompressionMode = typeof compressionModes[number];
type CompressionPreview = {
  file: File; password: string; keepProtection: boolean; removeSignatures: boolean;
  results: Partial<Record<CompressionMode, Result>>; customTarget: number | null;
  error: string;
};
function matchesPreview(preview: CompressionPreview | null, file: File | undefined, password: string, keepProtection: boolean, removeSignatures: boolean): preview is CompressionPreview {
  return !!preview && preview.file === file && preview.password === password && preview.keepProtection === keepProtection && preview.removeSignatures === removeSignatures;
}
function previewResult(response: Extract<WorkerReply, { ok: true }>, original: number): Result {
  return { blob: new Blob([response.buffer], { type: response.extension === "zip" ? "application/zip" : "application/pdf" }), count: response.count, extension: response.extension, parts: response.parts, reduced: response.reduced, unsigned: response.unsigned, protectedOutput: response.protectedOutput, targetMet: response.targetMet, original };
}
function filenamePassword(name: string): string {
  return name.replace(/\.pdf$/i, "");
}
const MAX_BYTES = 2 * 1024 * 1024;
const fileSize = (bytes: number) => bytes >= 1024 * 1024 ? (bytes / (1024 * 1024)).toFixed(2) + " MB" : (bytes / 1024).toFixed(2) + " KB";
const sizes = { A4: [210, 297], A5: [148, 210], A3: [297, 420], Letter: [215.9, 279.4], Legal: [215.9, 355.6] } as const;

// A separate, disposable preview worker never supplies the final download.
function RotationPagePreview({ file, password, pages, rotation, removeSignatures, t }: {
  file: File; password: string; pages: string; rotation: string; removeSignatures: boolean;
  t: (typeof pdfCopy)[keyof typeof pdfCopy];
}) {
  const [state, setState] = useState<{ file: File; pages: string; rotation: string; url?: string; page?: number; error?: string } | null>(null);
  useEffect(() => {
    let cancelled = false, url = "";
    let worker: Worker | null = null;
    let timeout: number | undefined;
    const stop = () => { window.clearTimeout(timeout); worker?.terminate(); worker = null; };
    const fail = (error: string) => {
      if (cancelled) return;
      stop();
      setState({ file, pages, rotation, error });
    };
    const delay = window.setTimeout(async () => {
      try {
        const buffer = await file.arrayBuffer();
        if (cancelled) return;
        const instance = new Worker("/pdf-engine/worker.js");
        worker = instance;
        instance.onmessage = (event: MessageEvent<WorkerReply>) => {
          if (cancelled) return;
          const response = event.data;
          if (!response.ok) { fail(response.error); return; }
          if (response.extension !== "pdf" || response.count !== 1 || !response.previewPage) { fail("processing"); return; }
          stop();
          url = URL.createObjectURL(new Blob([response.buffer], { type: "application/pdf" }));
          setState({ file, pages, rotation, url, page: response.previewPage });
        };
        instance.onerror = () => fail("engine");
        instance.onmessageerror = () => fail("engine");
        timeout = window.setTimeout(() => fail("timeout"), 120_000);
        instance.postMessage({ tool: "pdf-rotate", files: [buffer], passwords: [password], pages, rotation: Number(rotation), removeSignatures, rotationPreview: true }, [buffer]);
      } catch { fail("processing"); }
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(delay);
      stop();
      if (url) URL.revokeObjectURL(url);
    };
  }, [file, password, pages, rotation, removeSignatures]);

  const current = state?.file === file && state.pages === pages && state.rotation === rotation ? state : null;
  return <div className="pdf-rotation-preview">
    <strong>{t.rotationPreview}{current?.page ? ` — ${t.page} ${current.page}` : ""}</strong>
    {!current && <p className="image-editor-hint" role="status">{t.rotationPreviewLoading}</p>}
    {current?.error && <p className="image-editor-hint" role="status">{current.error === "pages" ? t.pagesError : t.rotationPreviewFailed}</p>}
    {current?.url && <>
      {typeof navigator !== "undefined" && navigator.pdfViewerEnabled && <iframe className="pdf-rotation-document" title={t.rotationPreview} src={current.url + "#toolbar=0&navpanes=0&view=Fit"} />}
      <a className="pdf-rotation-preview-link" href={current.url} target="_blank" rel="noopener noreferrer">{t.rotationPreviewOpen}</a>
    </>}
    <p className="image-editor-hint">{t.rotationPreviewNote}</p>
  </div>;
}

export function PdfWorkspace({ tool, titleId, showTitle = true }: { tool: PdfTool; titleId?: string; showTitle?: boolean }) {
  const { language } = usePortalLanguage();
  const t = pdfCopy[language];
  const merge = tool === "pdf-merge", split = tool === "pdf-split", rotate = tool === "pdf-rotate", remove = tool === "pdf-remove-pages", organize = tool === "pdf-organizer", resize = tool === "pdf-resizer", unlock = tool === "pdf-unlock", protect = tool === "pdf-protect", compress = tool === "pdf-compressor";
  const security = unlock || protect || compress;
  const maxBytes = security ? 10 * 1024 * 1024 : MAX_BYTES;
  const [files, setFiles] = useState<File[]>([]);
  const [info, setInfo] = useState<PdfInfo | null>(null);
  const [pageFiles, setPageFiles] = useState<Map<File, PageFileState>>(new Map());
  const [visibleFilePassword, setVisibleFilePassword] = useState<File | null>(null);
  const [allowUnprotectedMerge, setAllowUnprotectedMerge] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const [removeSignatures, setRemoveSignatures] = useState(false);
  const [compression, setCompression] = useState<CompressionMode>("recommended");
  const [compressionPreview, setCompressionPreview] = useState<CompressionPreview | null>(null);
  const previewCache = useRef<CompressionPreview | null>(null);
  const cancelPreview = useRef<(() => void) | null>(null);
  const [targetSize, setTargetSize] = useState("500");
  const [keepProtection, setKeepProtection] = useState(true);
  const [visiblePassword, setVisiblePassword] = useState<"password" | "current" | "confirmation" | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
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

  const sourceFile = files[0];
  const alreadyUnlocked = unlock && info?.encrypted === false;
  const pageInfos = files.map(file => pageFiles.get(file));
  const pageEncrypted = !security && pageInfos.some(item => item?.info.encrypted);
  const pageSigned = !security && pageInfos.some(item => item?.info.signed);
  const pageReady = security || pageInfos.every(item => item && (!item.info.encrypted || item.info.passwordMatched));
  const pageCount = pageInfos.reduce((total, item) => total + (item?.info.count ?? 0), 0);
  const showRotationPages = rotate && pageReady && pageCount > 1;
  const cannotRemovePages = remove && pageReady && pageCount === 1;
  const effectivePages = rotate && pageCount === 1 ? "" : pages;
  const targetBytes = Number(targetSize) * 1024;
  const targetValid = Number.isSafeInteger(targetBytes) && targetBytes >= 1024 && targetBytes <= 10 * 1024 * 1024;
  const customTarget = compression === "custom" && targetValid ? targetBytes : null;
  const activePreview = matchesPreview(compressionPreview, sourceFile, password, keepProtection, removeSignatures) ? compressionPreview : null;
  const measured = (mode: CompressionMode) => mode === "custom" && (customTarget === null || activePreview?.customTarget !== customTarget) ? undefined : activePreview?.results[mode];
  const selectedPreview = measured(compression);
  const previewAllowed = compress && !!sourceFile && !!info && (!info.signed || removeSignatures) && (!info.encrypted || !!password) && !password.includes("\0") && new TextEncoder().encode(password).length <= 127;
  const previewFailed = !!activePreview?.error && activePreview.customTarget === customTarget;
  const measuring = previewAllowed && !previewFailed && (compressionModes.slice(0, 3).some(mode => !measured(mode)) || (customTarget !== null && !selectedPreview));
  const selectedPending = measuring && !selectedPreview && (compression !== "custom" || targetValid);

  // Run one disposable worker at a time. Store actual output blobs only for the
  // current file, credentials and consent; changing a target retains base modes.
  useEffect(() => {
    if (!compress || !sourceFile || !previewAllowed) return;
    let cancelled = false;
    const previewWorker: { current: Worker | null } = { current: null };
    let timeout: number | undefined;
    let rejectPending: ((reason: Error) => void) | null = null;
    const cancel = () => {
      cancelled = true;
      window.clearTimeout(delay);
      window.clearTimeout(timeout);
      previewWorker.current?.terminate();
      previewWorker.current = null;
      rejectPending?.(new Error("cancelled"));
      rejectPending = null;
    };
    cancelPreview.current = cancel;
    const publish = (next: CompressionPreview) => {
      if (cancelled) return;
      previewCache.current = next;
      setCompressionPreview(next);
    };
    const delay = window.setTimeout(async () => {
      if (cancelled) return;
      const previous = previewCache.current;
      const same = matchesPreview(previous, sourceFile, password, keepProtection, removeSignatures);
      const results: CompressionPreview["results"] = same ? { ...previous.results } : {};
      if (!same || previous?.customTarget !== customTarget) delete results.custom;
      let snapshot: CompressionPreview = { file: sourceFile, password, keepProtection, removeSignatures, results, customTarget, error: "" };
      publish(snapshot);
      const modes: CompressionMode[] = customTarget !== null ? ["custom", "recommended", "lossless", "maximum"] : ["recommended", "lossless", "maximum"];
      for (const mode of modes) {
        if (cancelled) return;
        if (snapshot.results[mode]) continue;
        try {
          const buffer = await sourceFile.arrayBuffer();
          if (cancelled) return;
          const response = await new Promise<WorkerReply>((resolve, reject) => {
            rejectPending = reject;
            const instance = new Worker("/pdf-engine/worker.js");
            previewWorker.current = instance;
            instance.onmessage = (event: MessageEvent<WorkerReply>) => resolve(event.data);
            instance.onerror = () => reject(new Error("engine"));
            instance.onmessageerror = () => reject(new Error("failed"));
            timeout = window.setTimeout(() => reject(new Error("timeout")), 120_000);
            instance.postMessage({ tool: "pdf-compressor", files: [buffer], password, keepProtection, removeSignatures, compression: mode, targetBytes: mode === "custom" ? customTarget : 0 }, [buffer]);
          });
          if (cancelled) return;
          if (!response.ok) {
            if (response.error === "signatureConsent") {
              if (response.pdfInfo) setInfo(response.pdfInfo);
              else setInfo(old => old ? { ...old, signed: true } : old);
            }
            publish({ ...snapshot, error: response.error });
            return;
          }
          snapshot = { ...snapshot, results: { ...snapshot.results, [mode]: previewResult(response, sourceFile.size) } };
          publish(snapshot);
          setInfo(old => old && (old.count !== response.count || old.signed !== Boolean(response.unsigned)) ? { ...old, count: response.count, signed: Boolean(response.unsigned) } : old);
        } catch (reason) {
          publish({ ...snapshot, error: reason instanceof Error && ["engine", "failed", "timeout"].includes(reason.message) ? reason.message : "failed" });
          return;
        } finally {
          window.clearTimeout(timeout);
          rejectPending = null;
          previewWorker.current?.terminate();
          previewWorker.current = null;
        }
      }
    }, 300);
    return () => { cancel(); if (cancelPreview.current === cancel) cancelPreview.current = null; };
  }, [compress, sourceFile, previewAllowed, password, keepProtection, removeSignatures, customTarget]);

  function clearPreview() {
    cancelPreview.current?.();
    previewCache.current = null;
    setCompressionPreview(null);
  }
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
    clearPreview();
    setPageFiles(new Map()); setVisibleFilePassword(null); setAllowUnprotectedMerge(false);
    stop(); setBusy(false); setInspecting(false); setFiles([]); setInfo(null); setRemoveSignatures(false); setVisiblePassword(null); setCurrentPassword(""); setPassword(""); setConfirmation("");
    setPages(""); setRotation("90"); setPreset("A4"); setWidth("210"); setHeight("297");
    setCompression("recommended"); setTargetSize("500"); setKeepProtection(true);
    if (input.current) input.current.value = "";
    invalidate();
  }
  // Inspect page-tool PDFs together; manual verification uses the same worker
  // protocol for just one file. File identity keeps credentials tied to reordering.
  async function inspectPageFiles(selected: File[], candidates: string[], id: number, manual = false) {
    setInspecting(true);
    try {
      const buffers = await Promise.all(selected.map(file => file.arrayBuffer()));
      if (request.current !== id) return;
      const current = new Worker("/pdf-engine/worker.js");
      worker.current = current;
      const failed = (reason: string) => {
        if (request.current !== id) return;
        stop(); setBusy(false); setInspecting(false); setError(reason);
        if (!manual) { setFiles([]); setPageFiles(new Map()); }
      };
      current.onmessage = (event: MessageEvent<PageInspectionReply>) => {
        if (request.current !== id) return;
        const response = event.data;
        if (!response.ok) { failed(response.error); return; }
        if (!Array.isArray(response.items) || response.items.length !== selected.length) { failed("processing"); return; }
        stop(); setBusy(false); setInspecting(false);
        setPageFiles(previous => {
          const next = new Map(previous);
          response.items.forEach((item, index) => next.set(selected[index], { info: item, password: item.passwordMatched || manual ? candidates[index] : "", filenameMatched: !manual && item.encrypted && item.passwordMatched }));
          return next;
        });
        if (manual && response.items.some(item => item.encrypted && !item.passwordMatched)) setError("unlock");
      };
      current.onerror = () => failed("engine");
      current.onmessageerror = () => failed("engine");
      timer.current = window.setTimeout(() => failed("timeout"), 120_000);
      current.postMessage({ tool, inspect: true, files: buffers, passwords: candidates }, buffers);
    } catch {
      if (request.current === id) { stop(); setBusy(false); setInspecting(false); setError("engine"); if (!manual) { setFiles([]); setPageFiles(new Map()); } }
    }
  }
  function verifyPagePassword(file: File) {
    const item = pageFiles.get(file);
    if (busy || !item) return;
    if (item.password.includes("\0") || new TextEncoder().encode(item.password).length > 127) { setError("password"); return; }
    invalidate(); setBusy(true);
    void inspectPageFiles([file], [item.password], ++request.current, true);
  }
  async function choose(incoming: File[]) {
    if (busy || !incoming.length) return;
    clearPreview();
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
      if (rotate) setPages("");
      if (security) {
        setInfo(null); setRemoveSignatures(false); setVisiblePassword(null); setCurrentPassword(""); setKeepProtection(true);
        setPassword(""); setConfirmation(""); setInspecting(true);
        const candidate = filenamePassword(selected[0].name);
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
          if (unlock && response.encrypted && response.signed) setRemoveSignatures(true);
          if (response.encrypted && response.passwordMatched) {
            if (protect) setCurrentPassword(candidate);
            else setPassword(candidate);
          }
        };
        const failed = (reason: string) => {
          if (request.current !== id) return;
          stop(); setBusy(false); setInspecting(false); setFiles([]); setError(reason);
        };
        current.onerror = () => failed("engine");
        current.onmessageerror = () => failed("engine");
        timer.current = window.setTimeout(() => failed("timeout"), 120_000);
        current.postMessage({ tool, inspect: true, files: [buffer], password: candidate }, [buffer]);
      } else {
        setRemoveSignatures(false); setAllowUnprotectedMerge(false); setVisibleFilePassword(null); setKeepProtection(true);
        setPageFiles(previous => new Map(selected.flatMap(file => { const item = previous.get(file); return item ? [[file, item] as const] : []; })));
        const fresh = selected.filter(file => !pageFiles.has(file));
        if (fresh.length) await inspectPageFiles(fresh, fresh.map(file => filenamePassword(file.name)), id);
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
    if (busy || alreadyUnlocked || cannotRemovePages) return;
    invalidate();
    if (!files.length || (merge && files.length < 2)) { setError("files"); return; }
    if (!security && !pageReady) { setError("verifyRequired"); return; }
    if (!security && pageCount > 100) { setError("count"); return; }
    if (pageSigned && !removeSignatures) { setError("signatureConsent"); return; }
    if (merge && pageEncrypted && !allowUnprotectedMerge) { setError("mergeProtectionConsent"); return; }
    if (security && (!info || (unlock && !info.encrypted))) { setError(!info ? "file" : "notLocked"); return; }
    if (security && info?.signed && !removeSignatures) { setError(protect ? "signedProtect" : "signatureConsent"); return; }
    if (compress && compression === "custom" && !targetValid) { setError("compressionSettings"); return; }
    if (security && ([password, currentPassword].some(value => value.includes("\0") || new TextEncoder().encode(value).length > 127) || (protect && (!password || password !== confirmation)))) { setError("password"); return; }
    if (resize && ![Number(width), Number(height)].every(n => Number.isFinite(n) && n >= 20 && n <= 1000)) { setError("dimensions"); return; }
    if ((remove || organize) && !pages.trim()) { setError("pages"); return; }
    if (compress && selectedPreview) { setResult(selectedPreview); setVisiblePassword(null); recordToolSuccess(tool); return; }
    if (compress && selectedPending) return;
    if (compress) cancelPreview.current?.();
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
        if (!response.ok) {
          if (unlock && response.error === "signatureConsent" && info?.signed !== true) {
            setInfo(current => current ? { ...current, signed: true } : current);
            setRemoveSignatures(true);
          }
          if (compress && response.error === "signatureConsent" && response.pdfInfo) setInfo(response.pdfInfo);
          else if ((protect && response.error === "signedProtect") || (compress && response.error === "signatureConsent")) setInfo(current => current ? { ...current, signed: true } : current);
          return;
        }
        setResult(previewResult(response, files.reduce((sum, file) => sum + file.size, 0)));
        recordToolSuccess(tool);
        if (security) setInfo(current => current ? { ...current, count: response.count, passwordMatched: false, signed: compress ? Boolean(response.unsigned) : response.unsigned ? true : current.signed } : current);
        if (!compress) setPassword("");
        setConfirmation(""); setVisiblePassword(null); setCurrentPassword("");
      };
      current.onerror = () => { complete("engine"); };
      current.onmessageerror = () => { complete("failed"); };
      timer.current = window.setTimeout(() => { complete("timeout"); }, 120_000);
      current.postMessage({ tool, files: buffers, pages: effectivePages, rotation: Number(rotation), width: Number(width), height: Number(height), password, confirmation, currentPassword, removeSignatures, keepProtection, compression, targetBytes: Number(targetSize) * 1024, passwords: security ? [] : files.map(file => pageFiles.get(file)?.password ?? ""), allowUnprotectedMerge }, buffers);
    } catch {
      if (request.current === id) { stop(); setBusy(false); setError("engine"); }
    }
  }

  function download() {
    if (!result) return;
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = url; link.download = security && files[0] ? files[0].name.replace(/\.pdf$/i, "") + (compress ? "-compressed" : unlock ? "-unlocked" : info?.encrypted ? "-password-changed" : "-protected") + (result.unsigned ? "-unsigned" : "") + ".pdf" : tool + (result.unsigned ? "-unsigned" : "") + "." + result.extension;
    document.body.appendChild(link);
    try { link.click(); reset(); setDownloaded(true); }
    finally { link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 30_000); }
  }
  const errors: Record<string, string> = { verifyRequired: t.verifyRequired, mergeProtectionConsent: t.mergeProtectionConsent, file: security ? t.securityFile : t.file, signatureConsent: compress ? t.signedCompress : t.signatureConsent, compressionSettings: t.compressionSettings, signatureUnsupported: t.signatureUnsupported, signedProtect: t.signedProtect, files: t.files, count: t.count, pages: t.pagesError, output: t.output, password: t.passwordError, notLocked: t.notLocked, unlock: t.unlock, locked: t.locked, dimensions: t.dimensions, engine: t.engine, processing: t.failed, failed: t.failed, timeout: t.timeout };
  const selectedSize = (selectedPreview ?? (compress ? result : null))?.blob.size;
  const reduction = sourceFile && selectedSize !== undefined ? (1 - selectedSize / sourceFile.size) * 100 : null;
  const compressionLabel = reduction === null ? t.compressionLevel : `${t.compressionLevel} (${Math.abs(reduction).toFixed(2)}% ${reduction < 0 ? t.increaseLabel : t.reductionLabel})`;
  const compressionLabels = { lossless: t.lossless, recommended: t.recommended, maximum: t.maximum, custom: t.customSize };
  const compressionOptions = compressionModes.map(mode => {
    const actual = measured(mode) ?? (mode === compression && result ? result : undefined);
    return { value: mode, label: compressionLabels[mode] + (actual ? ` — ${fileSize(actual.blob.size)}` : "") };
  });
  function pagePasswordField(file: File, item: PageFileState) {
    const shown = visibleFilePassword === file;
    return <div key={files.indexOf(file)} className="image-editor-setting-group">
      <div className="pdf-password-verify-row">
        <Input label={merge ? `${t.currentPassword} — ${file.name}` : t.currentPassword} type={shown ? "text" : "password"} autoComplete="current-password" fullWidth disabled={busy} value={item.password} onChange={event => {
        const value = event.target.value;
        setPageFiles(previous => new Map(previous).set(file, { password: value, filenameMatched: false, info: { ...item.info, count: null, signed: null, passwordMatched: false } }));
        setRemoveSignatures(false); invalidate();
      }} endAddon={<button type="button" className="pdf-password-toggle" disabled={busy} aria-label={shown ? t.hidePassword : t.showPassword} aria-pressed={shown} onClick={() => setVisibleFilePassword(shown ? null : file)}>{shown ? <EyeOffIcon size={18} decorative /> : <EyeIcon size={18} decorative />}</button>} />
      {!item.info.passwordMatched && <Button type="button" size="md" variant="primary" disabled={busy} onClick={() => verifyPagePassword(file)}>{t.verifyPassword}</Button>}
      </div>
      {item.info.passwordMatched && <p className="image-editor-success" role="status"><CheckCircleIcon size={16} color="success" decorative />{item.filenameMatched ? t.filenameMatched : t.passwordVerified}</p>}
    </div>;
  }
  const guidance = merge ? t.merge : split ? t.split : rotate ? t.rotate : remove ? t.remove : organize ? t.organize : resize ? t.resize : unlock ? t.auth : protect ? t.protect : t.compress;

  return (
    <section className="utility-work panel image-editor-maker pdf-workspace" aria-busy={busy}>
      {showTitle && <h2 id={titleId} className="utility-work-title"><ToolIcon toolKey={tool} />{title}</h2>}
      <section className="image-editor-panel pdf-upload-panel">
        <h3 className="image-editor-panel-heading"><UploadIcon size={18} decorative />{merge ? t.mergeUpload : t.upload}</h3>
        <div className="pdf-dropzone" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); if (!busy) void choose(Array.from(event.dataTransfer.files)); }}>
          <FileTextIcon size={32} color="danger" decorative />
          <strong>{t.drop}</strong>
          <input id={fileId} ref={input} type="file" accept=".pdf,application/pdf" multiple={merge} disabled={busy} hidden onChange={event => { const incoming = Array.from(event.currentTarget.files ?? []); event.currentTarget.value = ""; void choose(incoming); }} />
          <Button type="button" disabled={busy} onClick={() => input.current?.click()}>{t.upload}</Button>
          <p id={hint} className="image-editor-hint">{security ? t.securityLimit : merge ? t.mergeLimit : t.limit}</p>
        </div>
        {files.length > 0 && <div className="pdf-file-list">
          {files.map((file, index) => { const fileInfo = security ? info : pageFiles.get(file)?.info; return <div className="pdf-file-row" key={index + ":" + file.name + ":" + file.lastModified}>
            <FileTextIcon size={20} color="danger" decorative />
            <div className="pdf-file-name"><strong>{file.name}</strong><small>{fileSize(file.size)}{fileInfo?.count != null ? ` · ${fileInfo.count} ${fileInfo.count === 1 ? t.page : t.pages}` : ` · ${inspecting ? t.inspecting : t.pagesLocked}`}</small>{fileInfo && <small>{fileInfo.encrypted ? t.encrypted : t.unencrypted}{fileInfo.signed ? ` · ${t.signed}` : ` · ${fileInfo.signed === null ? t.signatureUnknown : t.notSigned}`}</small>}</div>
            <div className="pdf-file-actions">
              {merge && <><Button size="sm" type="button" variant="outline" disabled={busy || index === 0} aria-label={t.up} onClick={() => move(index, -1)}>↑</Button><Button size="sm" type="button" variant="outline" disabled={busy || index === files.length - 1} aria-label={t.down} onClick={() => move(index, 1)}>↓</Button></>}
              <Button size="sm" type="button" variant="outline" disabled={busy} aria-label={t.delete} onClick={() => { if (security) reset(); else { setFiles(current => current.filter((_, i) => i !== index)); setPageFiles(previous => { const next = new Map(previous); next.delete(file); return next; }); setVisibleFilePassword(null); setRemoveSignatures(false); setAllowUnprotectedMerge(false); invalidate(); } }}>×</Button>
            </div>
          </div>; })}
        </div>}
      </section>
      <div className="image-editor-media-grid image-editor-settings-result-grid">
        <form className="image-editor-settings image-editor-panel" noValidate onSubmit={calculate}>
          <h3 className="image-editor-panel-heading">{t.settings}</h3>
          {!alreadyUnlocked && !cannotRemovePages && (!rotate || showRotationPages) && <p className="image-editor-hint">{guidance}</p>}
          {cannotRemovePages && <Alert color="warning" size="sm" icon={<AlertCircleIcon size={20} color="warning" decorative />}>{t.singlePageRemoval}</Alert>}
          {alreadyUnlocked && <Alert color="success" size="sm" icon={<CheckCircleIcon size={20} color="success" decorative />}>{t.alreadyUnlocked}</Alert>}
          {!cannotRemovePages && (merge || split || rotate || remove || organize) && <p className="image-editor-hint">{t.structure}</p>}
          {!cannotRemovePages && (split || showRotationPages || remove || organize) && <Input label={split ? t.groups : organize ? t.order : t.range} placeholder={split ? "1-3;4-6" : organize ? "3,1,2" : "1,3-5"} fullWidth disabled={busy} value={pages} onChange={event => { setPages(event.target.value); invalidate(); }} />}
          {rotate && <div className="pdf-rotation-field">
            <span className="shivanya-input-label">{t.rotation}</span>
            <div className="pdf-rotation-options" role="group" aria-label={t.rotation}>
              {[{ value: "270", label: t.rotateLeft }, { value: "180", label: t.rotateHalf }, { value: "90", label: t.rotateRight }].map(option => <Button key={option.value} type="button" size="md" variant={rotation === option.value ? "primary" : "outline"} aria-pressed={rotation === option.value} disabled={busy} onClick={() => { setRotation(option.value); invalidate(); }} startIcon={<span className="pdf-rotation-direction-icon" style={{ transform: `rotate(${option.value}deg)` }}><FileTextIcon size={20} decorative /></span>}>{option.label}</Button>)}
            </div>
          </div>}
          {resize && <>
            <Select label={t.preset} fullWidth disabled={busy} value={preset} options={[...Object.keys(sizes).map(value => ({ value, label: value })), { value: "custom", label: t.custom }]} onChange={event => changePreset(event.target.value)} />
            <div className="image-editor-fields">
              <Input label={t.width} type="number" min="20" max="1000" step="any" fullWidth disabled={busy} value={width} onChange={event => { setWidth(event.target.value); setPreset("custom"); invalidate(); }} />
              <Input label={t.height} type="number" min="20" max="1000" step="any" fullWidth disabled={busy} value={height} onChange={event => { setHeight(event.target.value); setPreset("custom"); invalidate(); }} />
            </div>
          </>}
          {!security && !cannotRemovePages && <>
            {files.map(file => { const item = pageFiles.get(file); return item?.info.encrypted ? pagePasswordField(file, item) : null; })}
            {pageEncrypted && !merge && <Checkbox size="sm" label={t.keepProtection} checked={keepProtection} disabled={busy} onChange={event => { setKeepProtection(event.target.checked); invalidate(); }} />}
            {pageEncrypted && !merge && <p className="image-editor-hint">{keepProtection ? t.pageProtected : t.pageUnprotected}</p>}
            {pageEncrypted && merge && <><Alert color="warning" size="sm" icon={<AlertCircleIcon size={20} color="warning" decorative />}>{t.mergeProtectionConsent}</Alert><Checkbox size="sm" label={t.allowUnprotectedMerge} checked={allowUnprotectedMerge} disabled={busy} onChange={event => { setAllowUnprotectedMerge(event.target.checked); invalidate(); }} /></>}
            {pageSigned && <><Alert color="danger" size="sm" icon={<AlertCircleIcon size={20} color="danger" decorative />}>{t.pageSigned}</Alert><Checkbox size="sm" label={t.removeSignatures} checked={removeSignatures} disabled={busy} onChange={event => { setRemoveSignatures(event.target.checked); invalidate(); }} /></>}
            {pageCount > 100 && <Alert color="danger" size="sm">{t.count}</Alert>}
          </>}

          {compress && <>
            <Select label={compressionLabel} fullWidth disabled={busy} value={compression} options={compressionOptions} onChange={event => { setCompression(event.target.value as CompressionMode); invalidate(); }} />
            {compression === "custom" && <Input label={t.targetSize} type="number" min="1" max="10240" step="1" fullWidth disabled={busy} value={targetSize} onChange={event => { setTargetSize(event.target.value); invalidate(); }} />}
            {selectedSize !== undefined && <p className="image-editor-hint">{t.measuredSize}: {fileSize(selectedSize)}{compression === "custom" && (selectedPreview ?? result)?.targetMet === false ? ` · ${t.targetMissed}` : ""}</p>}
            {measuring && <p className="image-editor-hint" role="status">{t.measuring}</p>}
            {sourceFile && info?.encrypted && !password && <p className="image-editor-hint">{t.previewPassword}</p>}
            {info?.signed && !removeSignatures && <p className="image-editor-hint">{t.previewConsent}</p>}
            {previewFailed && previewAllowed && <p className="image-editor-hint" role="status">{(activePreview?.error && errors[activePreview.error]) || t.previewUnavailable}</p>}
            {compression !== "lossless" && <p className="image-editor-hint">{t.compressionHint}</p>}
          </>}
          {security && !alreadyUnlocked && (!unlock || info?.encrypted) && <>
            {info?.encrypted && info.passwordMatched && <p className="image-editor-success" role="status">{t.filenameMatched}</p>}
            {info?.encrypted && !info.passwordMatched && <p className="image-editor-hint">{t.filenameNotMatched}</p>}
            {protect && info?.encrypted && <Input label={t.currentPassword} type={visiblePassword === "current" ? "text" : "password"} autoComplete={"current-password"} fullWidth disabled={busy} value={currentPassword}
              onChange={event => { setCurrentPassword(event.target.value); if (info) setInfo({ ...info, passwordMatched: false }); invalidate(); }}
              endAddon={<button type="button" className="pdf-password-toggle" disabled={busy} aria-label={visiblePassword === "current" ? t.hidePassword : t.showPassword} aria-pressed={visiblePassword === "current"} onClick={() => setVisiblePassword(visiblePassword === "current" ? null : "current")}>{visiblePassword === "current" ? <EyeOffIcon size={18} decorative /> : <EyeIcon size={18} decorative />}</button>} />}
            {(!compress || info?.encrypted) && <Input label={compress ? t.currentPassword : unlock ? t.existing : info?.encrypted ? t.newPassword : t.password} type={visiblePassword === "password" ? "text" : "password"} autoComplete={unlock || compress ? "current-password" : "new-password"} fullWidth disabled={busy} value={password}
              onChange={event => { if (compress) clearPreview(); setPassword(event.target.value); if ((unlock || compress) && info) setInfo({ ...info, passwordMatched: false }); invalidate(); }}
              endAddon={<button type="button" className="pdf-password-toggle" disabled={busy} aria-label={visiblePassword === "password" ? t.hidePassword : t.showPassword} aria-pressed={visiblePassword === "password"} onClick={() => setVisiblePassword(visiblePassword === "password" ? null : "password")}>{visiblePassword === "password" ? <EyeOffIcon size={18} decorative /> : <EyeIcon size={18} decorative />}</button>} />}
            {compress && info?.encrypted && <Checkbox size="sm" label={t.keepProtection} checked={keepProtection} disabled={busy} onChange={event => { clearPreview(); setKeepProtection(event.target.checked); invalidate(); }} />}
            {protect && <Input label={t.confirm} type={visiblePassword === "confirmation" ? "text" : "password"} autoComplete={"new-password"} fullWidth disabled={busy} value={confirmation}
              onChange={event => { setConfirmation(event.target.value); invalidate(); }}
              endAddon={<button type="button" className="pdf-password-toggle" disabled={busy} aria-label={visiblePassword === "confirmation" ? t.hidePassword : t.showPassword} aria-pressed={visiblePassword === "confirmation"} onClick={() => setVisiblePassword(visiblePassword === "confirmation" ? null : "confirmation")}>{visiblePassword === "confirmation" ? <EyeOffIcon size={18} decorative /> : <EyeIcon size={18} decorative />}</button>} />}
            {(protect || compress) && info?.signed && <Alert className="utility-validation-alert" color="danger" size="sm" icon={<AlertCircleIcon size={20} color="current" decorative />}>{compress ? t.signedCompress : t.signedProtect}</Alert>}
            {(unlock || ((protect || compress) && info?.signed)) && <Checkbox size="sm" label={t.removeSignatures} checked={removeSignatures} disabled={busy} onChange={event => { if (compress) clearPreview(); setRemoveSignatures(event.target.checked); invalidate(); }} />}
            {!compress && <p className="image-editor-hint">{unlock ? t.signatureWarning : t.protectWarning}</p>}
          </>}
          {error && !alreadyUnlocked && !cannotRemovePages && !(info?.signed && ((protect && error === "signedProtect") || (compress && error === "signatureConsent"))) && <Alert className="utility-validation-alert" color="danger" size="sm" icon={<AlertCircleIcon size={20} color="current" decorative />}>{errors[error] || t.failed}</Alert>}
          <div className="image-editor-output-row">
            <Button type="button" variant="outline" fullWidth onClick={reset}>{t.reset}</Button>
            {!alreadyUnlocked && <Button type="submit" fullWidth disabled={busy || cannotRemovePages || (!security && (!pageReady || pageCount > 100 || (pageSigned && !removeSignatures) || (merge && pageEncrypted && !allowUnprotectedMerge))) || (compress && selectedPending) || files.length < (merge ? 2 : 1) || (security && (!info || (unlock && !info.encrypted) || ((protect || compress) && info.signed === true && !removeSignatures)))}>{busy ? inspecting ? t.inspecting : t.processing : compress && selectedPending ? t.measuring : unlock ? t.unlockAction : protect ? info?.encrypted ? t.changePasswordAction : t.protectAction : compress ? t.compressAction : resize ? t.resizeAction : merge ? t.mergeAction : rotate ? t.rotateAction : t.run}</Button>}
          </div>
        </form>
        {result && <section className="image-editor-panel image-editor-result pdf-result-panel">
          <h3 className="image-editor-panel-heading"><FileTextIcon size={18} color={result.extension === "pdf" ? "danger" : "current"} decorative />{t.result}</h3>
          {rotate && sourceFile && pageInfos[0] ? <RotationPagePreview key={`${sourceFile.name}:${sourceFile.lastModified}:${sourceFile.size}:${effectivePages}:${rotation}:${removeSignatures}`} file={sourceFile} password={pageInfos[0].password} pages={effectivePages} rotation={rotation} removeSignatures={removeSignatures} t={t} /> : (
            <div className={`pdf-result-icon${result.extension === "pdf" ? " pdf-result-icon-document" : ""}`}><FileTextIcon size={54} color={result.extension === "pdf" ? "danger" : "current"} decorative /><strong>{result.extension.toUpperCase()}</strong></div>
          )}
          {result.unsigned && <p className="image-editor-hint">{t.unsignedResult}</p>}
          {!compress && <p className="image-editor-hint">{(protect || (!security && result.protectedOutput)) ? t.encrypted : t.unencrypted}</p>}
          <dl className="pdf-result-details">
            <div><dt>{t.pages}</dt><dd>{result.count}</dd></div>
            {Boolean(result.parts) && <div><dt>{t.parts}</dt><dd>{result.parts}</dd></div>}
            <div><dt>{t.original}</dt><dd>{fileSize(result.original)}</dd></div>
            <div><dt>{compress ? t.compressed : t.size}</dt><dd>{fileSize(result.blob.size)}</dd></div>
            {compress && <div><dt>{t.reduction}</dt><dd>{((1 - result.blob.size / result.original) * 100).toFixed(1)}%</dd></div>}
          </dl>
          {compress && <>
            <div className="pdf-compression-meter"><span>{t.compressed}</span><progress aria-label={t.compressed} value={result.blob.size} max={Math.max(result.original, result.blob.size)} /></div>
            <p className="image-editor-hint">{result.protectedOutput ? t.encrypted : t.unencrypted}</p>
            {result.targetMet === true && <p className="image-editor-success" role="status">{t.targetMet}</p>}
          </>}
          {compress && result.targetMet === false ? <Alert className="utility-validation-alert" color="warning" size="sm" icon={<AlertCircleIcon size={20} color="current" decorative />}>{t.targetMissed}</Alert> : <p className={result.reduced === false ? "image-editor-hint" : "image-editor-success image-editor-result-status"} role="status">
            {result.reduced !== false && <CheckCircleIcon size={18} color="success" decorative />}{result.reduced === false ? t.noReduction : result.reduced ? t.reduced : t.ready}
          </p>}
          <Button fullWidth onClick={download} startIcon={<DownloadIcon size={18} decorative />}>{t.download} {result.extension.toUpperCase()}</Button>
        </section>}
      </div>
      {downloaded && <p className="image-editor-success" role="status"><CheckCircleIcon size={18} color="success" decorative />{t.downloaded}</p>}
      <p className="image-editor-hint">{t.privacy}</p>
    </section>
  );
}
