/* File Location: shivanyams/src/app/admin/AdminLiveHeader.tsx
 * References: SDK UI 1.2.0 / Auth 1.1.0 (read-only).
 * Cleanup Status: Not Reviewed; existing live header and SDK RefreshIcon; shared ResponsiveNumber reused.
 */
"use client";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";

import { useEffect, useRef, useState } from "react";
import { CommandNumber } from "./CommandNumber";
import { CommandHeaderSkeleton } from "./CommandCenterSkeleton";
import { authenticatedFetch } from "@/lib/authenticated-fetch";
import { getPortalApiUrl } from "@/components/portal/category/CategoryGrid";

import { advanceTrafficRange, initialTrafficRange, trafficBarGroups, formatTrafficAge, type TrafficRange } from "./traffic-range";

type History = { checked_at: string; buckets: number[]; bucket_seconds: number };
type Live = { checked_at: string; total_checked_at?: string; total: number; buckets: number[]; bucket_seconds: number; minute_buckets: number[]; five_minute_buckets: number[]; history: Record<"1h" | "24h", History> };
type RangeMode = "auto" | TrafficRange;
const rangeLabels: Record<TrafficRange, string> = { "60s": "60s", "5m": "5m", "1h": "1h", "24h": "24h" };
const zone = "Asia/Kolkata";
const clockFormat = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
const dateFormat = new Intl.DateTimeFormat("en-GB", { timeZone: zone, day: "numeric", month: "long", year: "numeric" });
const dayFormat = new Intl.DateTimeFormat("en-GB", { timeZone: zone, weekday: "long" });
const keyFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" });
const valid = (value: number) => Number.isSafeInteger(value) && value >= 0;
const count = (value: number) => value.toLocaleString("en-IN");
const validSeries = (value: unknown, length: number): value is number[] => Array.isArray(value) && value.length === length && value.every(valid);
const validHistory = (value: History | undefined, width: number) => Boolean(value && value.bucket_seconds === width && validSeries(value.buckets, 12) && Number.isFinite(Date.parse(value.checked_at)));

