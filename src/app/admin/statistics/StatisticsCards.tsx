/* File Location: shivanyams/src/app/admin/statistics/StatisticsCards.tsx
 * References: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2), read-only.
 * Repository Commit: 8b993e69c9657264ad14a587643cff1848b454ca
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: SDK Select and StocksIcon/TrendingUpIcon/TrendingDownIcon; existing admin stat cards and scoped CSS. Account-scoped session cache, rolling 24-hour refresh, app-local AnimatedNumber from current value, SDK RefreshIcon; two trend icons and zero fallback retained. Keep the last available period visible on cache misses; no skeletons or fabricated initial counts. Runtime pending.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshIcon, Select, StocksIcon } from "shivanya-ui";
import { fetchStatisticsV2, isStatisticsV2, type StatisticsV2 } from "./statistics-api";
import { TrafficStatistics } from "./TrafficStatistics";
import { VisitorBehaviour } from "./VisitorBehaviour";
import { AudienceStatistics } from "./AudienceStatistics";
import { ContentStatistics } from "./ContentStatistics";
import { EngagementReports } from "./EngagementReports";
import { NonPublicStatistics } from "./NonPublicStatistics";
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
const SECTIONS = [
  { value: "overview", label: "Overview" },
  { value: "traffic", label: "Traffic" },
  { value: "behaviour", label: "Visitor Behaviour" },
  { value: "audience", label: "Audience" },
  { value: "content", label: "Content & Posts" },
  { value: "engagement", label: "Engagement & Reports" },
  { value: "excluded", label: "Admin & Bots" },
  { value: "details", label: "Detailed Records" },
] as const;
type Section = typeof SECTIONS[number]["value"];
const EXTRA_KEYS: readonly MetricKey[] = ["post_views", "post_visitors", "edited", "drafts", "review", "tags"];
const PERIODS = [
  { value: "24h", label: "Last 24 Hours" },
  { value: "7", label: "Last 7 Days" }, { value: "30", label: "Last 30 Days" },
  { value: "180", label: "Last 6 Months" }, { value: "365", label: "Last 1 Year" },
  { value: "all", label: "Since Published" },
];

type Metrics = Record<MetricKey, Metric>;
type StatisticsEntry = { metrics: Metrics; dashboard: StatisticsV2 };
type StatisticsCache = { period: Period; data: Partial<Record<Period, StatisticsEntry>>; lastPeriod?: Period };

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
        const entry = raw.data?.[period];
        if (validMetrics(entry?.metrics) && isStatisticsV2(entry?.dashboard)) data[period] = entry;
      }
      const lastPeriod = PERIODS.find(option => option.value === raw.lastPeriod)?.value as Period | undefined;
      return { period: raw.period as Period, data, lastPeriod };
    }
  } catch { /* Storage may be unavailable. */ }
  return { period: "30", data: {} };
}

