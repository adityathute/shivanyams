"use client";

import { ResponsiveNumber } from "../../../components/admin/ResponsiveNumber";
import { StatisticsCardGrid } from "./StatisticsCardGrid";
import { AdminBarChart } from "../../../components/admin/AdminBarChart";
import type { StatisticsV2 } from "./statistics-api";

function numberLabel(value: number | null | undefined, suffix = "") {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString("en-IN", { maximumFractionDigits: 2 }) + suffix
    : value === undefined ? "—" : "N/A";
}

function durationLabel(value: number | null | undefined) {
  if (typeof value !== "number" || !Number.isFinite(value)) return numberLabel(value);
  const seconds = Math.round(value);
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

export function VisitorBehaviour({ dashboard }: { dashboard?: StatisticsV2 }) {
  const behaviour = dashboard?.visitor_behaviour;
  const measured = dashboard?.advanced?.activity;
  const cards = [
    { label: "Sample Short Single-page Rate", value: numberLabel(measured?.short_single_page_percent, "%"), note: "Consented ended sessions; not site-wide bounce rate" },
    { label: "Average Observed Session Duration", value: durationLabel(measured?.average_observed_session_seconds), note: "Consented session samples" },
    { label: "Average Measured Engagement Time", value: durationLabel(measured?.average_engagement_seconds), note: "Foreground active time per measured page" },
    { label: "Views per Visitor", value: numberLabel(behaviour?.views_per_visitor), note: "Recorded views per resolved identity" },
    { label: "Estimated Sessions", value: typeof behaviour?.estimated_sessions === "number" ? <ResponsiveNumber value={behaviour.estimated_sessions}/> : numberLabel(behaviour?.estimated_sessions), note: "30-minute inactivity rule" },
    { label: "Estimated Single-view Rate", value: numberLabel(behaviour?.estimated_single_view_session_rate, "%"), note: "Not actual bounce rate" },
    { label: "Mean Observed Session Span", value: durationLabel(behaviour?.estimated_mean_observed_span_seconds), note: "Multi-view sessions only" },
    { label: "Estimated Views per Session", value: numberLabel(behaviour?.estimated_views_per_session), note: "Recorded views with browser identity" },
  ];
  return (
    <>
      <h2>Visitor Behaviour &amp; Sessions</h2>
      <StatisticsCardGrid className="admin-stats" label="Visitor behaviour metrics">
        {cards.map(({ label, value, note }) => (
          <article key={label} className="admin-stat-card admin-stat-website">
            <span>{label}</span>
            <strong>{value}</strong>
            <small>{note}</small>
          </article>
        ))}
      </StatisticsCardGrid>
      {behaviour && (
        <>
          <p className="admin-statistics-note">{behaviour.definitions.sessions} {behaviour.definitions.coverage} Views without browser identity: {numberLabel(behaviour.missing_browser_views)}.</p>
          <section className="admin-stat-card" aria-label="Entry pages">
            <div className="admin-panel-heading">
              <div><h2>Entry Pages</h2><p>First recorded page in estimated sessions</p></div>
            </div>
            <div className="statistics-chart-body">
              <AdminBarChart data={behaviour.entry_pages.map(row => ({ id: row.path, label: row.path, value: row.entries }))} direction="horizontal" showValues animate={false} aria-label="Estimated session entry pages" />
            </div>
          </section>
          <section className="admin-stat-card" aria-label="Exit pages and estimated exit rates">
            <div className="admin-panel-heading">
              <div><h2>Exit Pages</h2><p>Last recorded page in estimated sessions</p></div>
            </div>
            <div className="statistics-chart-body">
              <AdminBarChart data={behaviour.exit_pages.map(row => ({ id: row.path, label: row.path, value: row.exits }))} direction="horizontal" showValues animate={false} aria-label="Estimated session exit pages" />
              <h3>Estimated Exit Rate</h3>
              {behaviour.exit_pages.length ? (
                <AdminBarChart data={behaviour.exit_pages.filter(row => row.estimated_exit_rate !== null).map(row => ({ id: row.path, label: row.path, value: row.estimated_exit_rate ?? 0 }))} direction="horizontal" showValues animate={false} valueFormatter={value => `${value}%`} aria-label="Estimated exit rate by page" />
              ) : <p className="admin-statistics-note">No recorded exit pages.</p>}
              <p className="admin-statistics-note">{behaviour.definitions.entry_exit} Exit rates are based on recorded views with browser identity.</p>
            </div>
          </section>
        </>
      )}
    </>
  );
}
