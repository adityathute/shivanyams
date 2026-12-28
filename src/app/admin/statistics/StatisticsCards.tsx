"use client";
import { ManagementLocalTable } from "@/components/admin/ManagementPagination";
import { ManagementBone } from "@/components/admin/ManagementPageSkeleton";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";

import { StatisticsSkeleton } from "../../../components/admin/StatisticsSkeleton";
import { ResponsiveNumber } from "../../../components/admin/ResponsiveNumber";
import { AnalyticsExplorer } from "../../../components/admin/AnalyticsExplorer";
import { StatisticsCardGrid } from "./StatisticsCardGrid";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftIcon, Select, StocksIcon } from "shivanya-ui";
import { fetchStatisticsV2, isStatisticsV2, isTimestamp, type StatisticsV2, type StatisticsPeriod, type StatisticsMetric } from "./statistics-api";
import { PERIOD_OPTIONS, STATISTICS_SECTIONS, RECORD_METRICS, parsePeriod, parseSection, periodLabel, recordHref, statisticsHref, statisticsExplorerHref, parseExplorerSource, type MetricKey, type RecordKey, type VisitorScope } from "./statistics-navigation";
import { TrafficStatistics } from "./TrafficStatistics";
import { VisitorBehaviour } from "./VisitorBehaviour";
import { AudienceStatistics } from "./AudienceStatistics";
import { ContentStatistics } from "./ContentStatistics";
import { EngagementReports } from "./EngagementReports";
import { NonPublicStatistics } from "./NonPublicStatistics";
import { RetentionStatistics, MeasuredBehaviour, AudienceExtensions, CategoryActivity, UsageStatistics, AnomalyStatistics } from "./AdvancedStatistics";
import { beginPortalProgress } from "../../../lib/portal-progress";
import { statisticsRequestIsForeground, type RefreshIntent, type StartedStatisticsRequest } from "./statistics-refresh";

type Metrics = Record<MetricKey, StatisticsMetric>;
type Entry = { metrics: Metrics; dashboard: StatisticsV2; end: string };
type Cache = Partial<Record<StatisticsPeriod, Entry>>;
type Card = { label: string; value?: number | null; note: string; type: string; href?: string };

function validMetrics(value: unknown): value is Metrics {
  if (!value || typeof value !== "object") return false;
  const metrics = value as Partial<Metrics>;
  return RECORD_METRICS.every(([key]) => {
    const metric = metrics[key];
    return metric && Number.isFinite(metric.value) && metric.value >= 0 &&
      (metric.previous === null || (Number.isFinite(metric.previous) && metric.previous >= 0)) &&
      typeof metric.snapshot === "boolean";
  });
}

function readCache(key: string): Cache {
  try {
    const raw = JSON.parse(sessionStorage.getItem(key) || "null");
    const result: Cache = {};
    for (const option of PERIOD_OPTIONS) {
      const entry = raw?.[option.value];
      if (validMetrics(entry?.metrics) && isStatisticsV2(entry?.dashboard) && isTimestamp(entry?.end)) result[option.value] = entry;
    }
    return result;
  } catch { return {}; }
}

function MetricCard({ card }: { card: Card }) {
  const body = <>
    <span className="statistics-card-label">{card.label}</span>
    <strong className="statistics-card-value">{typeof card.value === "number" && Number.isFinite(card.value)
      ? <ResponsiveNumber value={card.value}/> : card.value === null ? "N/A" : "—"}</strong>
    <small className="statistics-card-note">{card.note}</small>
    {card.href && <span className="statistics-card-action">{card.href.includes("section=explorer") ? card.label === "Unique Visitors" ? "Explore visitors" : card.label.toLowerCase().includes("post") ? "Explore posts" : "Explore traffic" : card.href.includes("/auth-accounts?") ? "View accounts" : "View records"} <span aria-hidden="true">→</span></span>}
  </>;
  return <article className={"statistics-metric statistics-metric-" + card.type}>
    {card.href ? <Link className="statistics-metric-body" href={card.href}>{body}</Link> : <div className="statistics-metric-body">{body}</div>}
  </article>;
}

function MetricGrid({ cards, label }: { cards: Card[]; label: string }) {
  return <StatisticsCardGrid className="statistics-metric-grid" label={label}>
    {cards.map(card => <MetricCard key={card.label} card={card} />)}
  </StatisticsCardGrid>;
}

