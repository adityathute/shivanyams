/* File Location: shivanyams/src/app/admin/statistics/StatisticsCards.tsx
 * References: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2), read-only.
 * Repository Commit: 8b993e69c9657264ad14a587643cff1848b454ca
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: SDK Select and StocksIcon/TrendingUpIcon/TrendingDownIcon/ArrowLeftIcon; Next Link; existing admin stat cards and scoped CSS. Runtime pending.
 */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon, Select, StocksIcon, TrendingDownIcon, TrendingUpIcon } from "shivanya-ui";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { adminFetch, formatCompactNumber } from "../admin-utils";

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
type Period = "7" | "30" | "180" | "365" | "all";
const PERIODS = [
  { value: "7", label: "Last 7 Days" }, { value: "30", label: "Last 30 Days" },
  { value: "180", label: "Last 6 Months" }, { value: "365", label: "Last 1 Year" },
  { value: "all", label: "Since Published" },
];

export function StatisticsCards({ refreshKey, onOpen }: { refreshKey: number; onOpen: (key: MetricKey) => void }) {
  const [period, setPeriod] = useState<Period>("30");
  const [result, setResult] = useState<{ period: Period; metrics: Record<MetricKey, Metric> } | null>(null);
  const [error, setError] = useState("");
  const [failedPeriod, setFailedPeriod] = useState<Period | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    adminFetch(API_URL + "/admin/stats/?type=statistics&period=" + period, { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Unable to load statistics (" + response.status + ").");
        return response.json();
      })
      .then(payload => { if (!controller.signal.aborted) { setResult(payload); setFailedPeriod(null); setError(""); } })
      .catch(err => { if (!controller.signal.aborted) { setFailedPeriod(period); setError(err instanceof Error ? err.message : "Unable to load statistics."); } });
    return () => controller.abort();
  }, [period, refreshKey, retry]);
  const metrics = result?.period === period ? result.metrics : null;
  const loading = !metrics && failedPeriod !== period;
  return (
    <>
      <header className="admin-topbar admin-statistics-header">
        <div>
          <span className="admin-eyebrow">SHIVANYAMS CONTENT MANAGEMENT</span>
          <h1><StocksIcon size={24} /> Statistics</h1>
          <p>Monitor website performance and activity.</p>
        </div>
        <div className="admin-top-actions admin-statistics-controls">
          <Link href="/admin" className="admin-secondary-button"><ArrowLeftIcon size={16} /> Dashboard</Link>
          <Select size="sm" aria-label="Statistics period" value={period} options={PERIODS} onChange={event => setPeriod(event.target.value as Period)} />
        </div>
      </header>
      <p className="admin-statistics-note">{period === "all" ? "All recorded activity." : "Compared with the preceding equal-length period."} Status cards show current totals. Tags count distinct current tags on posts created in the period; reactions, saved posts and subscribers count retained records. Detailed analytics open all-time history.</p>
      {failedPeriod === period && <div role="alert" className="admin-statistics-error">{error} <button className="admin-secondary-button" onClick={() => { setFailedPeriod(null); setRetry(value => value + 1); }}>Retry</button></div>}
      <div className="admin-stats-stack" aria-busy={loading}>
        {[ITEMS.slice(0, 9), ITEMS.slice(9)].map((items, group) => (
          <section key={group} className={`admin-stats${group ? " admin-stats-secondary" : ""}`} aria-label={group ? "Engagement statistics" : "Website and content statistics"}>
            {items.map(([key, label, type]) => {
              const metric = metrics?.[key];
              const previous = metric?.previous;
              const change = metric && previous != null && previous > 0 ? (metric.value - previous) * 100 / previous : null;
              const trend = change === null ? metric && previous === 0 && metric.value > 0 ? "up" : "flat" : change > 0 ? "up" : change < 0 ? "down" : "flat";
              return (
                <article key={key} className={`admin-stat-card admin-stat-${type} admin-stat-clickable admin-statistics-card`}>
                  <button type="button" disabled={!metric} onClick={() => onOpen(key)} aria-label={`View ${label.toLowerCase()} details`}>
                    <span>{label}</span>
                    <strong>{metric ? formatCompactNumber(metric.value) : "—"}</strong>
                    {loading ? <small className="admin-statistics-comparison">Loading…</small> : metric?.snapshot ? <small className="admin-statistics-comparison">Current status</small> : period === "all" ? <small className="admin-statistics-comparison">All-time total</small> : metric && previous != null ? (
                      <small className={`admin-statistics-comparison trend-${trend}`}>
                        {trend === "up" ? <TrendingUpIcon size={16} /> : trend === "down" ? <TrendingDownIcon size={16} /> : <StocksIcon size={16} />}
                        {change === null && metric.value > 0 ? "New" : `${Math.abs(change ?? 0).toFixed(1)}%`} ({formatCompactNumber(previous)})
                      </small>
                    ) : <small className="admin-statistics-comparison">Unavailable</small>}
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
