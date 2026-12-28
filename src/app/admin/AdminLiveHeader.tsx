"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshIcon } from "shivanya-ui";
import { AnimatedNumber } from "@/components/admin/AnimatedNumber";
import { authenticatedFetch } from "@/lib/authenticated-fetch";
import { getPortalApiUrl } from "@/components/portal/category/CategoryGrid";

type Live = { checked_at: string; total: number; buckets: number[]; bucket_seconds: number; minute_buckets: number[] };
const zone = "Asia/Kolkata";
const clockFormat = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
const dateFormat = new Intl.DateTimeFormat("en-GB", { timeZone: zone, day: "numeric", month: "long", year: "numeric" });
const dayFormat = new Intl.DateTimeFormat("en-GB", { timeZone: zone, weekday: "long" });
const keyFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" });
const valid = (value: number) => Number.isSafeInteger(value) && value >= 0;
const count = (value: number) => value.toLocaleString("en-IN");

// Animate only real server samples, never generate traffic.
function TrafficWave({ samples, minutes }: { samples: number[] | undefined; minutes: number[] | undefined }) {
  const [display, setDisplay] = useState<number[]>(() => samples ?? Array(12).fill(0));
  const current = useRef(display);
  useEffect(() => {
    if (!samples) return;
    const from = current.current;
    if (samples.every((value, i) => value === from[i])) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = samples; setDisplay(samples); return;
    }
    let frame = 0;
    let start: number | undefined;
    const tick = (time: number) => {
      start ??= time;
      const p = Math.min(1, (time - start) / 700);
      const next = samples.map((value, i) => from[i] + (value - from[i]) * (1 - Math.pow(1 - p, 3)));
      current.current = next; setDisplay(next);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [samples]);
  // A shared scale for the whole window; flat when all samples are zero.
  const max = Math.max(1, ...display);
  const points = display.map((value, i) => [i * 300 / 11, 48 - value / max * 42]);
  const path = points.map(([x, y], i) => {
    if (!i) return `M${x},${y}`;
    const [px, py] = points[i - 1];
    const mid = (px + x) / 2;
    return `C${mid},${py} ${mid},${y} ${x},${y}`;
  }).join(" ");
  const minuteMax = Math.max(1, ...(minutes ?? []));
  const recent = samples?.reduce((sum, v) => sum + v, 0);
  return <div className="command-live-activity">
    <div className="command-live-top"><span>LIVE TRAFFIC · 60s</span><strong>{recent === undefined ? "—" : `+${count(recent)}`}</strong></div>
    <svg className="command-live-wave" viewBox="0 0 300 52" preserveAspectRatio="none" role="img" aria-label={samples ? `Website views in twelve completed five-second intervals: ${samples.join(", ")}` : "Traffic unavailable"}>
      <path d="M0 10H300 M0 29H300 M0 48H300" stroke="#9BAFC7" strokeOpacity=".18" strokeDasharray="3 5" fill="none"/>
      {samples && <><path d={`${path} L300,52 L0,52 Z`} fill="#69D6DD" fillOpacity=".12"/><path d={path} fill="none" stroke="#69D6DD" strokeWidth="5" strokeOpacity=".12" vectorEffect="non-scaling-stroke"/><path d={path} fill="none" stroke="#69D6DD" strokeWidth="1.7" vectorEffect="non-scaling-stroke"/></>}
    </svg>
    <div className="command-live-minutes" aria-label="Five completed rolling 60-second intervals, oldest to newest">{Array.from({length:5}, (_, i) => {
      const v = minutes?.[i];
      return <div key={i} title={`${v === undefined ? "Unavailable" : count(v)} views · ${5-i}–${4-i} min ago`}><small>{v === undefined ? "—" : count(v)}</small><div className="command-live-minute-track"><span style={{height:`${v === undefined ? 0 : v / minuteMax * 100}%`}}/></div><small>{i === 4 ? "60s" : `−${4-i}m`}</small></div>;
    })}</div>
  </div>;
}

function HeaderClock() {
  const [now, setNow] = useState<Date | null>(null);
  const [calendar, setCalendar] = useState<{ day: string; text: string | null } | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);
  const day = now ? keyFormat.format(now) : "";
  useEffect(() => {
    if (!day) return;
    let alive = true;
    void import("./marathi-calendar").then(({ marathiDate }) => {
      if (alive) setCalendar({ day, text: marathiDate(day) });
    }).catch(() => { if (alive) setCalendar({ day, text: null }); });
    return () => { alive = false; };
  }, [day]);
  return <div className="command-live-clock"><span>{now ? dayFormat.format(now) : "—"}</span><time className="command-live-digits">{now ? clockFormat.format(now) : "--:--:--"}</time><small>{now ? dateFormat.format(now) : "—"} · IST</small><small lang="mr" title="Approximate amanta date at Maharashtra reference sunrise; verify with a local Panchang">{calendar?.day === day && calendar.text ? calendar.text + " (अंदाजे)" : "पंचांग उपलब्ध नाही"}</small></div>;
}