export function StatisticsCards({ refreshKey, accountId, onOpen }: { refreshKey: number; accountId: string; onOpen: (key: MetricKey) => void }) {
  // This component mounts only after verified admin authorization.
  const cacheKey = "shivanyams:admin-statistics:v2:" + accountId;
  const [cache, setCache] = useState(() => readCache(cacheKey));
  const [section, setSection] = useState<Section>("overview");
  const [detailKey, setDetailKey] = useState<MetricKey>("website_visitors");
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
    const timer = window.setInterval(refreshVisible, 60000);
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
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem(cacheKey, JSON.stringify(cache)); } catch { /* Optional cache. */ }
  }, [cache, cacheKey]);
  useEffect(() => {
    const controller = new AbortController();
    pending.current = controller;
    lastRequest.current = Date.now();
    // Defer synchronous state changes so the previous successful values stay mounted.
    queueMicrotask(() => { if (!controller.signal.aborted) setRefreshing(true); });
    fetchStatisticsV2(period, controller.signal)
      .then(payload => {
        if (controller.signal.aborted) return;
        if (!validMetrics(payload.metrics)) throw new Error("Invalid statistics metrics.");
        const entry = { metrics: payload.metrics, dashboard: payload.dashboard_v2 };
        setCache(current => ({ ...current, lastPeriod: period, data: { ...current.data, [period]: entry } }));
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
  const entry = displayedPeriod ? cache.data[displayedPeriod] : undefined;
  const metrics = entry?.metrics;
  const dashboard = entry?.dashboard;
  const mainCards = [
    { label: "Total Website Views", value: dashboard?.growth.current_views, note: "Selected period · public traffic", type: "website" },
    { label: "Unique Visitors", value: dashboard?.visitors.unique_visitors, note: "Resolved browser and account identities", type: "website" },
    { label: "Total Registered Users", value: null, note: dashboard?.unavailable.total_registered_users ?? "Authoritative Auth totals unavailable", type: "users" },
    { label: "Registered Visitors", value: dashboard?.visitors.registered_visitors, note: "Selected period · resolved accounts", type: "users" },
    { label: "Anonymous Visitors", value: dashboard?.visitors.anonymous_visitors, note: "Selected period · anonymous identities", type: "users" },
    { label: "New Registrations", value: null, note: dashboard?.unavailable.new_registrations ?? "Authoritative Auth registration events unavailable", type: "users" },
    { label: "Newsletter Subscribers", value: dashboard?.content_engagement.newsletter.active_subscribers, note: "Current active subscribers · all time", type: "content" },
    { label: "Active Visitors — Last 5 Min", value: dashboard?.active_last_5_minutes, note: "Recent recorded views, not live presence", type: "website" },
  ];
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
      <p className="admin-statistics-note" title="Current snapshots and selected-period metrics are labelled separately. Detail views may show all-time history.">{displayedPeriod && displayedPeriod !== period ? `Showing ${PERIODS.find(option => option.value === displayedPeriod)?.label} until updated.` : period === "all" ? "All-time statistics." : "Compared to the previous period."}</p>
      {failedPeriod === period && <div role="alert" className="admin-statistics-error">{error} <button className="admin-secondary-button" onClick={() => { setFailedPeriod(null); setRetry(value => value + 1); }}>Retry</button></div>}
      <nav aria-label="Statistics sections" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        {SECTIONS.map(item => (
          <button key={item.value} type="button" className={section === item.value ? "admin-primary-button" : "admin-secondary-button"} aria-current={section === item.value ? "page" : undefined} onClick={() => setSection(item.value)}>{item.label}</button>
        ))}
      </nav>
      <div className="admin-stats-stack" aria-busy={loading || refreshing}>
        {section === "overview" && (
          <>
            <h2>Main Statistics</h2>
            <section className="admin-stats" aria-label="Main statistics" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))" }}>
              {mainCards.map(({ label, value, note, type }) => (
                <article key={label} className={`admin-stat-card admin-stat-${type}`}>
                  <span>{label}</span>
                  <strong>{typeof value === "number" && Number.isFinite(value) ? <AnimatedNumber value={value} fromCurrent /> : value === null || dashboard ? "N/A" : "—"}</strong>
                  <small>{note}</small>
                </article>
              ))}
            </section>
            <p className="admin-statistics-note">{dashboard?.data_quality.public_traffic}</p>
          </>
        )}
        {section === "traffic" && <TrafficStatistics key={`traffic-${displayedPeriod ?? "pending"}`} dashboard={dashboard} />}
        {section === "behaviour" && <VisitorBehaviour dashboard={dashboard} />}
        {section === "audience" && <AudienceStatistics dashboard={dashboard} />}
        {section === "content" && <ContentStatistics dashboard={dashboard} />}
        {section === "engagement" && <EngagementReports dashboard={dashboard} />}
        {section === "excluded" && <NonPublicStatistics key={`excluded-${displayedPeriod ?? "pending"}`} dashboard={dashboard} />}
        {section === "details" && (
          <>
            <h2>Detailed Records</h2>
            <p className="admin-statistics-note">Open the existing detailed record views. Their scope may differ from the selected statistics period.</p>
            <div className="admin-top-actions" style={{ flexWrap: "wrap" }}>
              <Select size="sm" aria-label="Detailed record type" value={detailKey} options={ITEMS.map(([value, label]) => ({ value, label }))} onChange={event => setDetailKey(event.target.value as MetricKey)} />
              <button type="button" className="admin-secondary-button" onClick={() => onOpen(detailKey)}>View records</button>
            </div>
            <h2>Additional Statistics</h2>
            <section className="admin-stats" aria-label="Additional statistics" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))" }}>
              {ITEMS.filter(([key]) => EXTRA_KEYS.includes(key)).map(([key, label, type]) => {
                const metric = metrics?.[key];
                const previous = metric?.previous;
                const change = metric && !metric.snapshot && previous != null && previous > 0 ? (metric.value - previous) * 100 / previous : null;
                return (
                  <article key={key} className={`admin-stat-card admin-stat-${type} admin-stat-clickable admin-statistics-card`}>
                    <button type="button" disabled={!metric} onClick={() => onOpen(key)} aria-label={`View ${label.toLowerCase()} details`}>
                      <span>{label}</span>
                      <strong>{metric ? <AnimatedNumber value={metric.value} fromCurrent /> : "—"}</strong>
                      <small className="admin-statistics-comparison">{metric?.snapshot ? "Current snapshot" : change === null ? "N/A" : `${change > 0 ? "+" : ""}${change.toFixed(1)}%`}</small>
                    </button>
                  </article>
                );
              })}
            </section>
          </>
        )}
      </div>
    </>
  );
}
