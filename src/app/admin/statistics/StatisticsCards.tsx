/* File Location: shivanyams/src/app/admin/statistics/StatisticsCards.tsx
 * References: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2), read-only.
 * Repository Commit: 8b993e69c9657264ad14a587643cff1848b454ca
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: SDK Select and StocksIcon/TrendingUpIcon/TrendingDownIcon; existing admin stat cards and scoped CSS. Account-scoped session cache, rolling 24-hour refresh, app-local AnimatedNumber from current value, SDK RefreshIcon; two trend icons and zero fallback retained. Keep the last available period visible on cache misses; no skeletons or fabricated initial counts. Runtime pending.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshIcon, Select, StocksIcon, TrendingDownIcon, TrendingUpIcon } from "shivanya-ui";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { adminFetch, formatCompactNumber } from "../admin-utils";
import { AnimatedNumber } from "../../../components/admin/AnimatedNumber";

const ITEMS = [
  ["users", "Portal users", "users"], ["website_views", "Website views", "website"],
  ["website_visitors", "Website visitors", "website"], ["questions", "Questions", "content"],
  ["post_views", "Post views", "posts"], ["post_visitors", "Post visitors", "posts"],
  ["edited", "Edited posts", "content"], ["drafts", "Drafts", "content"], ["review", "Pending review", "content"],
  ["likes", "Likes", "posts"], ["dislikes", "Dislikes", "posts"], ["comments", "Comments", "posts"],
  ["replies", "Replies", "posts"], ["tags", "Tags", "posts"], ["shares", "Shares", "posts"],
  ["saved", "Saved posts", "posts"], ["reports", "Reports", "posts"], ["subscribers", "Subscribers", "posts"],
] as const;
type MetricKey = typeof ITEMS[number][0];
type Metric = { value: number; previous: number | null; snapshot: boolean };
type Period = "24h" | "7" | "30" | "180" | "365" | "all";
const PERIODS = [
  { value: "24h", label: "Last 24 Hours" },
  { value: "7", label: "Last 7 Days" }, { value: "30", label: "Last 30 Days" },
  { value: "180", label: "Last 6 Months" }, { value: "365", label: "Last 1 Year" },
  { value: "all", label: "Since Published" },
];

type Metrics = Record<MetricKey, Metric>;
type StatisticsCache = { period: Period; data: Partial<Record<Period, Metrics>>; lastPeriod?: Period };

function validMetrics(value: unknown): value is Metrics {
  if (!value || typeof value !== "object") return false;
  const metrics = value as Partial<Metrics>;
  return ITEMS.every(([key]) => {
    const metric = metrics[key];
    return metric && Number.isFinite(metric.value) && metric.value >= 0 &&
      (metric.previous === null || (Number.isFinite(metric.previous) && metric.previous >= 0)) &&
      typeof metric.snapshot === "boolean";
  });
}

function readCache(key: string): StatisticsCache {
  try {
    const raw = JSON.parse(sessionStorage.getItem(key) || "null");
    if (raw && PERIODS.some(option => option.value === raw.period)) {
      const data: StatisticsCache["data"] = {};
      for (const option of PERIODS) {
        const period = option.value as Period;
        if (validMetrics(raw.data?.[period])) data[period] = raw.data[period];
      }
      const lastPeriod = PERIODS.find(option => option.value === raw.lastPeriod)?.value as Period | undefined;
      return { period: "30", data, lastPeriod };
    }
  } catch { /* Storage may be unavailable. */ }
  return { period: "30", data: {} };
}

