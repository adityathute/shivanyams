"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshIcon, AlertCircleIcon } from "shivanya-ui";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { adminFetch } from "../admin-utils";

type Service = "search-console" | "inspection" | "crux" | "pagespeed";
type Payload = {
  available: boolean; reason?: string; retrieved_at?: string; property?: string;
  start?: string; end?: string; origin?: string; url?: string; form_factor?: string;
  period?: {firstDate?: {year:number; month:number; day:number}; lastDate?: {year:number; month:number; day:number}};
  metrics?: Record<string, number | null>; scores?: Record<string, number | null>;
  result?: Record<string, string | null>;
};
const services: { id: Service; title: string; description: string }[] = [
  { id: "search-console", title: "Google Search Console", description: "Finalized web-search property totals for a 30-day reporting period." },
  { id: "inspection", title: "Google homepage index inspection", description: "Google's stored index status for the configured homepage only; not sitewide indexing coverage." },
  { id: "crux", title: "Chrome UX Report", description: "Mobile origin-level real-user 75th-percentile metrics, not a Lighthouse test." },
  { id: "pagespeed", title: "PageSpeed Insights", description: "Mobile homepage Lighthouse lab measurements, separate from actual user experience and internal SEO scores." },
];
const display = (n: number | null | undefined, suffix = "") => typeof n === "number" && Number.isFinite(n) ? n.toLocaleString(undefined, {maximumFractionDigits: 3}) + suffix : "Not available";

export function ExternalSeoMetrics({onField}: {onField?: (payload: Payload) => void}) {
  const [data, setData] = useState<Partial<Record<Service, Payload>>>({});
  const [busy, setBusy] = useState<Partial<Record<Service, boolean>>>({});
  const pending = useRef(new Map<Service, AbortController>());
  useEffect(() => {
    const requests = pending.current;
    return () => { requests.forEach(controller => controller.abort()); requests.clear(); };
  }, []);
  async function load(service: Service) {
    if (pending.current.has(service)) return;
    const controller = new AbortController();
    pending.current.set(service, controller);
    setBusy(value => ({...value, [service]: true}));
    try {
      const response = await adminFetch(API_URL + "/admin/seo/metrics/" + service + "/", {signal: controller.signal, cache: "no-store"});
      const payload: Payload = response.ok ? await response.json() : {available: false, reason: "Measurement request returned HTTP " + response.status};
      if (!controller.signal.aborted) {
        setData(value => ({...value, [service]: payload}));
        if (service === "crux") onField?.(payload);
      }
    } catch {
      if (!controller.signal.aborted) setData(value => ({...value, [service]: {available:false, reason:"Measurement service unavailable."}}));
    } finally {
      if (pending.current.get(service) === controller) {
        pending.current.delete(service);
        setBusy(value => ({...value, [service]: false}));
      }
    }
  }
  return <section className="admin-post-panel seo-website-panel seo-external-panel">
    <div className="admin-panel-heading"><h2>Search performance and real measurements</h2></div>
    <p className="seo-metric-description">Google metrics are opt-in, read-only and never substituted with estimated values. Configure API access on the backend. Successful results are cached for 15 minutes.</p>
    <div className="seo-external-grid">{services.map(service => {
      const value = data[service.id];
      const metrics = value?.metrics;
      const dateLabel = (date?: {year:number; month:number; day:number}) => date ? [date.year, date.month, date.day].join("-") : "Unknown";
      return <div className="seo-external-card" key={service.id}>
        <div className="seo-metric-card-heading"><h3>{service.title}</h3><button type="button" className="admin-secondary-button seo-metric-load" disabled={busy[service.id]} onClick={() => void load(service.id)}><RefreshIcon size={15} decorative/><span>{busy[service.id] ? "Loading…" : "Load measurement"}</span></button></div>
        <p>{service.description}</p>
        {!value ? <p className="seo-metric-not-loaded">Not loaded.</p> : !value.available ? <div className="seo-metric-unavailable" role="status"><div className="seo-metric-state"><AlertCircleIcon size={15} decorative/><strong>Measurement unavailable</strong></div><p>{value.reason || "Unavailable."}</p>{value.reason?.includes("SEO_METRICS_SITE_URL")&&<small>Set SEO_METRICS_SITE_URL=https://www.shivanyams.com in the backend environment, then restart Django.</small>}</div> : <>
          {service.id === "search-console" && <><p>{value.property} · {value.start} to {value.end} (Pacific time)</p><p>Clicks: {display(metrics?.clicks)} · Impressions: {display(metrics?.impressions)} · CTR: {display(metrics?.ctr == null ? null : metrics.ctr * 100, "%")} · Average position: {display(metrics?.position)}</p></>}
          {service.id === "inspection" && <><p>{value.url}</p><dl>{Object.entries(value.result || {}).map(([key, val]) => <div key={key}><dt>{key}</dt><dd>{val || "Not available"}</dd></div>)}</dl></>}
          {service.id === "crux" && <><p>{value.origin} · Mobile · {dateLabel(value.period?.firstDate)} to {dateLabel(value.period?.lastDate)}</p><p>LCP: {display(metrics?.lcp_ms, " ms")} · INP: {display(metrics?.inp_ms, " ms")} · CLS: {display(metrics?.cls)} · TTFB: {display(metrics?.ttfb_ms, " ms")}</p></>}
          {service.id === "pagespeed" && <><p>{value.url} · Mobile lab</p><p>Lighthouse performance: {display(value.scores?.performance)}/100 · Accessibility: {display(value.scores?.accessibility)}/100 · Lighthouse SEO: {display(value.scores?.seo)}/100</p><p>Lab LCP: {display(metrics?.lcp_ms, " ms")} · Lab CLS: {display(metrics?.cls)} · Total blocking time: {display(metrics?.tbt_ms, " ms")}</p></>}
          {value.retrieved_at && <small>Retrieved {new Date(value.retrieved_at).toLocaleString()}</small>}
        </>}
      </div>;
    })}</div>
    <div className="seo-metric-links"><a className="admin-secondary-button" href="https://search.google.com/search-console" target="_blank" rel="noopener noreferrer">Open Google Search Console</a><a className="admin-secondary-button" href="https://pagespeed.web.dev/" target="_blank" rel="noopener noreferrer">Open PageSpeed Insights</a></div>
    <p className="seo-metric-limitations">Sitewide indexed/non-indexed URL totals, rich-result errors, GA4 organic visitors, backlink reports and SEO history need separate verified data sources; these measurements do not supply them.</p>
  </section>;
}
