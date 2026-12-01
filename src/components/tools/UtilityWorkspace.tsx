"use client";

import Link from "next/link";
import { CalendarIcon, CropIcon, FileTextIcon, ImageIcon } from "shivanya-ui";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { calendarAge, quick, titles, type Utility } from "./utilities";
import "./utilities.css";

function useCopy() {
  const { language } = usePortalLanguage();
  const index = language === "mr" ? 1 : language === "hi" ? 2 : 0;
  return (...labels: string[]) => labels[index];
}

export function UtilityCatalog() {
  const t = useCopy();
  const [active, setActive] = useState<Utility | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <section className="tools-updates panel">
      <h2>{t("Document toolkit", "दस्तऐवज साधने", "दस्तावेज़ उपकरण")}</h2>
      <div className="utility-grid">
        {(Object.keys(titles) as Utility[]).map((key) => {
          const Icon =
            key === "age"
              ? CalendarIcon
              : key.startsWith("pdf-")
                ? FileTextIcon
                : key === "image-resizer"
                  ? CropIcon
                  : ImageIcon;
          const label = (
            <>
              <Icon aria-hidden="true" />
              <span>{t(...titles[key])}</span>
            </>
          );
          return quick(key) ? (
            <button
              className="utility-card"
              key={key}
              onClick={() => {
                setActive(key);
                dialog.current?.showModal();
              }}
            >
              {label}
            </button>
          ) : (
            <Link
              className="utility-card"
              key={key}
              href={"/tools/workspace/" + key}
            >
              {label}
            </Link>
          );
        })}
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="utility-title"
        className="utility-dialog"
        onClose={() => setActive(null)}
      >
        <button
          className="utility-close"
          onClick={() => dialog.current?.close()}
        >
          {t("Close", "बंद करा", "बंद करें")}
        </button>
        {active && <UtilityWorkspace key={active} tool={active} modal />}
      </dialog>
    </section>
  );
}

