/* File Location: shivanyams/src/components/animation/Clock/PortalClock.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 0de7a9675e0dfb0b520db997e03f807a1fcba94e
 * Both repositories are read-only references.
 */
// Cleanup Status: Cleanup Pending
// Cleanup Info: Stable clock DOM and reserved initial rows; only individual changed digits are updated. Browser verification pending.

"use client";

import "./../../../styles/legacy/components/animation/Clock/PortalClock.css";

import { memo, useLayoutEffect, useRef } from "react";
import { usePortalLanguage } from "../../portal/context/PortalLanguageContext";

const LOCALES: Record<string, string> = { en: "en-IN", mr: "mr-IN", hi: "hi-IN" };

export const PortalClock = memo(function PortalClock({ previewDate = "" }: { previewDate?: string }) {
  const { language } = usePortalLanguage();
  const timeRef = useRef<HTMLTimeElement>(null);
  const digitsRef = useRef<HTMLSpanElement[]>([]);
  const desktopRef = useRef<HTMLDivElement>(null);
  const mobileRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const locale = LOCALES[language] ?? LOCALES.en;
    const full = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", weekday: "long" });
    const short = new Intl.DateTimeFormat(locale, { day: "numeric", month: language === "en" ? "short" : "long", year: "numeric", weekday: language === "en" ? "short" : "long" });
    const simulated = previewDate ? new Date(previewDate) : null;
    const preview = simulated && Number.isFinite(simulated.getTime()) ? simulated : null;
    let lastDay = "";
    const update = () => {
      const date = preview ?? new Date();
      const time = [date.getHours(), date.getMinutes(), date.getSeconds()].map(value => String(value).padStart(2, "0")).join(":");
      if (timeRef.current && timeRef.current.dateTime !== date.toISOString()) {
        for (let i = 0; i < time.length; i++) {
          const digit = digitsRef.current[i];
          if (digit && digit.textContent !== time[i]) digit.textContent = time[i];
        }
        timeRef.current.dateTime = date.toISOString();
        const accessibleTime = timeRef.current.querySelector("[data-clock-accessible]");
        if (accessibleTime) accessibleTime.textContent = time;
      }
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      if (key === lastDay) return;
      lastDay = key;
      const year = date.getFullYear();
      const day = 1 + (Date.UTC(year, date.getMonth(), date.getDate()) - Date.UTC(year, 0, 1)) / 86400000;
      const total = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
      const label = `Day ${day} / ${total} · ${year}`;
      if (desktopRef.current) desktopRef.current.textContent = preview ? label : full.format(date);
      if (mobileRef.current) mobileRef.current.textContent = preview ? label : short.format(date);
    };
    update();
    if (preview) return;
    const interval = window.setInterval(update, 1000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", update);
    };
  }, [language, previewDate]);

  return (
    <div className="portal-clock">
      <time ref={timeRef} className="portal-clock-time">
        <span data-clock-accessible style={{ position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" }}>--:--:--</span>
        {"--:--:--".split("").map((character, index) => (
          <span key={index} className={character === ":" ? "portal-clock-colon" : "portal-clock-digit"} aria-hidden="true" ref={node => { if (node) digitsRef.current[index] = node; }}>{character}</span>
        ))}
      </time>
      <div ref={desktopRef} className="portal-clock-date portal-clock-date-desktop">{"\u00a0"}</div>
      <div ref={mobileRef} className="portal-clock-date portal-clock-date-mobile">{"\u00a0"}</div>
    </div>
  );
});
