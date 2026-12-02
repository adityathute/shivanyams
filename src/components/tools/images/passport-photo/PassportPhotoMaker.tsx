/* File Location: shivanyams/src/components/tools/images/passport-photo/PassportPhotoMaker.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 77b35ddd8efc76d5f4d80ddd4002f82c6e5fb9c6
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Separate browser-only photo tool. SDK FileUpload, ImageCropper, Button, Input, Select, IconButton, Alert and existing icons; shared ToolIcon and tool title. Responsive CSS local to feature. Runtime checks pending.
 */
"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Alert, AlertCircleIcon, Button, CheckCircleIcon, DownloadIcon, FileUpload, IconButton, ImageCropper, Input, RefreshIcon, Select, UploadIcon, type CropArea, type CropPoint } from "shivanya-ui";
import { usePortalLanguage } from "../../../portal/context/PortalLanguageContext";
import { ToolIcon } from "../../icons";
import { titles } from "../../utilities";
import { MAX_SOURCE_BYTES, loadPhoto, photoSettings, pixelDimensions, processPhoto, type PhotoFormat, type PhotoSettings, type PhotoUnit } from "./photoProcessing";
import { passportPhotoCopy } from "./passportPhotoCopy";
import "../../utilities.css";
import "./PassportPhotoMaker.css";

type Source = { file: File; url: string };
type Result = { blob: Blob; url: string; settings: PhotoSettings };
const initialCrop = { x: 0, y: 0 };
const acceptedTypes = ["image/jpeg", "image/png", "image/webp"];
const formatOptions = [{ value: "image/jpeg", label: "JPG" }, { value: "image/png", label: "PNG" }, { value: "image/webp", label: "WEBP" }];
const unitOptions = ["px", "cm", "mm"].map(value => ({ value, label: value.toUpperCase() }));
const fileSize = (bytes: number) => bytes >= 1024 * 1024 ? (bytes / (1024 * 1024)).toFixed(2) + " MB" : (bytes / 1024).toFixed(2) + " KB";