export function StatisticsCards({ refreshKey, accountId, onOpen }: { refreshKey: number; accountId: string; onOpen: (key: MetricKey) => void }) {
  // This component mounts only after verified admin authorization.
  const cacheKey = "shivanyams:admin-statistics:v1:" + accountId;
  const [cache, setCache] = useState(() => readCache(cacheKey));
  const [error, setError] = useState("");
  const [failedPeriod, setFailedPeriod] = useState<Period | null>(null);
  const [retry, setRetry] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const period = cache.period;
  const lastRequest = useRef(0);
  useEffect(() => {
    const refreshVisible = () => {
      if (document.visibilityState !== "visible" || pending.current || Date.now() - lastRequest.current < 4000) return;
      setRetry(value => value + 1);
    };
    const timer = window.setInterval(refreshVisible, period === "24h" ? 15000 : 60000);
    const restore = () => refreshVisible();
    window.addEventListener("pageshow", restore);
    window.addEventListener("focus", restore);
    document.addEventListener("visibilitychange", restore);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("focus", restore);
      document.removeEventListener("visibilitychange", restore);
    };
  }, [period]);
  useEffect(() => {
    try { sessionStorage.setItem(cacheKey, JSON.stringify(cache)); } catch { /* Optional cache. */ }
  }, [cache, cacheKey]);
  useEffect(() => {
    const controller = new AbortController();
    pending.current = controller;
    lastRequest.current = Date.now();
    // Defer synchronous state changes so the previous successful values stay mounted.
    queueMicrotask(() => { if (!controller.signal.aborted) setRefreshing(true); });
    adminFetch(API_URL + "/admin/stats/?type=statistics&period=" + period, { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Unable to load statistics (" + response.status + ").");
        const payload = await response.json();
        if (payload.period !== period || !validMetrics(payload.metrics)) throw new Error("Invalid statistics response.");
        return payload.metrics as Metrics;
      })
      .then(metrics => {
        if (controller.signal.aborted) return;
        setCache(current => {
          const old = current.data[period];
          if (current.lastPeriod === period && old && ITEMS.every(([key]) => old[key].value === metrics[key].value &&
              old[key].previous === metrics[key].previous && old[key].snapshot === metrics[key].snapshot)) return current;
          return { ...current, lastPeriod: period, data: { ...current.data, [period]: metrics } };
        });
        setFailedPeriod(null);
        setError("");
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setFailedPeriod(period);
          setError(err instanceof Error ? err.message : "Unable to load statistics.");
        }
      })
      .finally(() => {
        if (pending.current === controller) {
          pending.current = null;
          setRefreshing(false);
        }
      });
    return () => { controller.abort(); if (pending.current === controller) pending.current = null; };
  }, [period, refreshKey, retry]);
  const requestedMetrics = cache.data[period];
  const fallbackPeriod = cache.lastPeriod && cache.data[cache.lastPeriod] ? cache.lastPeriod : PERIODS.find(option => cache.data[option.value as Period])?.value as Period | undefined;
  const displayedPeriod = requestedMetrics ? period : fallbackPeriod;
  const metrics = displayedPeriod ? cache.data[displayedPeriod] : undefined;
  const loading = !requestedMetrics && failedPeriod !== period;
  return (
    <>
      <header className="admin-topbar admin-statistics-header">
        <div>
          <span className="admin-eyebrow">SHIVANYAMS CONTENT MANAGEMENT</span>
          <h1><StocksIcon size={24} /> Statistics</h1>
          <p>Monitor website performance and activity.</p>
        </div>
        <div className="admin-top-actions admin-statistics-controls">
          <Select size="sm" aria-label="Statistics period" value={period} options={PERIODS} onChange={event => setCache(current => ({ ...current, period: event.target.value as Period }))} />
          <button type="button" className="admin-refresh-button admin-statistics-refresh" aria-label="Refresh statistics" title="Refresh statistics" disabled={refreshing} onClick={() => { if (!pending.current) setRetry(value => value + 1); }}><RefreshIcon size={16} /></button>
        </div>
      </header>
      <p className="admin-statistics-note" title="Status totals are current snapshots; 0.0% is a fallback for undefined comparisons. Engagement counts use retained records; detail views show all-time history.">{displayedPeriod && displayedPeriod !== period ? `Showing ${PERIODS.find(option => option.value === displayedPeriod)?.label} until updated.` : period === "all" ? "All-time statistics." : "Compared to the previous period."}</p>
      {failedPeriod === period && <div role="alert" className="admin-statistics-error">{error} <button className="admin-secondary-button" onClick={() => { setFailedPeriod(null); setRetry(value => value + 1); }}>Retry</button></div>}
      <div className="admin-stats-stack" aria-busy={loading}>
        {[ITEMS.slice(0, 9), ITEMS.slice(9)].map((items, group) => (
          <section key={group} className={`admin-stats${group ? " admin-stats-secondary" : ""}`} aria-label={group ? "Engagement statistics" : "Website and content statistics"}>
            {items.map(([key, label, type]) => {
              const metric = metrics?.[key];
              const previous = metric?.previous;
              const change = metric && previous != null && previous > 0 ? (metric.value - previous) * 100 / previous : null;
              const trend = (change ?? 0) < 0 ? "down" : "up";
              return (
                <article key={key} className={`admin-stat-card admin-stat-${type} admin-stat-clickable admin-statistics-card`}>
                  <button type="button" disabled={!metric} onClick={() => onOpen(key)} aria-label={`View ${label.toLowerCase()} details`}>
                    <span>{label}</span>
                    <strong>{metric ? <AnimatedNumber value={metric.value} fromCurrent /> : null}</strong>
                    {metric ? (
                      <small className={`admin-statistics-comparison trend-${trend}`} title={change === null ? "Display fallback: historical comparison unavailable or previous count is zero." : undefined}>
                        {trend === "down" ? <TrendingDownIcon size={16} /> : <TrendingUpIcon size={16} />}
                        {`${Math.abs(change ?? 0).toFixed(1)}%`}{previous != null && previous > 0 ? ` (${formatCompactNumber(previous)})` : ""}
                      </small>
                    ) : <small className="admin-statistics-comparison" aria-hidden="true" />}
                  </button>
                </article>
              );
            })}
          </section>
        ))}
      </div>
    </>
  );
}