// Animate only real server samples, never generate traffic.
function TrafficWave({ samples, minutes, range, mode, onMode, cutoff }: { samples: number[] | undefined; minutes: number[] | undefined; range: TrafficRange; mode: RangeMode; onMode: (mode: RangeMode) => void; cutoff?: string }) {
  const [display, setDisplay] = useState<number[]>(() => samples ?? Array(12).fill(0));
  const current = useRef(display);
  const previousRange = useRef(range);
  useEffect(() => {
    if (!samples) return;
    if (previousRange.current !== range) {
      previousRange.current = range;
      current.current = samples;
      const frame = requestAnimationFrame(() => setDisplay(samples));
      return () => cancelAnimationFrame(frame);
    }
    const from = current.current;
    if (samples.every((value, i) => value === from[i])) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = samples;
      const frame = requestAnimationFrame(() => setDisplay(samples));
      return () => cancelAnimationFrame(frame);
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
  }, [samples, range]);
  // A shared scale for the whole window; flat when all samples are zero.
  const max = Math.max(1, ...display);
  const points = display.map((value, i) => [i * 300 / 11, 48 - value / max * 42]);
  const path = points.map(([x, y], i) => {
    if (!i) return `M${x},${y}`;
    const [px, py] = points[i - 1];
    const mid = (px + x) / 2;
    return `C${mid},${py} ${mid},${y} ${x},${y}`;
  }).join(" ");
  const bars = trafficBarGroups(range, samples, minutes);
  const barMax = Math.max(1, ...(bars.values ?? []));
  const recent = samples?.reduce((sum, v) => sum + v, 0);
  return <div className="command-live-activity">
    <div className="command-live-top"><span title={cutoff ? `Completed data through ${clockFormat.format(new Date(cutoff))} IST` : "Traffic unavailable"}>LIVE TRAFFIC · {rangeLabels[range]}</span><select className="command-live-range" aria-label="Traffic time range" value={mode} onChange={event => onMode(event.target.value as RangeMode)}><option value="auto">AUTO</option>{(Object.keys(rangeLabels) as TrafficRange[]).map(key => <option key={key} value={key}>{rangeLabels[key]}</option>)}</select><strong>{recent === undefined ? "—" : <>+<CommandNumber value={recent}/></>}</strong></div>
    <svg className="command-live-wave" viewBox="0 0 300 52" preserveAspectRatio="none" role="img" aria-label={samples ? `All navigation views over ${range}, twelve completed intervals, ending ${cutoff ?? "unknown"}: ${samples.join(", ")}` : "Traffic unavailable"}>
      <path d="M0 10H300 M0 29H300 M0 48H300" stroke="#9BAFC7" strokeOpacity=".18" strokeDasharray="3 5" fill="none"/>
      {samples && <><path d={`${path} L300,52 L0,52 Z`} fill="#69D6DD" fillOpacity=".12"/><path d={path} fill="none" stroke="#69D6DD" strokeWidth="5" strokeOpacity=".12" vectorEffect="non-scaling-stroke"/><path d={path} fill="none" stroke="#69D6DD" strokeWidth="1.7" vectorEffect="non-scaling-stroke"/></>}
    </svg>
    <div className="command-live-minutes" style={{gridTemplateColumns:`repeat(${bars.count},minmax(0,1fr))`}} title={cutoff ? `Completed ${range} intervals through ${clockFormat.format(new Date(cutoff))} IST` : "Traffic unavailable"} aria-label={`${bars.count} completed ${formatTrafficAge(bars.seconds)} intervals over ${range}, oldest to newest`}>{Array.from({length:bars.count}, (_, i) => {
      const v = bars.values?.[i];
      const older = formatTrafficAge((bars.count-i)*bars.seconds);
      const newer = formatTrafficAge((bars.count-i-1)*bars.seconds);
      return <div key={`${range}-${i}`} title={`${v === undefined ? "Unavailable" : count(v)} views · ${older}–${newer} before cutoff`}><small>{v === undefined ? "—" : <CommandNumber value={v}/>}</small><div className="command-live-minute-track"><span style={{height:`${v === undefined ? 0 : v / barMax * 100}%`}}/></div><small>−{older}</small></div>;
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
  return <div className="command-live-clock"><span>{now ? dayFormat.format(now) : "—"}</span><time className="command-live-digits" dateTime={now?.toISOString()}>{now ? clockFormat.format(now) : "--:--:--"}</time><small>{now ? dateFormat.format(now) : "—"} · IST</small><small lang="mr" title="Approximate amanta date at Maharashtra reference sunrise; verify with a local Panchang">{calendar?.day === day && calendar.text ? calendar.text + " (अंदाजे)" : "पंचांग उपलब्ध नाही"}</small></div>;
}

export default function AdminLiveHeader({ account }: { account: string }) {
  const [snapshot, setSnapshot] = useState<Live | null>(null);
  const [mode, setMode] = useState<RangeMode>("auto");
  const [autoRange, setAutoRange] = useState<TrafficRange>("60s");
  const rangeState = useRef(initialTrafficRange());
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
        if (!valid(data.total) || (data.total_checked_at !== undefined && !Number.isFinite(Date.parse(data.total_checked_at))) || data.bucket_seconds !== 5 || !Array.isArray(data.buckets) || data.buckets.length !== 12 || !data.buckets.every(valid) || !Array.isArray(data.minute_buckets) || data.minute_buckets.length !== 5 || !data.minute_buckets.every(valid) || data.minute_buckets[4] !== data.buckets.reduce((sum, v) => sum + v, 0) || !Number.isFinite(Date.parse(data.checked_at))) throw new Error("Invalid snapshot");
        if (!validSeries(data.five_minute_buckets, 12) || data.five_minute_buckets.reduce((sum, v) => sum + v, 0) !== data.minute_buckets.reduce((sum, v) => sum + v, 0) || !validHistory(data.history?.["1h"], 300) || !validHistory(data.history?.["24h"], 7200)) throw new Error("Invalid traffic history");
        if (!controller.signal.aborted) {
          rangeState.current = advanceTrafficRange(rangeState.current, data.checked_at, data.buckets.reduce((sum, v) => sum + v, 0), data.minute_buckets.reduce((sum, v) => sum + v, 0));
          setAutoRange(rangeState.current.range);
          setSnapshot(data); setStale(Date.now() - Date.parse(data.total_checked_at ?? data.checked_at) > 20000);
        }
      } catch { if (!controller.signal.aborted) setStale(true); }
      finally { running = false; if (!controller.signal.aborted) setRefreshing(false); }
    }
    void load();
    const timer = window.setInterval(() => void load(), 5000);
    document.addEventListener("visibilitychange", load);
    return () => { controller.abort(); window.clearInterval(timer); document.removeEventListener("visibilitychange", load); };
  }, [account, revision]);
  const totalRecent = snapshot?.buckets.reduce((sum, value) => sum + value, 0);
  const range = mode === "auto" ? autoRange : mode;
  const samples = range === "60s" ? snapshot?.buckets : range === "5m" ? snapshot?.five_minute_buckets : snapshot?.history[range].buckets;
  const cutoff = range === "60s" || range === "5m" ? snapshot?.checked_at : snapshot?.history[range].checked_at;
  if (!snapshot && !stale) return <CommandHeaderSkeleton/>;
  return <header className="command-center-hero command-live-header">
    <div className="command-live-top"><h1>SHIVANYAMS · COMMAND CENTER</h1><button type="button" aria-label="Refresh live views" title="Refresh live views" onClick={() => { setManualSpin(true); setRevision(value => value + 1); }} disabled={refreshing || manualSpin} data-animating={manualSpin||refreshing} className="command-live-refresh"><RefreshGlyph size={17} spinning={manualSpin||refreshing}/></button></div>
    <div className="command-live-main">
      <div className="command-live-counter"><div className="command-live-label"><i data-stale={stale || !snapshot}/>{stale ? "LAST KNOWN TOTAL VIEWS" : "LIVE TOTAL VIEWS"}</div><strong className="command-live-digits" title="All recorded navigation views: public, registered, bots, Admin, Staff and Django Admin; excludes separate post events and monitoring routes">{snapshot ? <CommandNumber value={snapshot.total}/> : "—"}</strong><small className="command-live-rate">{totalRecent === undefined ? "—" : <><CommandNumber value={totalRecent / 60} decimals={1} prefix="+"/>/sec avg · 60s</>}</small><small>All time{snapshot && ` · ${clockFormat.format(new Date(snapshot.total_checked_at ?? snapshot.checked_at))}`}</small></div>
      <TrafficWave samples={samples} minutes={snapshot?.minute_buckets} range={range} mode={mode} onMode={setMode} cutoff={cutoff}/>
      <HeaderClock/>
    </div>
  </header>;
}