export function UtilityWorkspace({
  tool,
  modal = false,
}: {
  tool: Utility;
  modal?: boolean;
}) {
  const t = useCopy();
  const pdf = tool.startsWith("pdf-"),
    photo = tool === "passport-photo",
    sign = tool === "signature";
  const resize = photo || sign || tool === "image-resizer";
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState("image/jpeg");
  const [width, setWidth] = useState(photo ? 413 : sign ? 300 : 800);
  const [height, setHeight] = useState(photo ? 531 : sign ? 80 : 600);
  const [quality, setQuality] = useState(75);
  const [position, setPosition] = useState(50);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [age, setAge] = useState<number[]>([]);
  const [result, setResult] = useState<Blob | null>(null);
  const [url, setUrl] = useState("");
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  function showOutput(blob: Blob) {
    setResult(blob);
    setUrl(URL.createObjectURL(blob));
  }
  function clear() {
    setResult(null);
    setAge([]);
    setError("");
    setUrl("");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    clear();
    setBusy(true);
    try {
      if (tool === "age") {
        setAge(
          calendarAge(String(data.get("birth")), String(data.get("asOf"))),
        );
        return;
      }
      if (
        !files.length ||
        files.length > 10 ||
        files.reduce((sum, f) => sum + f.size, 0) > 20 * 1024 ** 2
      )
        throw Error();
      if (pdf) {
        if (tool === "pdf-merge" && files.length < 2) throw Error();
        files.forEach((file) => data.append("files", file));
        const base =
          process.env.NEXT_PUBLIC_PORTAL_API_URL ||
          (process.env.NODE_ENV === "development"
            ? "http://localhost:8001/api/v1/portal"
            : "/api/v1/portal");
        const response = await fetch(
          base.replace(/\/$/, "") + "/utilities/" + tool + "/",
          { method: "POST", body: data },
        );
        if (
          !response.ok ||
          !response.headers.get("content-type")?.includes("application/pdf")
        )
          throw Error();
        showOutput(await response.blob());
        return;
      }
      const bitmap = await createImageBitmap(files[0]);
      try {
        const canvas = document.createElement("canvas");
        canvas.width = resize ? width : bitmap.width;
        canvas.height = resize ? height : bitmap.height;
        if (canvas.width * canvas.height > 24_000_000) throw Error();
        const ctx = canvas.getContext("2d");
        if (!ctx) throw Error();
        if (format === "image/jpeg" || resize) {
          ctx.fillStyle = "white";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        const scale = (photo ? Math.max : Math.min)(
          canvas.width / bitmap.width,
          canvas.height / bitmap.height,
        );
        const w = bitmap.width * scale,
          h = bitmap.height * scale;
        const offset = photo ? position / 100 : 0.5;
        ctx.drawImage(
          bitmap,
          (canvas.width - w) * offset,
          (canvas.height - h) * offset,
          w,
          h,
        );
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, format, quality / 100),
        );
        if (!blob || blob.type !== format) throw Error();
        showOutput(
          tool === "image-compressor" &&
            files[0].type === format &&
            files[0].size < blob.size
            ? files[0]
            : blob,
        );
      } finally {
        bitmap.close();
      }
    } catch {
      setError(
        tool === "age"
          ? t(
              "Check the dates. Birth must come first.",
              "जन्मतारीख आधी असावी.",
              "जन्मतिथि पहले होनी चाहिए।",
            )
          : t(
              "Check your files and settings. Use supported, unlocked files up to 20 MB total.",
              "फाइल व पर्याय तपासा. एकूण 20 MB पर्यंतच्या अनलॉक फाइल वापरा.",
              "फ़ाइल और विकल्प जाँचें। कुल 20 MB तक की अनलॉक फ़ाइलें लें।",
            ),
      );
    } finally {
      setBusy(false);
    }
  }
  const today = new Date();
  const localDate = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000,
  )
    .toISOString()
    .slice(0, 10);
  return (
    <section className="utility-work panel">
      {!modal && (
        <Link href="/tools">{t("All tools", "सर्व साधने", "सभी उपकरण")}</Link>
      )}
      <h2 id="utility-title">{t(...titles[tool])}</h2>
      <form onSubmit={submit} onChange={clear}>
        <fieldset disabled={busy}>
          {tool === "age" ? (
            <>
              <label>
                {t("Date of birth", "जन्मतारीख", "जन्मतिथि")}
                <input required name="birth" type="date" />
              </label>
              <label>
                {t("Calculate as of", "या तारखेपर्यंत", "इस तारीख तक")}
                <input
                  required
                  name="asOf"
                  type="date"
                  defaultValue={localDate}
                />
              </label>
            </>
          ) : (
            <>
              <small>
                {pdf
                  ? t(
                      "Sent to the portal for processing. Up to 300 pages and 20 MB total.",
                      "प्रक्रियेसाठी पोर्टलवर पाठवले जाते. कमाल 300 पाने व 20 MB.",
                      "प्रसंस्करण के लिए पोर्टल पर भेजा जाता है। अधिकतम 300 पृष्ठ और 20 MB।",
                    )
                  : t(
                      "Processed on your device. Maximum 20 MB.",
                      "प्रक्रिया तुमच्या डिव्हाइसवर होते. कमाल 20 MB.",
                      "प्रसंस्करण आपके डिवाइस पर होता है। अधिकतम 20 MB।",
                    )}
              </small>
              <label>
                {t("Choose files", "फाइल निवडा", "फ़ाइलें चुनें")}
                <input
                  required
                  type="file"
                  multiple={tool === "pdf-merge"}
                  accept={
                    pdf ? "application/pdf" : "image/jpeg,image/png,image/webp"
                  }
                  onChange={(e) => setFiles(Array.from(e.target.files || []))}
                />
              </label>
              {tool === "pdf-merge" && (
                <ol>
                  {files.map((f, i) => (
                    <li key={i}>
                      {f.name}{" "}
                      {i > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            clear();
                            const next = [...files];
                            [next[i - 1], next[i]] = [next[i], next[i - 1]];
                            setFiles(next);
                          }}
                        >
                          {t("Move up", "वर हलवा", "ऊपर करें")}
                        </button>
                      )}
                    </li>
                  ))}
                </ol>
              )}
              {tool === "pdf-split" && (
                <label>
                  {t("Pages to extract", "काढायची पाने", "निकालने वाले पृष्ठ")}
                  <input required name="pages" placeholder="1-3,5,8" />
                </label>
              )}
              {tool === "pdf-rotate" && (
                <label>
                  {t("Clockwise rotation", "उजवीकडे फिरवा", "दाईं ओर घुमाएँ")}
                  <select name="angle">
                    {[90, 180, 270].map((n) => (
                      <option key={n} value={n}>
                        {n}°
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {resize && (
                <div className="utility-dimensions">
                  {(
                    [
                      ["width", width, setWidth],
                      ["height", height, setHeight],
                    ] as const
                  ).map(([key, value, set]) => (
                    <label key={key}>
                      {key === "width"
                        ? t("Width", "रुंदी", "चौड़ाई")
                        : t("Height", "उंची", "ऊँचाई")}{" "}
                      (px)
                      <input
                        required
                        min="1"
                        max="6000"
                        type="number"
                        value={value || ""}
                        onChange={(e) => set(Number(e.target.value))}
                      />
                    </label>
                  ))}
                </div>
              )}
              {photo && (
                <label>
                  {t("Crop position", "क्रॉपची स्थिती", "क्रॉप की स्थिति")}
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={position}
                    onChange={(e) => setPosition(+e.target.value)}
                  />
                </label>
              )}
              {tool === "image-converter" && (
                <label>
                  {t("Output format", "आउटपुट स्वरूप", "आउटपुट प्रारूप")}
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                  >
                    {["jpeg", "png", "webp"].map((x) => (
                      <option key={x} value={"image/" + x}>
                        {x.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {tool === "image-compressor" && (
                <label>
                  {t("JPEG quality", "JPEG गुणवत्ता", "JPEG गुणवत्ता")} · {quality}%
                  <input
                    type="range"
                    min="5"
                    max="95"
                    value={quality}
                    onChange={(e) => setQuality(+e.target.value)}
                  />
                </label>
              )}
            </>
          )}
          <button className="utility-primary" type="submit">
            {busy
              ? "…"
              : tool === "age"
                ? t("Calculate age", "वय मोजा", "आयु निकालें")
                : t("Generate file", "फाइल तयार करा", "फ़ाइल बनाएँ")}
          </button>
        </fieldset>
      </form>
      <div aria-live="polite">
        {error && <p role="alert">{error}</p>}
        {age.length > 0 && (
          <p>
            {age[0]} {t("years", "वर्षे", "वर्ष")} · {age[1]}{" "}
            {t("months", "महिने", "महीने")} · {age[2]} {t("days", "दिवस", "दिन")}
          </p>
        )}
        {result && url && (
          <div className="utility-output">
            {!pdf && (
              // A local blob URL is created only after the file is processed.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={url}
                alt={t("Output preview", "तयार प्रतिमा", "तैयार चित्र")}
              />
            )}
            <a href={url} download={tool + "." + result.type.split("/")[1]}>
              {t("Download", "डाउनलोड करा", "डाउनलोड करें")} ·{" "}
              {Math.ceil(result.size / 1024)} KB
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
