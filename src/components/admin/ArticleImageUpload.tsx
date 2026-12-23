"use client";

import { useEffect, useRef, useState } from "react";
import { ImageIcon, CloseIcon } from "shivanya-ui";
import "./article-image-upload.css";
import Image from "next/image";
import { adminFetch } from "../../app/admin/admin-utils";
import { getArticleImageUrl } from "../../lib/article-image";
import { getPortalApiUrl } from "../portal/category/CategoryGrid";

const MAX_ORIGINAL = 10 * 1024 * 1024;
const MAX_UPLOAD = 384 * 1024;
const MAX_EDGE = 1600;

async function prepareImage(file: File): Promise<Blob> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || !file.size || file.size > MAX_ORIGINAL) {
    throw new Error("Choose a JPEG, PNG or WebP image up to 10 MiB.");
  }
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 40_000_000) throw new Error("Image resolution is too large.");
    const canvas = document.createElement("canvas");
    const ratio = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    let width = Math.max(1, Math.round(bitmap.width * ratio));
    let height = Math.max(1, Math.round(bitmap.height * ratio));
    for (let attempt = 0; attempt < 4; attempt++) {
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Image processing is not supported in this browser.");
      ctx.drawImage(bitmap, 0, 0, width, height);
      for (const quality of [0.88, 0.8, 0.72, 0.64]) {
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", quality));
        if (!blob || blob.type !== "image/webp") throw new Error("WebP conversion is not supported in this browser.");
        if (blob.size <= MAX_UPLOAD) return blob;
      }
      width = Math.max(1, Math.round(width * 0.8));
      height = Math.max(1, Math.round(height * 0.8));
    }
    throw new Error("Unable to compress the selected image.");
  } finally {
    bitmap.close();
  }
}

export function ArticleImageUpload({ value, category, label, onChange, onBusy }: {
  value?: string; category: string; label: string;
  onChange: (value: string) => void; onBusy: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [metadata, setMetadata] = useState<{url:string; width:number; height:number; bytes:number; originalBytes:number} | null>(null);
  const [failed, setFailed] = useState("");
  const controller = useRef<AbortController | null>(null);
  const preview = getArticleImageUrl(value);
  useEffect(() => () => { controller.current?.abort(); }, []);

  async function upload(file: File) {
    if (controller.current) return;
    const current = new AbortController();
    controller.current = current;
    setBusy(true);
    onBusy(true);
    setError("");
    setNotice("");
    try {
      const blob = await prepareImage(file);
      current.signal.throwIfAborted();
      const data = new FormData();
      data.append("image", blob, "article.webp");
      const response = await adminFetch(getPortalApiUrl("editor/article-images/" + encodeURIComponent(category) + "/"), {
        method: "POST", body: data, signal: current.signal,
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const detail = result?.image ?? result?.detail;
        throw new Error(typeof detail === "string" ? detail : Array.isArray(detail) ? String(detail[0]) : "Upload failed (" + response.status + ").");
      }
      if (typeof result?.filename !== "string" || !/^[a-f0-9]{64}\.webp$/.test(result.filename)) throw new Error("Invalid image upload response.");
      current.signal.throwIfAborted();
      const url = getArticleImageUrl(getPortalApiUrl("article-images/" + result.filename));
      if (!url) throw new Error("Image API must use HTTPS outside localhost.");
      onChange(url);
      setFailed("");
      setMetadata({url,width:Number(result.width),height:Number(result.height),bytes:Number(result.bytes),originalBytes:file.size});
      setNotice("Image uploaded. Save the post to keep this selection.");
    } catch (err) {
      if (!current.signal.aborted) setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      controller.current = null;
      onBusy(false);
      if (!current.signal.aborted) setBusy(false);
    }
  }

  const hasPreview = Boolean(preview && failed !== preview);
  const info = metadata?.url === preview ? metadata : null;
  return <div className="post-editor-article-image-upload" aria-busy={busy}>
    <div className="article-upload-heading">
      <strong>{label}</strong><span>Auto WebP optimization</span>
    </div>
    <div className="article-upload-content" data-has-image={hasPreview}>
      {hasPreview && <div className="article-upload-preview">
        <Image src={preview} alt="Selected article image" width={480} height={270}
          unoptimized referrerPolicy="no-referrer" onError={() => setFailed(preview)} />
        <div className="article-upload-preview-label">{info ? "Optimized WebP" : "Current image"}</div>
      </div>}
      <div className="article-upload-controls">
        {info && <div className="article-upload-metrics">
          <div><small>File size</small><strong>{Math.ceil(info.bytes / 1024)} KiB</strong></div>
          <div><small>Resolution</small><strong>{info.width} × {info.height}</strong></div>
          {info.originalBytes > info.bytes && <div><small>Size saved</small><strong>{Math.round((1 - info.bytes / info.originalBytes) * 100)}%</strong></div>}
        </div>}
        <label className="article-upload-picker" data-disabled={busy}>
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy}
            aria-label={value ? "Replace " + label : "Select " + label}
            onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) void upload(file); }} />
          <span className="article-upload-symbol"><ImageIcon size={24} decorative /></span>
          <span className="article-upload-picker-copy"><strong>{busy ? "Optimizing and uploading…" : value ? "Replace image" : "Choose an image"}</strong><small>JPEG, PNG or WebP · Up to 10 MiB</small></span>
          <span className="article-upload-browse">{busy ? "Processing" : "Browse"}</span>
        </label>
        <div className="article-upload-help"><small>Automatically resized to 1600 px or smaller and compressed to at most 256 KiB. Use public-safe images only.</small>
          {value && <button type="button" className="article-upload-remove" disabled={busy} onClick={() => { onChange(""); setMetadata(null); setNotice(""); setError(""); }}><CloseIcon size={14} decorative /> Remove</button>}
        </div>
      </div>
    </div>
    {value && !hasPreview && <p className="article-upload-feedback" role="status">Existing image could not be previewed. Choose a replacement or remove it.</p>}
    {busy && <progress className="article-upload-progress" aria-label="Optimizing and uploading image" />}
    {notice && <p className="article-upload-feedback is-success" role="status">{notice}</p>}
    {error && <p className="article-upload-feedback is-error" role="alert">{error}</p>}
  </div>;
}
