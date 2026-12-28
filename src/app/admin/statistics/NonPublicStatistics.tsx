"use client";

import { ManagementLocalTable } from "@/components/admin/ManagementPagination";
import { CardDetailButton, type CardScope } from "./StatisticsCardDetails";
import { ResponsiveNumber } from "../../../components/admin/ResponsiveNumber";
import { StatisticsCardGrid } from "./StatisticsCardGrid";
import { useState } from "react";
import { Select } from "shivanya-ui";
import { AdminBarChart } from "../../../components/admin/AdminBarChart";
import type { StatisticsV2 } from "./statistics-api";

type Row = { id: string | number; label: string; value: number };
type Source = "website" | "post" | "custom_admin" | "admin_panel";
const SOURCES: { value: Source; label: string }[] = [
  { value: "website", label: "Website" },
  { value: "post", label: "Post" },
  { value: "custom_admin", label: "Custom Admin" },
  { value: "admin_panel", label: "Django Admin" },
];

function label(value: string) {
  return value ? value.replace(/[_-]/g, " ").replace(/\b\w/g, letter => letter.toUpperCase()) : "Unknown";
}

function rows<T>(data: T[], name: (row: T) => string, value: (row: T) => number): Row[] {
  return data.map((row, index) => ({ id: index, label: name(row), value: value(row) }));
}

function Report({ title, description, data }: { title: string; description: string; data: Row[] }) {
  return (
    <section className="admin-stat-card" aria-label={title}>
      <div className="admin-panel-heading">
        <div><h2>{title}</h2><p>{description}</p></div>
      </div>
      <div className="statistics-chart-body">
        <AdminBarChart data={data} direction="horizontal" showValues animate={false} aria-label={title} />
      </div>
    </section>
  );
}

