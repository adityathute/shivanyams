/* File Location: shivanyams/src/components/tools/generators/qr/QrGenerator.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 14e80d1420e5d2be9e38ec3328b0d6b9a8c0b3fe
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Browser-only QR text/URL generation with SDK Input, Button and Alert; generated PNG is released on download, reset and unmount; no persistent storage. Runtime checks pending.
 */
"use client";

import { recordToolSuccess } from "../../../../lib/portal-activity";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert, AlertCircleIcon, Button, DownloadIcon, Input } from "shivanya-ui";
import { usePortalLanguage } from "../../../portal/context/PortalLanguageContext";
import { ToolIcon } from "../../icons";
import { titles } from "../../utilities";
import { makeQr, qrPng } from "./qrCode";
import "../../utilities.css";
import "../../images/image-editor/ImageEditor.css";

const copy = {
  en: { label: "Text or URL", note: "Up to 78 ASCII bytes or 77 UTF-8 bytes. No data is sent to the server.", create: "Generate QR code", reset: "Reset", download: "Download PNG", error: "Enter a nonempty text or URL within the byte limit.", failed: "Unable to generate the QR code.", result: "Generated QR code" },
  mr: { label: "मजकूर किंवा URL", note: "78 ASCII किंवा 77 UTF-8 बाइट्सपर्यंत. सर्व्हरवर माहिती पाठवली जात नाही.", create: "QR कोड तयार करा", reset: "रीसेट", download: "PNG डाउनलोड", error: "मर्यादेत वैध मजकूर किंवा URL द्या.", failed: "QR कोड तयार करता आला नाही.", result: "तयार QR कोड" },
  hi: { label: "टेक्स्ट या URL", note: "78 ASCII या 77 UTF-8 बाइट्स तक। सर्वर पर डेटा नहीं भेजा जाता।", create: "QR कोड बनाएँ", reset: "रीसेट", download: "PNG डाउनलोड", error: "सीमा के भीतर टेक्स्ट या URL दर्ज करें।", failed: "QR कोड नहीं बन सका।", result: "तैयार QR कोड" },
} as const;

export function QrGenerator({ titleId, showTitle = true }: { titleId?: string; showTitle?: boolean }) {
  const { language } = usePortalLanguage();
  const t = copy[language];
  const [value, setValue] = useState("");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const urlRef = useRef<string | null>(null);
  const generation = useRef(0);
  useEffect(() => () => { generation.current++; if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);
  function clear() {
    generation.current++;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setResult(null); setError(""); setBusy(false);
  }
  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); clear(); setBusy(true);
    const id = generation.current;
    try {
      const blob = await qrPng(makeQr(value.trim()));
      if (id !== generation.current) return;
      const url = URL.createObjectURL(blob); urlRef.current = url; setResult({ blob, url });
      recordToolSuccess("qr-code");
    } catch (reason) {
      if (id === generation.current) setError(reason instanceof Error && reason.message === "length" ? t.error : t.failed);
    } finally { if (id === generation.current) setBusy(false); }
  }
  function download() {
    if (!result) return;
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a"); link.href = url; link.download = "qr-code.png";
    document.body.appendChild(link);
    try { link.click(); clear(); setValue(""); }
    finally { link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 30_000); }
  }
  return (
    <section className="utility-work panel image-editor-maker" aria-busy={busy}>
      {showTitle && <h2 id={titleId} className="utility-work-title"><ToolIcon toolKey="qr-code" />{titles["qr-code"][language === "mr" ? 1 : language === "hi" ? 2 : 0]}</h2>}
      <form className="image-editor-settings image-editor-panel" onSubmit={generate}>
        <Input label={t.label} value={value} required fullWidth onChange={event => { clear(); setValue(event.target.value); }} />
        <p className="image-editor-hint">{t.note}</p>
        {error && <Alert className="utility-validation-alert" color="danger" size="sm" icon={<AlertCircleIcon size={20} color="current" decorative />}>{error}</Alert>}
        <div className="image-editor-output-row">
          <Button type="button" variant="outline" fullWidth onClick={() => { clear(); setValue(""); }}>{t.reset}</Button>
          <Button type="submit" fullWidth disabled={busy}>{t.create}</Button>
        </div>
      </form>
      {result && <section className="image-editor-panel image-editor-result">
        <h3 className="image-editor-panel-heading">{t.result}</h3>
        <div className="image-editor-preview">
          <div className="image-editor-result-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="image-editor-result-image" src={result.url} alt={t.result} width={492} height={492} />
          </div>
        </div>
        <Button fullWidth onClick={download} startIcon={<DownloadIcon size={18} decorative />}>{t.download}</Button>
      </section>}
    </section>
  );
}
