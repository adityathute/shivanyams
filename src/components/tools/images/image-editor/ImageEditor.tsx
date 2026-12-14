/* File Location: shivanyams/src/components/tools/images/image-editor/ImageEditor.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 069e3a0d8a96b51cfc69005db6da1370edd803cb
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared browser-only image editor (passport, signature, compressor, converter, resizer, sheet, AI portrait background remover, basic scanner and single-image PDF); fixed 4×6 landscape 8/portrait 12 and A4 half/full sheet presets with localized controls, preview and print metadata; one file up to 2 MB, extension and content validation, temporary object URLs released on download/reset/unmount. SDK FileUpload, ImageCropper, Button, Input, Select, IconButton, Alert and existing icons including ImageIcon; shared ToolIcon and tool title. Responsive bordered media/settings/result panels with conditional equal-column layout, adaptive crop frame, capture-phase wheel zoom/scroll blocking scoped to cropper, separate editable example defaults, original image dimensions, segmented units, collapsible PX density settings and full-space aspect-preserving result preview. Image to PDF retains its image preview and shows a red SDK FileTextIcon and PDF format label; other image tools remain unchanged. Runtime checks pending.
 */
"use client";

import { recordToolSuccess } from "../../../../lib/portal-activity";

import { useCallback, useEffect, useRef, useState, type FormEvent, type CSSProperties } from "react";
import { Alert, AlertCircleIcon, Button, CheckCircleIcon, ChevronDownIcon, CropIcon, DownloadIcon, FileTextIcon, FileUpload, IconButton, ImageCropper, ImageIcon, InfoCircleIcon, Input, RefreshIcon, Select, SettingsIcon, ShieldCheckIcon, UploadIcon, type CropArea, type CropPoint } from "shivanya-ui";
import { usePortalLanguage } from "../../../portal/context/PortalLanguageContext";
import { ToolIcon } from "../../icons";
import { titles } from "../../utilities";
import { DEFAULT_DPI, jpegToPdf, MAX_SOURCE_BYTES, validateImageFile, loadPhoto, photoSettings, pixelDimensions, processPhoto, sheetLayout, backgroundColors, type BackgroundColor, type SheetPreset, type PhotoFormat, type PhotoSettings, type PhotoUnit } from "./imageProcessing";
import { imageEditorCopy } from "./imageEditorCopy";
import "../../utilities.css";
import "./ImageEditor.css";

type Source = { file: File; url: string; width: number; height: number };
export type ImageTool = "passport-photo" | "signature" | "image-compressor" | "image-converter" | "image-resizer" | "passport-sheet" | "background-remover" | "document-scanner" | "image-to-pdf";
const defaults: Record<ImageTool, { width: string; height: string; min: string; max: string }> = {
  "passport-photo": { width: "200", height: "230", min: "5", max: "20" },
  signature: { width: "140", height: "60", min: "1", max: "10" },
  "image-compressor": { width: "800", height: "600", min: "5", max: "100" },
  "image-converter": { width: "800", height: "600", min: "1", max: "10240" },
  "image-resizer": { width: "800", height: "600", min: "5", max: "100" },
  "passport-sheet": { width: "413", height: "531", min: "1", max: "10240" },
  "background-remover": { width: "800", height: "600", min: "1", max: "10240" },
  "document-scanner": { width: "1240", height: "1754", min: "1", max: "10240" },
  "image-to-pdf": { width: "800", height: "600", min: "1", max: "10240" },
};
type Result = { blob: Blob; url: string; settings: PhotoSettings };
const initialCrop = { x: 0, y: 0 };
const formatOptions = [{ value: "image/jpeg", label: "JPG" }, { value: "image/png", label: "PNG" }, { value: "image/webp", label: "WEBP" }];
const unitOptions = ["px", "cm", "mm"].map(value => ({ value, label: value.toUpperCase() }));
const fileSize = (bytes: number) => bytes >= 1024 * 1024 ? (bytes / (1024 * 1024)).toFixed(2) + " MB" : (bytes / 1024).toFixed(2) + " KB";

