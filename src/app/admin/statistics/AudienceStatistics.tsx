"use client";

import { ResponsiveNumber } from "../../../components/admin/ResponsiveNumber";
import { statisticsLabel } from "../../../lib/statistics-labels";
import { DonutChart, PieChart } from "shivanya-ui";
import type { StatisticsV2 } from "./statistics-api";

type Distribution = { id: string; label: string; value: number }[];

function distribution<T extends { views: number }>(rows: T[], label: (row: T) => string): Distribution {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const name = label(row)?.trim() || "Unknown";
    counts.set(name, (counts.get(name) ?? 0) + row.views);
  }
  return Array.from(counts, ([name, value]) => ({ id: name, label: name, value }))
    .filter(row => row.value > 0)
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}

export function AudienceStatistics({ dashboard }: { dashboard?: Pick<StatisticsV2, "devices" | "browsers" | "languages"> }) {
  const groups = [
    { title: "Device Statistics", data: distribution(dashboard?.devices ?? [], row => statisticsLabel(row.device,"device")), chart: "donut" },
    { title: "Browser Statistics", data: distribution(dashboard?.browsers ?? [], row => row.browser), chart: "donut" },
    { title: "Language Statistics", data: distribution(dashboard?.languages ?? [], row => statisticsLabel(row.language,"language")), chart: "pie" },
  ];

  return (
    <>
      <h2>Device, Browser &amp; Language Statistics</h2>
      <p className="admin-statistics-note">Distribution of recorded public website views in the displayed period, not unique people. Missing values are shown as Unknown.</p>
      <div className="statistics-chart-grid">
        {groups.map(({ title, data, chart }) => {
          const total = data.reduce((sum, row) => sum + row.value, 0);
          return (
            <section key={title} className="admin-stat-card" aria-label={title}>
              <div className="admin-panel-heading">
                <div><h2>{title}</h2><p>{dashboard ? <><ResponsiveNumber value={total}/> recorded views</> : "Data not available yet"}</p></div>
              </div>
              <div className="statistics-chart-body">
                {!dashboard ? <p className="admin-statistics-note">Waiting for statistics.</p> : data.length === 0 ? (
                  <p className="admin-statistics-note">No recorded views in this period.</p>
                ) : chart === "pie" && data.length > 1 ? (
                  <PieChart data={data} size="sm" showLabels={false} showLegend={false} aria-label={title} valueFormatter={value => Number(value).toLocaleString("en-IN")} />
                ) : (
                  <DonutChart data={data} size="sm" showLegend={false} showCenterValue showCenterLabel centerLabel="Views" animate={false} aria-label={title} valueFormatter={value => Number(value).toLocaleString("en-IN")} />
                )}
                {dashboard && data.length > 0 && (
                  <div style={{ display: "grid", gap: 6, marginTop: 12 }}>
                    {data.map(row => (
                      <div key={row.id} style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                        <span style={{ overflowWrap: "anywhere" }}>{row.label}</span>
                        <small style={{ minWidth: 0, display: "flex", alignItems: "baseline", gap: 4 }}><ResponsiveNumber value={row.value}/><span style={{flexShrink:0}}>({(100 * row.value / total).toFixed(1)}%)</span></small>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