export function PassportPhotoMaker({ titleId, showTitle = true }: { titleId?: string; showTitle?: boolean }) {
  const { language } = usePortalLanguage();
  const t = passportPhotoCopy[language];
  const title = titles["passport-photo"][language === "mr" ? 1 : language === "hi" ? 2 : 0];
  const [source, setSource] = useState<Source | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [width, setWidth] = useState("200");
  const [height, setHeight] = useState("230");
  const [unit, setUnit] = useState<PhotoUnit>("px");
  const [dpi, setDpi] = useState("300");
  const [minimum, setMinimum] = useState("5");
  const [maximum, setMaximum] = useState("20");
  const [format, setFormat] = useState<PhotoFormat>("image/jpeg");
  const [crop, setCrop] = useState<CropPoint>(initialCrop);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [area, setArea] = useState<{ pixels: CropArea; key: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [uploadKey, setUploadKey] = useState(0);
  const request = useRef(0);
  const sourceUrl = useRef<string | null>(null);
  const resultUrl = useRef<string | null>(null);

  useEffect(() => () => {
    request.current++;
    if (sourceUrl.current) URL.revokeObjectURL(sourceUrl.current);
    if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
  }, []);

  const invalidate = useCallback(() => {
    if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
    resultUrl.current = null;
    setResult(null);
    setError("");
  }, []);

  function clearSource() {
    request.current++;
    if (sourceUrl.current) URL.revokeObjectURL(sourceUrl.current);
    sourceUrl.current = null;
    setSource(null);
    setCrop(initialCrop); setZoom(1); setRotation(0); setArea(null);
    setUploadKey(key => key + 1);
    invalidate();
  }

  async function choosePhoto(files: File[]) {
    clearSource();
    const file = files[0];
    if (!file) return;
    if (!acceptedTypes.includes(file.type) || !file.size || file.size > MAX_SOURCE_BYTES) { setError("source"); return; }
    const url = URL.createObjectURL(file);
    sourceUrl.current = url;
    const id = request.current;
    setBusy(true);
    try {
      await loadPhoto(url);
      if (request.current === id) setSource({ file, url });
    } catch {
      if (request.current === id) {
        URL.revokeObjectURL(url); sourceUrl.current = null;
        setError("source");
      }
    } finally {
      if (request.current === id) setBusy(false);
    }
  }

  let pixels: { width: number; height: number } | null = null;
  try { pixels = pixelDimensions(Number(width), Number(height), unit, Number(dpi)); } catch { /* validate on submit */ }
  const aspect = pixels ? pixels.width / pixels.height : 200 / 230;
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
      const resolution = Number(dpi) >= 72 && Number(dpi) <= 1200 ? Number(dpi) : 300;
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
    let settings: PhotoSettings;
    try {
      settings = photoSettings(width, height, unit, dpi, minimum, maximum, format);
      if (!source || !area || area.key !== cropKey) throw new Error("crop");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "processing");
      return;
    }
    const id = ++request.current;
    setBusy(true);
    try {
      const blob = await processPhoto(source.url, area.pixels, rotation, settings);
      if (id !== request.current) return;
      const url = URL.createObjectURL(blob);
      resultUrl.current = url;
      setResult({ blob, url, settings });
    } catch (reason) {
      if (id === request.current) setError(reason instanceof Error ? reason.message : "processing");
    } finally {
      if (id === request.current) setBusy(false);
    }
  }

  function reset() {
    clearSource();
    setWidth("200"); setHeight("230"); setUnit("px"); setDpi("300");
    setMinimum("5"); setMaximum("20"); setFormat("image/jpeg");
  }

  function download() {
    if (!result) return;
    const link = document.createElement("a");
    link.href = result.url;
    link.download = "passport-photo-" + result.settings.width + "x" + result.settings.height + "." + (result.settings.format === "image/jpeg" ? "jpg" : result.settings.format.split("/")[1]);
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const errorMessages: Record<string, string> = { source: t.source, dimensions: t.dimensionsError, dpi: t.dpiError, range: t.rangeError, crop: t.cropError, rangeUnreachable: t.rangeUnreachable, format: t.formatError, processing: t.processingError };
  return (
    <section className="utility-work panel passport-photo-maker" aria-busy={busy}>
      {showTitle && <h2 id={titleId} className="utility-work-title"><ToolIcon toolKey="passport-photo" />{title}</h2>}
      <FileUpload key={uploadKey} accept="image/jpeg,image/png,image/webp" maxFileSize={MAX_SOURCE_BYTES} disabled={busy}
        files={source ? [source.file] : []} onChange={files => void choosePhoto(files)} onError={() => { clearSource(); setError("source"); }}>
        <UploadIcon size={30} color="current" decorative />
        <strong>{t.upload}</strong><span>{t.drop}</span><span className="passport-photo-choose">{t.choose}</span><small>{t.accepted}</small>
      </FileUpload>
      {source && (
        <section className="passport-photo-crop" aria-label={t.crop}>
          <div className="passport-photo-heading">
            <h3>{t.crop}</h3>
            <div className="passport-photo-rotate">
              <IconButton size="md" variant="outline" aria-label={t.rotateLeft} title={t.rotateLeft} disabled={busy} onClick={() => rotate(-90)}><span className="passport-photo-rotate-left"><RefreshIcon size={18} decorative /></span></IconButton>
              <IconButton size="md" variant="outline" aria-label={t.rotateRight} title={t.rotateRight} disabled={busy} onClick={() => rotate(90)}><RefreshIcon size={18} decorative /></IconButton>
            </div>
          </div>
          <div className={busy ? "passport-photo-crop-busy" : undefined} inert={busy}>
            <ImageCropper image={source.url} crop={crop} zoom={zoom} rotation={rotation} aspectRatio={aspect} cropShape="rect" showGrid
              onCropChange={changeCrop} onZoomChange={changeZoom} onCropComplete={complete} />
          </div>
          <p className="passport-photo-hint">{t.zoom}</p>
        </section>
      )}
      <form onSubmit={calculate}>
        <div className="passport-photo-heading"><h3>{t.dimensions}</h3><div className="passport-photo-unit"><Select label={t.unit} size="sm" fullWidth value={unit} options={unitOptions} disabled={busy} onChange={event => changeUnit(event.target.value as PhotoUnit)} /></div></div>
        <div className="passport-photo-fields">
          <Input label={t.width + " (" + unit.toUpperCase() + ")"} type="number" min={unit === "px" ? "1" : "0.0001"} step={unit === "px" ? "1" : "any"} size="sm" fullWidth required disabled={busy} value={width} onChange={event => { setWidth(event.target.value); invalidate(); }} />
          <Input label={t.height + " (" + unit.toUpperCase() + ")"} type="number" min={unit === "px" ? "1" : "0.0001"} step={unit === "px" ? "1" : "any"} size="sm" fullWidth required disabled={busy} value={height} onChange={event => { setHeight(event.target.value); invalidate(); }} />
        </div>
        {unit !== "px" && <><Input label={t.dpi} type="number" min="72" max="1200" step="1" size="sm" fullWidth required disabled={busy} value={dpi} onChange={event => { setDpi(event.target.value); invalidate(); }} />
          {pixels && <p className="passport-photo-hint">{pixels.width} × {pixels.height} PX</p>}<p className="passport-photo-hint">{t.physical}</p></>}
        <h3>{t.range}</h3>
        <div className="passport-photo-fields">
          <Input label={t.min} type="number" min="1" max="10240" step="any" size="sm" fullWidth required disabled={busy} value={minimum} onChange={event => { setMinimum(event.target.value); invalidate(); }} />
          <Input label={t.max} type="number" min="1" max="10240" step="any" size="sm" fullWidth required disabled={busy} value={maximum} onChange={event => { setMaximum(event.target.value); invalidate(); }} />
        </div>
        <p className="passport-photo-hint">{t.kb}</p>
        <Select label={t.format} size="sm" fullWidth value={format} options={formatOptions} disabled={busy} onChange={event => { setFormat(event.target.value as PhotoFormat); invalidate(); }} />
        <Button type="submit" fullWidth disabled={busy || !source}>{busy ? t.processing : t.resize}</Button>
      </form>
      {error && <Alert className="passport-photo-error" color="danger" size="sm" icon={<AlertCircleIcon size={20} color="current" decorative />}>{errorMessages[error] || t.processingError}</Alert>}
      {result && source && (
        <section className="passport-photo-result" aria-label={t.result}>
          <h3>{t.result}</h3>
          <div className="passport-photo-preview">
            {/* Local object URLs are not network images and cannot use Next Image optimization. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={result.url} alt={t.preview} />
            <dl>
              <div><dt>{t.dimensions}</dt><dd>{result.settings.width} × {result.settings.height} PX</dd></div>
              <div><dt>{t.original}</dt><dd>{fileSize(source.file.size)}</dd></div>
              <div><dt>{t.final}</dt><dd>{fileSize(result.blob.size)}</dd></div>
              <div><dt>{t.format}</dt><dd>{formatOptions.find(option => option.value === result.settings.format)?.label}</dd></div>
            </dl>
          </div>
          <p className="passport-photo-success" role="status"><CheckCircleIcon size={18} decorative />{t.success}</p>
        </section>
      )}
      {(source || result) && <div className="passport-photo-fields">
        <Button variant="outline" fullWidth type="button" disabled={busy} onClick={reset}>{t.reset}</Button>
        <Button fullWidth type="button" disabled={!result || busy} onClick={download} startIcon={<DownloadIcon size={18} decorative />}>{t.download}</Button>
      </div>}
      <p className="passport-photo-hint">{t.privacy}</p>
    </section>
  );
}