export function ImageEditor({ tool, titleId, showTitle = true }: { tool: ImageTool; titleId?: string; showTitle?: boolean }) {
  const { language } = usePortalLanguage();
  const t = imageEditorCopy[language];
  const preset = defaults[tool];
  const signature = tool === "signature";
  const pdf = tool === "image-to-pdf";
  const fullImage = tool === "image-compressor" || tool === "image-converter" || tool === "background-remover" || pdf;
  const sheet = tool === "passport-sheet";
  const background = tool === "background-remover";
  const scanner = tool === "document-scanner";
  const sizeRange = !sheet && !background && !scanner && !pdf && tool !== "image-converter";
  const general = tool !== "passport-photo" && !signature;
  const action = background ? t.removeBackground : sheet ? t.sheetGenerate : pdf ? t.createPdf : signature ? t.resizeSignature : general ? t.generate : t.resize;
  const title = titles[tool][language === "mr" ? 1 : language === "hi" ? 2 : 0];
  const [source, setSource] = useState<Source | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [width, setWidth] = useState<string>(preset.width);
  const [height, setHeight] = useState<string>(preset.height);
  const [unit, setUnit] = useState<PhotoUnit>("px");
  const [dpi, setDpi] = useState(String(DEFAULT_DPI));
  const [advanced, setAdvanced] = useState(false);
  const showDpi = !sheet && (unit !== "px" || advanced);
  const [minimum, setMinimum] = useState<string>(preset.min);
  const [maximum, setMaximum] = useState<string>(preset.max);
  const [format, setFormat] = useState<PhotoFormat>(background ? "image/png" : "image/jpeg");
  const [backgroundColor, setBackgroundColor] = useState<BackgroundColor>("transparent");
  const [modelStage, setModelStage] = useState<"loading" | "segmenting" | null>(null);
  const [sheetPaper, setSheetPaper] = useState<"4x6" | "a4">("4x6");
  const [smallSheet, setSmallSheet] = useState<"4x6-8" | "4x6-12">("4x6-8");
  const [a4Sheet, setA4Sheet] = useState<"a4-half" | "a4-full">("a4-half");
  const sheetPreset: SheetPreset = sheetPaper === "4x6" ? smallSheet : a4Sheet;
  const printLayout = sheetLayout(sheetPreset);
  const printSize = (value: number) => (value * 25.4 / DEFAULT_DPI).toFixed(1);
  const [crop, setCrop] = useState<CropPoint>(initialCrop);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [area, setArea] = useState<{ pixels: CropArea; key: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [uploadKey, setUploadKey] = useState(0);
  const [downloaded, setDownloaded] = useState(false);
  const request = useRef(0);
  const sourceUrl = useRef<string | null>(null);
  const resultUrl = useRef<string | null>(null);
  const cropFrame = useRef<HTMLDivElement>(null);

  useEffect(() => () => {
    request.current++;
    if (sourceUrl.current) URL.revokeObjectURL(sourceUrl.current);
    if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
  }, []);

  // Intercept wheel events before the SDK's inner cropper handles wheel zoom.
  // Keep drag, touch and slider controls available; do not lock page scrolling.
  useEffect(() => {
    const frame = cropFrame.current;
    if (!frame || !source) return;
    const preventScroll = (event: WheelEvent) => {
      if (event.cancelable) event.preventDefault();
      event.stopPropagation();
    };
    frame.addEventListener("wheel", preventScroll, { capture: true, passive: false });
    return () => frame.removeEventListener("wheel", preventScroll, true);
  }, [source]);

  const invalidate = useCallback(() => {
    if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
    resultUrl.current = null;
    setResult(null);
    setError("");
    setDownloaded(false);
  }, []);

  function clearSource() {
    request.current++;
    if (sourceUrl.current) URL.revokeObjectURL(sourceUrl.current);
    sourceUrl.current = null;
    setSource(null);
    setBusy(false);
    setModelStage(null);
    setCrop(initialCrop); setZoom(1); setRotation(0); setArea(null);
    setUploadKey(key => key + 1);
    invalidate();
  }

  async function choosePhoto(files: File[]) {
    clearSource();
    if (!files.length) return;
    if (files.length !== 1) { setError("multiple"); return; }
    const file = files[0];
    const id = request.current;
    setBusy(true);
    try {
      await validateImageFile(file);
      if (request.current !== id) return;
      const url = URL.createObjectURL(file);
      sourceUrl.current = url;
      const image = await loadPhoto(url);
      if (request.current === id) {
        setSource({ file, url, width: image.naturalWidth, height: image.naturalHeight });
        if (fullImage || tool === "image-resizer") {
          setUnit("px"); setWidth(String(image.naturalWidth)); setHeight(String(image.naturalHeight));
        }
      }
    } catch (reason) {
      if (request.current === id) {
        if (sourceUrl.current) URL.revokeObjectURL(sourceUrl.current);
        sourceUrl.current = null;
        setError(reason instanceof Error ? reason.message : "source");
      }
    } finally {
      if (request.current === id) setBusy(false);
    }
  }

  let pixels: { width: number; height: number } | null = null;
  try { pixels = pixelDimensions(Number(width), Number(height), unit, Number(dpi)); } catch { /* validate on submit */ }
  const aspect = sheet ? 35 / 45 : pixels ? pixels.width / pixels.height : Number(preset.width) / Number(preset.height);
  const cropStyle = { "--image-editor-workspace-aspect": Math.min(2.5, Math.max(0.85, aspect)) } as CSSProperties;
  const cropKey = (source?.url ?? "") + ":" + aspect + ":" + rotation;
  const complete = useCallback((_percent: CropArea, cropPixels: CropArea) => {
    setArea({ pixels: cropPixels, key: cropKey });
  }, [cropKey]);
  const changeCrop = useCallback((value: CropPoint) => { setCrop(value); invalidate(); }, [invalidate]);
  const changeZoom = useCallback((value: number) => { setZoom(value); invalidate(); }, [invalidate]);
  function rotate(amount: number) {
    setRotation(value => (value + amount + 360) % 360);
    setCrop(initialCrop); setArea(null); invalidate();
  }

  function changeUnit(next: PhotoUnit) {
    if (next === unit) return;
    if (pixels) {
      const resolution = Number.isInteger(Number(dpi)) && Number(dpi) >= 72 && Number(dpi) <= 1200 ? Number(dpi) : DEFAULT_DPI;
      const factor = next === "px" ? 1 : (next === "cm" ? 2.54 : 25.4) / resolution;
      setWidth(String(Number((pixels.width * factor).toFixed(4))));
      setHeight(String(Number((pixels.height * factor).toFixed(4))));
    }
    setUnit(next); invalidate();
  }

  async function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    invalidate();
    if (!source) { setError("crop"); return; }
    let settings: PhotoSettings;
    try {
      if (!fullImage && (!area || area.key !== cropKey)) throw new Error("crop");
      settings = sheet
        ? photoSettings(String(printLayout.photoWidth), String(printLayout.photoHeight), "px", String(DEFAULT_DPI), "1", "10240", "image/jpeg")
        : photoSettings(fullImage ? String(source.width) : width, fullImage ? String(source.height) : height, fullImage ? "px" : unit, dpi, sizeRange ? minimum : "1", sizeRange ? maximum : "10240", background ? (backgroundColor === "transparent" ? "image/png" : "image/jpeg") : pdf ? "image/jpeg" : format);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "processing";
      if (message === "dpi" && unit === "px") setAdvanced(true);
      setError(message);
      return;
    }
    const id = ++request.current;
    setBusy(true);
    try {
      const processed = await processPhoto(source.url, fullImage ? { x: 0, y: 0, width: source.width, height: source.height } : area!.pixels, fullImage ? 0 : rotation, settings, { mode: sheet ? "sheet" : background ? "background" : scanner ? "scan" : sizeRange ? "range" : "convert", ...(background ? { backgroundColor, onModelStage: (stage: "loading" | "segmenting") => { if (request.current === id) setModelStage(stage); } } : {}), ...(sheet ? { sheetPreset } : {}) });
      const previewBlob = processed.blob;
      const blob = pdf ? await jpegToPdf(previewBlob, processed.width, processed.height) : previewBlob;
      settings = { ...settings, width: processed.width, height: processed.height };
      if (id !== request.current) return;
      const url = URL.createObjectURL(previewBlob);
      resultUrl.current = url;
      setResult({ blob, url, settings });
      recordToolSuccess(tool);
    } catch (reason) {
      if (id === request.current) setError(reason instanceof Error ? reason.message : "processing");
    } finally {
      if (id === request.current) { setBusy(false); setModelStage(null); }
    }
  }

  function reset() {
    clearSource();
    setWidth(preset.width); setHeight(preset.height); setUnit("px"); setDpi(String(DEFAULT_DPI)); setAdvanced(false);
    setMinimum(preset.min); setMaximum(preset.max); setFormat(background ? "image/png" : "image/jpeg"); setBackgroundColor("transparent"); setModelStage(null);
    setSheetPaper("4x6"); setSmallSheet("4x6-8"); setA4Sheet("a4-half");
  }

  function download() {
    if (!result) return;
    // A separate short-lived URL lets the browser initiate its download even
    // after the preview and source URLs are immediately released.
    const downloadUrl = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = tool + "-" + result.settings.width + "x" + result.settings.height + "." + (pdf ? "pdf" : result.settings.format === "image/jpeg" ? "jpg" : result.settings.format.split("/")[1]);
    document.body.appendChild(link);
    try {
      link.click();
      clearSource();
      setDownloaded(true);
    } finally {
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 30_000);
    }
  }

  const errorMessages: Record<string, string> = { source: t.source, multiple: t.multiple, fileType: t.fileType, fileSize: t.fileSize, dimensions: t.dimensionsError, dpi: t.dpiError, range: t.rangeError, crop: t.cropError, rangeUnreachable: t.rangeUnreachable, format: t.formatError, processing: t.processingError, modelLoad: t.modelLoadError, modelMask: t.modelMaskError, noPerson: t.noPerson, sheet: t.sheetError };
  const uploadError = ["source", "multiple", "fileType", "fileSize"].includes(error);
  const alert = error ? <Alert className="utility-validation-alert" color="danger" size="sm" icon={<AlertCircleIcon size={20} color="current" decorative />}>{errorMessages[error] || t.processingError}</Alert> : null;
  return (
    <section className="utility-work panel image-editor-maker" aria-busy={busy}>
      {showTitle && <h2 id={titleId} className="utility-work-title"><ToolIcon toolKey={tool} />{title}</h2>}
      <div className="image-editor-media-grid">
        <section className="image-editor-upload image-editor-panel" aria-label={signature ? t.uploadSignature : general && !sheet ? t.uploadImage : t.upload} onDropCapture={event => {
          if (event.dataTransfer.files.length > 1) {
            event.preventDefault();
            event.stopPropagation();
            if (!busy) { clearSource(); setError("multiple"); }
          }
        }}>
          <h3 className="image-editor-panel-heading"><UploadIcon size={18} decorative />{signature ? t.uploadSignature : general && !sheet ? t.uploadImage : t.upload}</h3>
          <FileUpload key={uploadKey} accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" multiple={false} maxFiles={1} maxFileSize={MAX_SOURCE_BYTES} minFileSize={1} preview={false} disabled={busy}
            files={source ? [source.file] : []} onChange={files => void choosePhoto(files)} onError={message => { clearSource(); setError(message === "File is too large." ? "fileSize" : "source"); }}>
            <UploadIcon size={30} color="current" decorative />
            <strong>{signature ? t.uploadSignature : general && !sheet ? t.uploadImage : t.upload}</strong><span>{t.drop}</span><span className="image-editor-choose">{t.choose}</span><small>{t.accepted}</small>
          </FileUpload>
          {source && <p className="image-editor-hint image-editor-source-size">{t.originalDimensions}: {source.width} × {source.height} PX</p>}
          {uploadError && alert}
        </section>
        {source && !fullImage && (
          <section className="image-editor-crop image-editor-panel" aria-label={signature ? t.cropSignature : general && !sheet ? t.cropImage : t.crop}>
            <div className="image-editor-heading image-editor-panel-heading">
              <h3><CropIcon size={18} decorative />{signature ? t.cropSignature : general && !sheet ? t.cropImage : t.crop}</h3>
              <div className="image-editor-rotate">
                <IconButton size="md" variant="outline" aria-label={t.rotateLeft} title={t.rotateLeft} disabled={busy} onClick={() => rotate(-90)}><span className="image-editor-rotate-left"><RefreshIcon size={18} decorative /></span></IconButton>
                <IconButton size="md" variant="outline" aria-label={t.rotateRight} title={t.rotateRight} disabled={busy} onClick={() => rotate(90)}><RefreshIcon size={18} decorative /></IconButton>
              </div>
            </div>
            <div ref={cropFrame} style={cropStyle} className={`image-editor-crop-frame${busy ? " image-editor-crop-busy" : ""}`} inert={busy}>
              <ImageCropper image={source.url} crop={crop} zoom={zoom} rotation={rotation} aspectRatio={aspect} cropShape="rect" showGrid
                onCropChange={changeCrop} onZoomChange={changeZoom} onCropComplete={complete} />
            </div>
            <p className="image-editor-hint image-editor-crop-hint">{t.zoom}</p>
          </section>
        )}
      </div>
      {downloaded && <p className="image-editor-success" role="status"><CheckCircleIcon size={18} decorative />{t.downloaded}</p>}
      <div className="image-editor-media-grid image-editor-settings-result-grid">
        <form className="image-editor-settings image-editor-panel" onSubmit={calculate} noValidate>
          <h3 className="image-editor-panel-heading"><SettingsIcon size={18} decorative />{t.settings}</h3>
          <p className="image-editor-hint">{sheet ? t.sheetNote : background ? t.backgroundNote : scanner ? t.scanNote : pdf ? t.pdfNote : fullImage ? t.keepDimensions : t.customSettings}</p>
          <div className="image-editor-settings-grid">
            {sheet && <div className="image-editor-setting-group image-editor-sheet-settings">
              <h3 className="image-editor-setting-heading">{t.sheetPaper}</h3>
              <div className="image-editor-unit-switch image-editor-sheet-paper" role="group" aria-label={t.sheetPaper}>
                <button type="button" aria-pressed={sheetPaper === "4x6"} disabled={busy} onClick={() => { setSheetPaper("4x6"); invalidate(); }}>4 × 6 {t.sheetInch}</button>
                <button type="button" aria-pressed={sheetPaper === "a4"} disabled={busy} onClick={() => { setSheetPaper("a4"); invalidate(); }}>A4</button>
              </div>
              <h3 className="image-editor-setting-heading">{sheetPaper === "4x6" ? t.sheetPhotos : t.sheetArea}</h3>
              <div className="image-editor-sheet-options" role="group" aria-label={sheetPaper === "4x6" ? t.sheetPhotos : t.sheetArea}>
                {(sheetPaper === "4x6" ? ["4x6-8", "4x6-12"] as const : ["a4-half", "a4-full"] as const).map(option => {
                  const layout = sheetLayout(option);
                  const selected = sheetPreset === option;
                  const heading = option === "a4-half" ? t.sheetHalf : option === "a4-full" ? t.sheetFull : `${layout.count} ${t.sheetPhotoLabel}`;
                  const subheading = sheetPaper === "a4" ? `${layout.count} ${t.sheetPhotoLabel}` : layout.landscape ? t.sheetLandscape : t.sheetPortrait;
                  return <button key={option} type="button" aria-pressed={selected} disabled={busy} onClick={() => {
                    if (option === "4x6-8" || option === "4x6-12") setSmallSheet(option); else setA4Sheet(option);
                    invalidate();
                  }}>
                    <svg viewBox={`0 0 ${layout.width} ${layout.height}`} aria-hidden="true" focusable="false">
                      <rect width={layout.width} height={layout.height} fill="#fff" stroke="#94a3b8" strokeWidth="12" />
                      {Array.from({ length: layout.count }, (_, index) => <rect key={index} x={layout.x + index % layout.columns * (layout.photoWidth + layout.gap)} y={layout.y + Math.floor(index / layout.columns) * (layout.photoHeight + layout.gap)} width={layout.photoWidth} height={layout.photoHeight} fill="#bfdbfe" stroke="#60a5fa" strokeWidth="8" />)}
                    </svg>
                    <strong>{heading}</strong><small>{subheading}</small>
                    {selected && <CheckCircleIcon size={16} color="current" decorative />}
                  </button>;
                })}
              </div>
              <dl className="image-editor-sheet-details">
                <div><dt>{t.sheetPhotos}</dt><dd>{printLayout.count}</dd></div>
                <div><dt>{t.sheetOrientation}</dt><dd>{printLayout.landscape ? t.sheetLandscape : t.sheetPortrait}</dd></div>
                <div><dt>{t.sheetPhotoSize}</dt><dd>{printSize(printLayout.photoWidth)} × {printSize(printLayout.photoHeight)} mm</dd></div>
                <div><dt>{t.outputDimensions}</dt><dd>{printLayout.width} × {printLayout.height} PX</dd></div>
                <div><dt>{t.dpi}</dt><dd>{DEFAULT_DPI} DPI</dd></div>
                <div><dt>{t.format}</dt><dd>JPG</dd></div>
              </dl>
              <p className="image-editor-hint">{t.sheetPrintNote}</p>
            </div>}
            {!fullImage && !sheet && <div className="image-editor-setting-group">
              <h3 className="image-editor-setting-heading">{t.dimensions}</h3>
              <div className="image-editor-unit-switch" role="group" aria-label={t.unit}>
                {unitOptions.map(option => (
                  <button key={option.value} type="button" aria-pressed={unit === option.value} disabled={busy} onClick={() => changeUnit(option.value as PhotoUnit)}>{option.label}</button>
                ))}
              </div>
              <div className="image-editor-fields">
                <Input label={t.width + " (" + unit.toUpperCase() + ")"} type="number" min={unit === "px" ? "1" : "0.0001"} step={unit === "px" ? "1" : "any"} size="sm" fullWidth required disabled={busy} value={width} onChange={event => { setWidth(event.target.value); invalidate(); }} />
                <Input label={t.height + " (" + unit.toUpperCase() + ")"} type="number" min={unit === "px" ? "1" : "0.0001"} step={unit === "px" ? "1" : "any"} size="sm" fullWidth required disabled={busy} value={height} onChange={event => { setHeight(event.target.value); invalidate(); }} />
              </div>
            </div>}
            {sizeRange && <div className="image-editor-setting-group">
              <h3 className="image-editor-setting-heading">{t.range}</h3>
              <div className="image-editor-fields">
                <Input label={t.min} type="number" min="1" max="10240" step="any" size="sm" fullWidth required disabled={busy} value={minimum} onChange={event => { setMinimum(event.target.value); invalidate(); }} />
                <Input label={t.max} type="number" min="1" max="10240" step="any" size="sm" fullWidth required disabled={busy} value={maximum} onChange={event => { setMaximum(event.target.value); invalidate(); }} />
              </div>
              <p className="image-editor-hint">{t.kb}</p>
            </div>}
          </div>
          {background && <div className="image-editor-setting-group">
            <h3 className="image-editor-setting-heading">{t.backgroundColor}</h3>
            <div className="image-editor-background-colors" role="group" aria-label={t.backgroundColor}>
              {(Object.keys(backgroundColors) as BackgroundColor[]).map(color => (
                <button key={color} type="button" disabled={busy} aria-pressed={backgroundColor === color} onClick={() => {
                  setBackgroundColor(color); setFormat(color === "transparent" ? "image/png" : "image/jpeg"); invalidate();
                }}>
                  <span aria-hidden="true" className={color === "transparent" ? "image-editor-checkerboard" : ""} style={{ backgroundColor: backgroundColors[color] }} />
                  <span>{t.backgroundColors[color]}</span>
                </button>
              ))}
            </div>
            <p className="image-editor-hint">{t.format}: <strong>{backgroundColor === "transparent" ? "PNG" : "JPG"}</strong></p>
            <p className="image-editor-hint">{t.modelNote}</p>
          </div>}
          {!pdf && !sheet && (!background || showDpi) && <div className="image-editor-resolution-grid">
            {showDpi && <Input label={t.dpi} type="number" min="72" max="1200" step="1" size="sm" fullWidth required disabled={busy} value={dpi} onChange={event => { setDpi(event.target.value); invalidate(); }} />}
            {!background && <Select label={t.format} size="sm" fullWidth value={format} options={formatOptions} disabled={busy} onChange={event => { setFormat(event.target.value as PhotoFormat); invalidate(); }} />}
          </div>}
          {unit === "px" && !sheet && !pdf && (
            <button className="image-editor-advanced" type="button" aria-expanded={advanced} disabled={busy} onClick={() => setAdvanced(value => !value)}>
              <SettingsIcon size={16} decorative />
              <span>{t.advanced}</span>
              {!advanced && format !== "image/webp" && <span className="image-editor-advanced-value">{dpi || DEFAULT_DPI} DPI</span>}
              <ChevronDownIcon size={16} decorative />
            </button>
          )}
          {showDpi && (
            <div className="image-editor-density-info">
              <div className="image-editor-density-heading">
                <InfoCircleIcon size={18} decorative />
                <strong>{t.outputDimensions}</strong>
                {pixels && <span>{pixels.width} × {pixels.height} PX</span>}
              </div>
              <p>{t.physical}</p>
            </div>
          )}
          {!uploadError && alert}
          <div className="image-editor-output-row">
            {!result && <Button variant="outline" size="sm" fullWidth type="button" disabled={busy} onClick={reset} startIcon={<RefreshIcon size={16} decorative />}>{t.reset}</Button>}
            <Button type="submit" size="sm" fullWidth disabled={busy || !source} startIcon={<CropIcon size={16} decorative />}>{busy ? modelStage === "loading" ? t.modelLoading : modelStage === "segmenting" ? t.modelSegmenting : t.processing : action}</Button>
          </div>
        </form>
        {result && source && (
          <section className="image-editor-result image-editor-panel" aria-label={t.result}>
            <h3 className="image-editor-panel-heading"><ImageIcon size={18} decorative />{sheet ? t.sheetPreview : t.result}</h3>
            <div className="image-editor-preview">
              <div className={`image-editor-result-frame${background && backgroundColor === "transparent" ? " image-editor-checkerboard" : ""}`}>
                {/* Local object URLs are not network images and cannot use Next Image optimization. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="image-editor-result-image" src={result.url} alt={signature ? t.previewSignature : general ? t.result : t.preview} width={result.settings.width} height={result.settings.height} />
              </div>
              <dl>
                <div><dt>{sheet ? t.outputDimensions : t.dimensions}</dt><dd>{result.settings.width} × {result.settings.height} PX</dd></div>
                {sheet && <>
                  <div><dt>{t.sheetPhotos}</dt><dd>{printLayout.count}</dd></div>
                  <div><dt>{t.sheetPhotoSize}</dt><dd>{printSize(printLayout.photoWidth)} × {printSize(printLayout.photoHeight)} mm</dd></div>
                  <div><dt>{t.dpi}</dt><dd>{DEFAULT_DPI} DPI</dd></div>
                </>}
                <div><dt>{t.original}</dt><dd>{fileSize(source.file.size)}</dd></div>
                <div><dt>{t.final}</dt><dd className="image-editor-result-size">{fileSize(result.blob.size)}</dd></div>
                <div><dt>{t.format}</dt><dd>{pdf ? <span className="image-editor-pdf-format"><FileTextIcon size={16} color="danger" decorative />PDF</span> : formatOptions.find(option => option.value === result.settings.format)?.label}</dd></div>
              </dl>
            </div>
            <p className="image-editor-success image-editor-result-status" role="status"><CheckCircleIcon size={18} decorative />{sizeRange ? t.success : pdf ? t.pdfReady : t.ready}</p>
            <div className="image-editor-fields image-editor-result-actions">
              <Button variant="outline" size="sm" fullWidth type="button" disabled={busy} onClick={reset}>{t.reset}</Button>
              <Button size="sm" fullWidth type="button" disabled={busy} onClick={download} startIcon={<DownloadIcon size={18} decorative />}>{sheet ? t.sheetDownload : t.download}</Button>
            </div>
          </section>
        )}
      </div>
      <p className="image-editor-hint image-editor-privacy"><ShieldCheckIcon size={18} decorative />{t.privacy}</p>
    </section>
  );
}