export default function AdminLiveHeader({ account }: { account: string }) {
  const [snapshot, setSnapshot] = useState<Live | null>(null);
  const [stale, setStale] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [revision, setRevision] = useState(0);
  // Animate once on mount and on manual refresh, not on background polling.
  const [manualSpin, setManualSpin] = useState(true);
  useEffect(() => {
    if (!manualSpin) return;
    const timer = window.setTimeout(() => setManualSpin(false), 1250);
    return () => window.clearTimeout(timer);
  }, [manualSpin]);
  useEffect(() => {
    const controller = new AbortController();
    let running = false;
    async function load() {
      if (running || controller.signal.aborted || document.visibilityState !== "visible") return;
      running = true;
      setRefreshing(true);
      try {
        const response = await authenticatedFetch(getPortalApiUrl("admin/live-website-views/"), { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Unavailable");
        const data = await response.json() as Live;
        if (!valid(data.total) || data.bucket_seconds !== 5 || !Array.isArray(data.buckets) || data.buckets.length !== 12 || !data.buckets.every(valid) || !Array.isArray(data.minute_buckets) || data.minute_buckets.length !== 5 || !data.minute_buckets.every(valid) || data.minute_buckets[4] !== data.buckets.reduce((sum, v) => sum + v, 0) || !Number.isFinite(Date.parse(data.checked_at))) throw new Error("Invalid snapshot");
        if (!controller.signal.aborted) { setSnapshot(data); setStale(Date.now() - Date.parse(data.checked_at) > 20000); }
      } catch { if (!controller.signal.aborted) setStale(true); }
      finally { running = false; if (!controller.signal.aborted) setRefreshing(false); }
    }
    void load();
    const timer = window.setInterval(() => void load(), 5000);
    document.addEventListener("visibilitychange", load);
    return () => { controller.abort(); window.clearInterval(timer); document.removeEventListener("visibilitychange", load); };
  }, [account, revision]);
  const totalRecent = snapshot?.buckets.reduce((sum, value) => sum + value, 0);
  return <header className="command-center-hero command-live-header">
    <div className="command-live-top"><h1>SHIVANYAMS · COMMAND CENTER</h1><button type="button" aria-label="Refresh live views" title="Refresh live views" onClick={() => { setManualSpin(true); setRevision(value => value + 1); }} disabled={refreshing || manualSpin} data-animating={manualSpin} className="command-live-refresh"><RefreshIcon size={17} style={{ color: "inherit" }}/></button></div>
    <div className="command-live-main">
      <div className="command-live-counter"><div className="command-live-label"><i data-stale={stale || !snapshot}/>{stale ? "LAST KNOWN WEBSITE VIEWS" : "LIVE WEBSITE VIEWS"}</div><strong className="command-live-digits" title="All recorded public and classified website views; excludes post events and dashboard routes">{snapshot ? <AnimatedNumber value={snapshot.total} fromCurrent/> : "—"}</strong><small className="command-live-rate">{totalRecent === undefined ? "—" : `+${(totalRecent / 60).toLocaleString("en-IN", {maximumFractionDigits: 1})}/sec avg · 60s`}</small><small>All time{snapshot && ` · ${clockFormat.format(new Date(snapshot.checked_at))}`}</small></div>
      <TrafficWave samples={snapshot?.buckets} minutes={snapshot?.minute_buckets}/>
      <HeaderClock/>
    </div>
  </header>;
}