export function NonPublicStatistics({ dashboard, scope }: { dashboard?: StatisticsV2; scope?:CardScope }) {
  const [source, setSource] = useState<Source>("website");
  const [page, setPage] = useState(0);
  const traffic = dashboard?.non_public;
  if (!traffic) return <><h2>Admin, Staff &amp; Bot Statistics</h2><p className="admin-statistics-note">Report data not available yet.</p></>;
  const excluded = traffic.excluded_by_source_and_kind;
  const count = (kind: string) => excluded.filter(row => row.kind === kind).reduce((total, row) => total + row.views, 0);
  const cards = [
    { card:"excluded_all", title: "Excluded Events", value: excluded.reduce((total, row) => total + row.views, 0) },
    { card:"excluded_admin", title: "Admin Events", value: count("admin") },
    { card:"excluded_staff", title: "Staff Events", value: count("staff") },
    { card:"excluded_search_bot", title: "Search Bot Events", value: count("search_bot") },
    { card:"excluded_ai_bot", title: "AI Bot Events", value: count("ai_bot") },
    { card:"excluded_other_bot", title: "Other Bot Events", value: count("other_bot") },
    { card:"excluded_unknown", title: "Unknown Events", value: count("unknown") },
  ];
  const dailyCounts = new Map<string, number>();
  for (const row of traffic.daily_excluded_traffic) {
    if (row.source === source) dailyCounts.set(row.day, (dailyCounts.get(row.day) ?? 0) + row.views);
  }
  const daily = Array.from(dailyCounts, ([day, value]) => ({ id: day, label: day, value })).sort((a, b) => a.label.localeCompare(b.label));
  const pageCount = Math.max(1, Math.ceil(daily.length / 14));
  const currentPage = Math.min(page, pageCount - 1);
  const end = daily.length - currentPage * 14;
  return (
    <>
      <h2>Admin, Staff &amp; Bot Statistics</h2>
      <p className="admin-statistics-note">Separate from public website traffic. Counts represent excluded tracking events, not unique visits or all HTTP requests.</p>
      <StatisticsCardGrid className="admin-stats" label="Excluded traffic summary">
        {cards.map(card => (
          <article key={card.title} className="admin-stat-card admin-stat-content">
            <CardDetailButton card={card.card} scope={scope} label={card.title}><span>{card.title}</span><strong><ResponsiveNumber value={card.value}/></strong><small>Recorded events in displayed period</small></CardDetailButton>
          </article>
        ))}
      </StatisticsCardGrid>
      <p className="admin-statistics-note">{traffic.definitions.events} {traffic.definitions.coverage}</p>
      <Report title="Excluded Traffic by Source and Kind" description="Separate tracking event sources" data={rows(excluded, row => label(row.source) + " · " + label(row.kind), row => row.views)} />
      <section className="admin-stat-card" aria-label="Excluded traffic history">
        <div className="admin-panel-heading">
          <div><h2>Daily Excluded Traffic</h2><p>Recorded events by selected source · {dashboard?.timezone}</p></div>
          <Select size="sm" options={SOURCES} value={source} aria-label="Excluded traffic source" onChange={event => { setSource(event.target.value as Source); setPage(0); }} />
        </div>
        <div className="statistics-chart-body">
          <AdminBarChart data={daily.slice(Math.max(0, end - 14), end)} direction="horizontal" showValues animate={false} aria-label="Daily excluded events" />
          {pageCount > 1 && <div className="admin-top-actions">
            <button type="button" className="admin-secondary-button" disabled={currentPage >= pageCount - 1} onClick={() => setPage(currentPage + 1)}>Older</button>
            <small>{currentPage + 1} / {pageCount}</small>
            <button type="button" className="admin-secondary-button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Newer</button>
          </div>}
        </div>
      </section>
      <h2>Admin Activity</h2>
      <div className="statistics-chart-grid">
        <Report title="Admin Events by Source" description="Recorded admin tracking events" data={rows(traffic.admins.events_by_source, row => label(row.source), row => row.views)} />
        <Report title="Unique Admin Accounts by Source" description="Distinct recorded account identities per source; not additive" data={rows(traffic.admins.unique_accounts_by_source, row => label(row.source), row => row.accounts)} />
      </div>
      <Report title="Top Admin Paths" description={"Recorded admin events · " + label(source)} data={rows(traffic.admins.top_paths_by_source[source] ?? [], row => row.path, row => row.views)} />
      <p className="admin-statistics-note">{traffic.definitions.admins}</p>
      <h2>Staff Activity</h2>
      <p className="admin-statistics-note">Verified Staff Manage Site navigation only. Not included in public website views or Admin account counts.</p>
      {traffic.staff ? <>
        <StatisticsCardGrid className="admin-stats" label="Staff internal traffic summary">
          <article className="admin-stat-card admin-stat-content"><span>Staff Views</span><strong><ResponsiveNumber value={traffic.staff.total_views}/></strong><small>Recorded workspace navigation</small></article>
          <article className="admin-stat-card admin-stat-content"><span>Unique Staff Accounts</span><strong><ResponsiveNumber value={traffic.staff.unique_staff_accounts}/></strong><small>Distinct verified accounts in displayed period</small></article>
        </StatisticsCardGrid>
        <div className="statistics-chart-grid">
          <Report title="Daily Staff Views" description="Latest 14 recorded days" data={rows(traffic.staff.daily.slice(-14), row => row.day, row => row.views)} />
          <Report title="Top Staff Sections" description="Sanitized workspace sections; no private draft identifiers" data={rows(traffic.staff.top_paths, row => row.path, row => row.views)} />
        </div>
      </> : <p className="admin-statistics-note">Staff traffic report unavailable.</p>}
      <h2>Bot &amp; Crawler Activity</h2>
      <div className="statistics-chart-grid">
        <Report title="Bot Events by Source and Kind" description="Recorded classified bot events" data={rows(traffic.bots.events_by_source_and_kind, row => label(row.source) + " · " + label(row.kind), row => row.views)} />
        <Report title="Bot Agents" description="Recorded agent classifications, not confirmed identities" data={rows(traffic.bots.agents, row => (row.agent || "Unknown") + " · " + label(row.kind) + " · " + label(row.source), row => row.views)} />
        <Report title="Bot Verification" description="Verification method by tracking source" data={rows(traffic.bots.verification, row => label(row.verification) + " · " + label(row.source), row => row.views)} />
        <Report title="Unknown Traffic by Source" description="Excluded events with unknown classification" data={rows(traffic.unknown_by_source, row => label(row.source), row => row.views)} />
      </div>
      <Report title="Top Bot Paths" description="Recorded website tracking events only" data={rows(traffic.bots.top_paths, row => row.path, row => row.views)} />
      <p className="admin-statistics-note">{traffic.definitions.bots}</p>
      <section className="admin-stat-card" aria-label="Crawler feed status">
        <div className="admin-panel-heading"><div><h2>Crawler Feed Status</h2><p>Current official range snapshot status</p></div></div>
        <div className="statistics-chart-body">
          <ManagementLocalTable rows={traffic.crawler_feeds}>{visible=><div className="statistics-table-scroll"><table className="statistics-table">
            <thead><tr><th scope="col">Agent</th><th scope="col">Status</th><th scope="col">Networks</th><th scope="col">Fetched at</th></tr></thead>
            <tbody>{visible.map(feed => (
              <tr key={feed.agent}>
                <td style={{ padding: "8px 4px" }}>{feed.agent}</td>
                <td>{label(feed.status)}</td>
                <td>{feed.network_count.toLocaleString("en-IN")}</td>
                <td>{feed.fetched_at ? new Date(feed.fetched_at).toLocaleString("en-IN") : "—"}</td>
              </tr>
            ))}</tbody>
          </table></div>}</ManagementLocalTable>
          {traffic.crawler_feeds.length === 0 && <p className="admin-statistics-note">No configured crawler feeds.</p>}
          <p className="admin-statistics-note">{traffic.definitions.feeds} Fetch times use your browser timezone.</p>
        </div>
      </section>
    </>
  );
}