function MetricGridSkeleton({cards,label}:{cards:Card[];label:string}){
  return <StatisticsCardGrid className="statistics-metric-grid admin-post-skeleton" label={label}>{cards.map(card=><article key={card.label} className={"statistics-metric statistics-metric-"+card.type}><div className="statistics-metric-body"><span className="statistics-card-label">{card.label}</span><strong className="statistics-card-value"><ManagementBone width="65px" height="24px"/></strong><ManagementBone width="90%"/><ManagementBone width="55%"/></div></article>)}</StatisticsCardGrid>;
}

function comparison(metric: StatisticsMetric | undefined, period: StatisticsPeriod) {
  if (!metric) return "Waiting for statistics";
  if (metric.snapshot) return "Current snapshot · all time";
  if (period === "all") return "All recorded history";
  if (metric.previous === null || metric.previous === 0) return "No comparable previous period";
  const change = (metric.value - metric.previous) * 100 / metric.previous;
  return (change > 0 ? "+" : "") + change.toFixed(1) + "% vs previous period";
}

export function StatisticsCards({ accountId, refreshKey = 0 }: {
  accountId: string; refreshKey?: number; onOpen?: (key: MetricKey) => void;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const period = parsePeriod(params.get("period"));
  const section = parseSection(params.get("section"));
  const isExplorer = section === "explorer";
  const explorerSource = parseExplorerSource(params.get("source"));
  const cacheKey = "shivanyams:admin-statistics:v3:" + accountId;
  const [cache, setCache] = useState(() => readCache(cacheKey));
  const [lastPeriod, setLastPeriod] = useState<StatisticsPeriod | undefined>(undefined);
  const [failure, setFailure] = useState<{ period: StatisticsPeriod; message: string } | null>(null);
  const [intent, setIntent] = useState<RefreshIntent>({ sequence: 0, foreground: true });
  const [refreshState, setRefreshState] = useState<"idle" | "foreground" | "background">("idle");
  const refreshing = refreshState !== "idle";
  const lastStarted = useRef<StartedStatisticsRequest | null>(null);
  const pending = useRef<AbortController | null>(null);
  const lastRequest = useRef(0);

  useEffect(() => {
    if (isExplorer || period !== "24h") return;
    const refreshVisible = () => {
      if (document.visibilityState !== "visible" || pending.current || Date.now() - lastRequest.current < 60000) return;
      setIntent(current => ({ sequence: current.sequence + 1, foreground: false }));
    };
    const timer = window.setInterval(refreshVisible, 60000);
    window.addEventListener("pageshow", refreshVisible);
    window.addEventListener("focus", refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pageshow", refreshVisible);
      window.removeEventListener("focus", refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [period, isExplorer]);
  useEffect(() => {
    try { sessionStorage.setItem(cacheKey, JSON.stringify(cache)); } catch { /* Optional aggregate cache. */ }
  }, [cache, cacheKey]);
  useEffect(() => {
    if (isExplorer) return;
    const controller = new AbortController();
    const request = { period, refreshKey, intent };
    const foreground = statisticsRequestIsForeground(lastStarted.current, request);
    lastStarted.current = { ...request, foreground };
    pending.current = controller;
    lastRequest.current = Date.now();
    const finishProgress = foreground ? beginPortalProgress() : undefined;
    queueMicrotask(() => {
      if (!controller.signal.aborted) setRefreshState(foreground ? "foreground" : "background");
    });
    fetchStatisticsV2(period, controller.signal).then(payload => {
      if (controller.signal.aborted) return;
      if (!validMetrics(payload.metrics)) throw new Error("Invalid statistics metrics.");
      const entry = { metrics: payload.metrics, dashboard: payload.dashboard_v2, end: payload.end };
      setCache(current => ({ ...current, [period]: entry }));
      setLastPeriod(period);
      setFailure(null);
    }).catch(error => {
      if (!controller.signal.aborted) setFailure({ period, message: error instanceof Error ? error.message : "Unable to load statistics." });
    }).finally(() => {
      if (pending.current === controller) {
        pending.current = null;
        setRefreshState("idle");
      }
      finishProgress?.();
    });
    return () => {
      controller.abort();
      finishProgress?.();
      if (pending.current === controller) pending.current = null;
    };
  }, [period, refreshKey, intent, isExplorer]);

  const selected = cache[period];
  const fallback = lastPeriod && cache[lastPeriod] ? lastPeriod : PERIOD_OPTIONS.find(option => cache[option.value])?.value;
  const displayedPeriod = selected ? period : fallback;
  const entry = displayedPeriod ? cache[displayedPeriod] : undefined;
  const metrics = entry?.metrics;
  const dashboard = entry?.dashboard;
  const failed = failure?.period === period;
  const loading = !selected && !failed;
  // Never open a record using a different period than the displayed card.
  const href = (key: RecordKey, visitorScope?: VisitorScope) => selected ? recordHref(key, period, selected.end, visitorScope) : undefined;
  const explorerHref = (source: "website" | "post" | "visitors") => selected ? statisticsExplorerHref(source, period, selected.end) : undefined;
  const mainCards: Card[] = [
    { label: "Total Website Views", value: metrics?.website_views.value, note: "Public website tracking events", type: "website", href: explorerHref("website") },
    { label: "Unique Visitors", value: metrics?.website_visitors.value, note: "Resolved browser and account identities", type: "website", href: explorerHref("visitors") },
    { label: "Total Registered Users", value: dashboard ? dashboard.auth_accounts?.total_registered_users ?? null : undefined, note: dashboard?.auth_accounts?.available ? "Current authoritative Auth accounts" : dashboard?.auth_accounts?.reason ?? "Authoritative Auth account total", type: "users", href: dashboard?.auth_accounts?.available ? href("auth-accounts") : undefined },
    { label: "Registered Visitors", value: metrics?.users.value, note: "Selected period · resolved accounts", type: "users", href: href("users") },
    { label: "Anonymous Visitors", value: dashboard?.visitors.anonymous_visitors, note: "Selected period · anonymous identities", type: "users", href: href("website_visitors", "anonymous") },
    { label: "New Registrations", value: dashboard ? dashboard.auth_accounts?.new_registrations ?? null : undefined, note: dashboard?.auth_accounts?.new_registrations_reason ?? dashboard?.unavailable.new_registrations ?? "Authoritative registration history required", type: "users", href: dashboard?.auth_accounts?.new_registrations != null ? href("auth-registrations") : undefined },
    { label: "Newsletter Subscribers", value: metrics?.subscribers.value, note: "Current active subscribers · all time", type: "content", href: href("subscribers") },
    { label: "Active Visitors — Last 5 Min", value: dashboard?.active_last_5_minutes, note: "Recent recorded views, not live presence", type: "website", href: href("website_visitors", "active") },
  ];
  const cardFor = ([key, label, type]: typeof RECORD_METRICS[number]): Card => ({
    label, type, value: metrics?.[key].value, note: comparison(metrics?.[key], displayedPeriod ?? period), href: key === "post_views" ? explorerHref("post") : key === "website_views" ? explorerHref("website") : href(key),
  });
  const extraCards = RECORD_METRICS.filter(([key]) => !["website_views", "website_visitors", "users", "subscribers"].includes(key)).map(cardFor);
  const recordCards = RECORD_METRICS.map(cardFor);

  return <div className="statistics-dashboard">
    <header className="admin-topbar management-compact-header statistics-header">
      <div>
        <span className="admin-eyebrow">SHIVANYAMS CONTENT MANAGEMENT</span>
        <h1><StocksIcon size={24} /> Statistics</h1>
        <p>Website performance, audience and content activity.</p>
      </div>
      <div className="statistics-controls">
        <Link href="/admin" className="admin-secondary-button management-back-button management-icon-back" aria-label="Back to Admin Dashboard" title="Back to Admin Dashboard"><ArrowLeftIcon size={16}/><span>Back</span></Link>
        {!isExplorer && <><Select size="sm" aria-label="Statistics period" value={period} options={PERIOD_OPTIONS} onChange={event => router.push(statisticsHref(section, parsePeriod(event.target.value)), { scroll: false })} />
        <button type="button" className="admin-refresh-button statistics-refresh management-icon-refresh" aria-label="Refresh statistics" title="Refresh statistics" disabled={refreshing} onClick={() => { if (!pending.current) setIntent(current => ({ sequence: current.sequence + 1, foreground: true })); }}><RefreshGlyph size={16} spinning={refreshing}/></button></>}
      </div>
    </header>
    <nav className="statistics-nav" aria-label="Statistics sections">
      {STATISTICS_SECTIONS.map(item => <Link key={item.value} href={item.value==="explorer"?statisticsExplorerHref(explorerSource,period,isExplorer?params.get("as_of")??undefined:undefined):statisticsHref(item.value, period)} scroll={false} aria-current={section === item.value ? "page" : undefined}>{item.label}</Link>)}
    </nav>
    {!isExplorer && <><div className="statistics-period-status" role="status">
      <span>{displayedPeriod && displayedPeriod !== period ? "Showing " + periodLabel(displayedPeriod) + " until the selected period is available. Record links are temporarily disabled." : periodLabel(period) + (period === "24h" ? " · Auto-refresh every 60 seconds while visible" : " · Manual refresh") + " · current snapshots are labelled separately."}</span>
      <small>{refreshing ? "Updating…" : entry ? "Updated " + new Date(entry.end).toLocaleString("en-IN", { timeZone: dashboard?.timezone }) : ""}</small>
    </div>
    {failed && <div className="statistics-error" role="alert">{failure.message}<button type="button" className="admin-secondary-button" onClick={() => setIntent(current => ({ sequence: current.sequence + 1, foreground: true }))}>Retry</button></div>}</>}
    <div className="statistics-stack" aria-busy={!isExplorer && (loading || refreshState === "foreground")}>
      {loading && section !== "explorer" ? (section==="overview"?<div role="status" aria-label="Loading statistics" className="statistics-stack"><h2>Main Statistics</h2><MetricGridSkeleton cards={mainCards} label="Main statistics"/><h2>Additional Statistics</h2><MetricGridSkeleton cards={extraCards} label="Additional statistics"/></div>:<StatisticsSkeleton count={6}/>) : <>
      {section === "overview" && <>
        <h2>Main Statistics</h2>
        <MetricGrid label="Main statistics" cards={mainCards} />
        <h2>Additional Statistics</h2>
        <MetricGrid label="Additional statistics" cards={extraCards} />
        <p className="admin-statistics-note">{dashboard?.data_quality.public_traffic}</p>
      </>}
      {section === "explorer" && <AnalyticsExplorer key={period + ":" + (params.get("source") ?? "") + ":" + (params.get("as_of") ?? "")} initialPeriod={period} initialSource={explorerSource} initialCutoff={params.get("as_of") ?? ""} onNavigate={(source,nextPeriod,cutoff)=>router.push(statisticsExplorerHref(source,parsePeriod(nextPeriod),cutoff),{scroll:false})} />}
      {section === "traffic" && <TrafficStatistics key={"traffic-" + displayedPeriod} dashboard={dashboard} scope={selected?{period,cutoff:selected.end}:undefined} />}
      {section === "behaviour" && <><VisitorBehaviour dashboard={dashboard} /><MeasuredBehaviour data={dashboard?.advanced} /></>}
      {section === "retention" && <RetentionStatistics data={dashboard?.advanced} />}
      {section === "audience" && <><AudienceStatistics dashboard={dashboard} /><AudienceExtensions data={dashboard?.advanced} /></>}
      {section === "content" && <><ContentStatistics dashboard={dashboard} /><CategoryActivity data={dashboard?.advanced} /></>}
      {section === "engagement" && <EngagementReports dashboard={dashboard} scope={selected?{period,cutoff:selected.end}:undefined} />}
      {section === "usage" && <UsageStatistics data={dashboard?.advanced} />}
      {section === "excluded" && <NonPublicStatistics key={"excluded-" + displayedPeriod} dashboard={dashboard} scope={selected?{period,cutoff:selected.end}:undefined} />}
      {section === "alerts" && <AnomalyStatistics data={dashboard?.advanced} scope={selected?{period,cutoff:selected.end}:undefined} />}
      {section === "details" && <>
        <h2>Detailed Records</h2>
        <p className="admin-statistics-note">Open any card to view its records using the same period and cutoff. Current snapshots use live inventory.</p>
        <MetricGrid label="All detailed records" cards={recordCards} />
        <h2>Auth Account Directory</h2>
        <MetricGrid label="Auth account records" cards={[mainCards[2]]} />
      </>}
      {section === "quality" && <>
        <h2>Data Quality &amp; Definitions</h2>
        {dashboard?.quality_report && <>
          <MetricGrid label="Data consistency" cards={[
            {label:"Checks matched",value:dashboard.quality_report.matched_checks,note:"Aggregate checks at the displayed cutoff",type:"website"},
            {label:"Checks to review",value:dashboard.quality_report.review_checks,note:"Refresh before investigating differences",type:"content"},
            {label:"Checks performed",value:dashboard.quality_report.checks.length,note:"Read-only reconciliation",type:"users"},
          ]}/>
          <section className="statistics-record-panel" aria-label="Data consistency checks">
            <ManagementLocalTable rows={dashboard.quality_report.checks}>{visible=><div className="statistics-table-scroll" tabIndex={0} role="region" aria-label="Consistency check results">
              <table className="statistics-table statistics-quality-table">
                <thead><tr><th scope="col">Check</th><th scope="col">Expected</th><th scope="col">Reported</th><th scope="col">Status</th></tr></thead>
                <tbody>{visible.map(check=><tr key={check.code}>
                  <td>{check.label}</td><td>{check.expected.toLocaleString("en-IN")}</td><td>{check.actual.toLocaleString("en-IN")}</td>
                  <td><span className={"statistics-quality-status statistics-quality-"+check.status}>{check.status==="match"?"Matched":"Review"}</span></td>
                </tr>)}</tbody>
              </table>
            </div>}</ManagementLocalTable>
          </section>
          <p className="admin-statistics-note">{dashboard.quality_report.definition}</p>
          <h2>Recorded Traffic Coverage</h2>
          <MetricGrid label="Recorded traffic coverage" cards={[
            ...Object.entries(dashboard.quality_report.coverage).map(([key,value])=>({label:key.replaceAll("_"," ").replace(/^./,letter=>letter.toUpperCase()),value,note:key.includes("feeds")?"Current official range snapshot":"Selected period · recorded events",type:key.includes("excluded")?"content":"website"})),
          ]}/>
          <h2>Integration &amp; Measurement Status</h2>
          <section className="statistics-definition-panel"><dl>
            <div><dt>Auth account directory</dt><dd>{dashboard.auth_accounts?.available?"Available":dashboard.auth_accounts?.reason??"Unavailable"}</dd></div>
            <div><dt>Registration records</dt><dd>{dashboard.auth_accounts?.new_registrations != null ? dashboard.auth_accounts.new_registrations.toLocaleString("en-IN")+" existing accounts registered in this period." : dashboard.auth_accounts?.new_registrations_reason??"Unavailable"}</dd></div>
            <div><dt>Activity samples</dt><dd>{dashboard.advanced?.activity.page_samples_received?.toLocaleString("en-IN")??"—"} received · {dashboard.advanced?.activity.measured_page_visits.toLocaleString("en-IN")??"—"} with duration · {dashboard.advanced?.activity.ended_sample_sessions.toLocaleString("en-IN")??"—"} completed inactive sessions</dd></div>
            <div><dt>GeoIP location</dt><dd>{dashboard.advanced?.geography.available?"Database readable":"Database unavailable"} · {dashboard.advanced?.geography.located_views.toLocaleString("en-IN")??"—"} located website views</dd></div>
            <div><dt>Anonymous IP database</dt><dd>{dashboard.advanced?.anonymous_networks?.available?"Database readable":"Database unavailable"} · {dashboard.advanced?.anonymous_networks?.checked_views.toLocaleString("en-IN")??"—"} checked website views</dd></div>
          </dl></section>
          <h2>Definitions</h2>
        </>}
        {dashboard ? <section className="statistics-definition-panel"><dl>{Object.entries(dashboard.data_quality).map(([key, value]) => <div key={key}><dt>{key.replaceAll("_", " ").replace(/^./,letter=>letter.toUpperCase())}</dt><dd>{value}</dd></div>)}</dl></section> : <p className="admin-statistics-note">Waiting for statistics.</p>}
        <h2>Measurement Coverage &amp; Limitations</h2>
        {dashboard && <section className="statistics-definition-panel"><dl>
          <div><dt>Auth registrations</dt><dd>{dashboard.auth_accounts?.new_registrations != null ? "Available from existing Auth accounts in the selected period." : dashboard.auth_accounts?.new_registrations_reason ?? "Auth registration endpoint unavailable."}</dd></div>
          <div><dt>Measured engagement</dt><dd>{dashboard.advanced ? (dashboard.advanced.activity.page_samples_received ?? dashboard.advanced.activity.measured_page_visits).toLocaleString("en-IN")+" consented page samples received; "+dashboard.advanced.activity.measured_page_visits.toLocaleString("en-IN")+" with duration." : "Measurement report unavailable."} Session span and active time use recorded duration samples only. To test, sign out of admin, accept optional analytics on the public site and browse for at least 15 seconds.</dd></div>
          <div><dt>Network classification</dt><dd>{dashboard.advanced?.anonymous_networks?.reason ?? (dashboard.advanced?.anonymous_networks?.available ? "Local anonymous-IP database loaded." : "No network classification report available.")} Private and loopback addresses cannot establish a VPN or geographic location.</dd></div>
          <div><dt>Site-wide bounce rate</dt><dd>Not measured for every visitor. The Behaviour section reports the short single-page rate among completed consented samples separately.</dd></div>
          {Object.entries(dashboard.unavailable).filter(([key]) => !["new_registrations","bounce_rate","average_session_duration","average_engagement_time"].includes(key) && (key !== "total_registered_users" || !dashboard.auth_accounts?.available)).map(([key, value]) => <div key={key}><dt>{key.replaceAll("_", " ")}</dt><dd>{value}</dd></div>)}
        </dl></section>}
      </>}
      </>}
    </div>
  </div>;
}
