/* File Location: shivanyams/src/components/animation/Clock/PortalClock.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 0de7a9675e0dfb0b520db997e03f807a1fcba94e
 * Both repositories are read-only references.
 */
// Cleanup Status: Cleanup Pending
// Cleanup Info: One custom semantic live clock, no suitable SDK clock component; 24-hour time and stable calendar labels; memoized clock isolates unrelated sky renders. Hidden server placeholder reserves clock layout and layout effect resolves local time before client paint. No new CSS selectors. Browser/locale regression pending.

"use client";

import "./../../../styles/legacy/components/animation/Clock/PortalClock.css";

import { memo, useLayoutEffect, useMemo, useState } from "react";
import { usePortalLanguage } from "../../portal/context/PortalLanguageContext";

type ClockLanguage = "en" | "mr" | "hi";

const LOCALES: Record<ClockLanguage, string> = {
  en: "en-IN",
  mr: "mr-IN",
  hi: "hi-IN",
};

export const PortalClock = memo(function PortalClock({ previewDate = "" }: { previewDate?: string }) {
  const { language } = usePortalLanguage();
  const [now, setNow] = useState<Date | null>(null);

  useLayoutEffect(() => {
    const update = () => {
      const next = new Date();
      setNow(previous => previous && Math.floor(previous.getTime() / 1000) === Math.floor(next.getTime() / 1000) ? previous : next);
    };

    update();

    const interval = window.setInterval(update, 1000);

    return () => window.clearInterval(interval);
  }, []);

  // Keep both clock rows in the initial layout without displaying a fake time.
  const simulated = previewDate ? new Date(previewDate) : null;
  const preview = simulated && Number.isFinite(simulated.getTime()) ? simulated : null;
  const displayDate = preview ?? now ?? new Date(2000, 8, 30);
  const year = displayDate.getFullYear();
  const day = 1 + Math.round((Date.UTC(year, displayDate.getMonth(), displayDate.getDate()) - Date.UTC(year, 0, 1)) / 86400000);
  const daysInYear = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
  const previewLabel = `Day ${day} / ${daysInYear} · ${year}`;

  const locale = LOCALES[language as ClockLanguage] ?? LOCALES.en;

  const hours = displayDate.getHours();
  const hoursText = String(hours).padStart(2, "0");
  const minutesText = String(displayDate.getMinutes()).padStart(2, "0");
  const secondsText = String(displayDate.getSeconds()).padStart(2, "0");

  const time = `${hoursText}:${minutesText}:${secondsText}`;

  const dateKey = `${year}-${displayDate.getMonth()}-${displayDate.getDate()}`;
  const { fullDate, shortDate } = useMemo(() => {
    const [y, m, d] = dateKey.split("-").map(Number);
    const calendarDate = new Date(y, m, d);
    const dateOptions: Intl.DateTimeFormatOptions = { day: "numeric", year: "numeric" };
    return {
      fullDate: new Intl.DateTimeFormat(locale, { ...dateOptions, weekday: "long", month: "long" }).format(calendarDate),
      shortDate: new Intl.DateTimeFormat(locale, { ...dateOptions, weekday: language === "en" ? "short" : "long", month: language === "en" ? "short" : "long" }).format(calendarDate),
    };
  }, [dateKey, locale, language]);

  return (
    <div className="portal-clock" aria-hidden={!now || undefined} style={now ? undefined : { visibility: "hidden" }}>
      <time className="portal-clock-time" dateTime={now ? displayDate.toISOString() : undefined} aria-label={now ? time : undefined}>{time}</time>
      <div className="portal-clock-date portal-clock-date-desktop">{preview ? previewLabel : fullDate}</div>
      <div className="portal-clock-date portal-clock-date-mobile">{preview ? previewLabel : shortDate}</div>
    </div>
  );
});
