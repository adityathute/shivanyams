"use client";

import { useEffect, useRef, useState } from "react";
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
      setNotice("Optimized WebP · " + Math.ceil(Number(result.bytes) / 1024) + " KiB · Save the post to keep this selection.");
    } catch (err) {
      if (!current.signal.aborted) setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      controller.current = null;
      onBusy(false);
      if (!current.signal.aborted) setBusy(false);
    }
  }

  return <div className="post-editor-article-image-upload" style={{ display: "grid", gap: 8, minWidth: 0 }}>
    <strong>{label}</strong>
    {preview && failed !== preview && <Image src={preview} alt="Selected article image" width={480} height={270}
      unoptimized referrerPolicy="no-referrer" style={{ maxWidth: "100%", width: 320, height: "auto", maxHeight: 200, objectFit: "contain", borderRadius: 8 }}
      onError={() => setFailed(preview)} />}
    {value && (!preview || failed === preview) && <small>Existing image could not be previewed. Upload a replacement or remove it.</small>}
    <label style={{ display: "grid", gap: 4 }}>
      <span>{value ? "Replace image" : "Select image"}</span>
      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy}
        onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) void upload(file); }} />
    </label>
    <small>JPEG, PNG, WebP up to 10 MiB. Automatically resized and compressed. Upload only images intended for public use.</small>
    {value && <button type="button" className="post-editor-remove" disabled={busy} onClick={() => { onChange(""); setNotice(""); setError(""); }}>Remove image</button>}
    {busy && <small role="status">Optimizing and uploading image…</small>}
    {notice && <small role="status">{notice}</small>}
    {error && <small role="alert">{error}</small>}
  </div>;
}
