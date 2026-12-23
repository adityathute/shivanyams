"use client";

import { CardDetailButton, type CardScope } from "./StatisticsCardDetails";
import { StatisticsCardGrid } from "./StatisticsCardGrid";
import { useState } from "react";
import { Select } from "shivanya-ui";
import { AdminBarChart } from "../../../components/admin/AdminBarChart";
import { AnimatedNumber } from "../../../components/admin/AnimatedNumber";
import type { StatisticsV2 } from "./statistics-api";

const INTERVALS = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];
type Interval = "daily" | "weekly" | "monthly" | "yearly";
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function hourLabel(hour: number) {
  return `${String(hour).padStart(2, "0")}:00–${String(hour).padStart(2, "0")}:59`;
}

function bucketLabel(value: string, interval: Interval) {
  // Preserve the backend's calendar date rather than converting to the browser timezone.
  if (interval === "yearly") return value.slice(0, 4);
  if (interval === "monthly") return value.slice(0, 7);
  return value.slice(0, 10);
}

export function TrafficStatistics({ dashboard, scope }: { dashboard?: StatisticsV2; scope?:CardScope }) {
  const [interval, setInterval] = useState<Interval>("daily");
  const peakHour = dashboard?.hours[0];
  const peakDay = dashboard?.weekdays[0];
  const growth = dashboard?.growth.percentage;
  const cards = [
    { card:"today", label: "Today's Views", value: dashboard?.today_views, note: "Current calendar day" },
    { card:"yesterday", label: "Yesterday's Views", value: dashboard?.yesterday_views, note: "Previous calendar day" },
    { card:"growth", label: "Traffic Growth", value: typeof growth === "number" ? `${growth > 0 ? "+" : ""}${growth.toFixed(2)}%` : dashboard ? "N/A" : undefined, note: "Compared to previous period" },
    { card:"new", label: "New Visitors", value: dashboard?.visitors.new_visitors, note: "First recorded in period" },
    { card:"returning", label: "Returning Visitors", value: dashboard?.visitors.returning_visitors, note: "Recorded before period" },
    { card:"peak_hour", label: "Peak Traffic Hour", value: peakHour ? hourLabel(peakHour.hour) : dashboard ? "N/A" : undefined, note: peakHour ? `${peakHour.views} recorded views` : "No recorded peak" },
    { card:"peak_day", label: "Peak Traffic Day", value: peakDay ? WEEKDAYS[peakDay.weekday - 1] : dashboard ? "N/A" : undefined, note: peakDay ? `${peakDay.views} recorded views` : "No recorded peak" },
  ];
  const series = (dashboard?.[interval] ?? []).map(row => ({
    id: "day" in row ? row.day : row.bucket,
    label: bucketLabel("day" in row ? row.day : row.bucket, interval),
    value: row.views,
  }));
  // Keep long histories readable without discarding any recorded buckets.
  const [page, setPage] = useState(0);
  const pageSize = 14;
  const pageCount = Math.max(1, Math.ceil(series.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const end = series.length - currentPage * pageSize;
  const visibleSeries = series.slice(Math.max(0, end - pageSize), end);
  return (
    <>
      <h2>Traffic Statistics</h2>
      <StatisticsCardGrid className="admin-stats" label="Traffic statistics">
        {cards.map(({ card, label, value, note }) => (
          <article key={label} className="admin-stat-card admin-stat-website">
            <CardDetailButton card={card} scope={scope} label={label}><span>{label}</span>
            <strong>{typeof value === "number" ? <AnimatedNumber value={value} fromCurrent /> : value ?? "—"}</strong>
            <small>{note}</small></CardDetailButton>
          </article>
        ))}
      </StatisticsCardGrid>
      <section className="admin-stat-card" aria-label="Website traffic history">
        <div className="admin-panel-heading">
          <div>
            <h2>Website Traffic</h2>
            <p>Recorded public website views · {dashboard?.timezone ?? "Loading timezone"}</p>
          </div>
          <Select size="sm" aria-label="Traffic interval" value={interval} options={INTERVALS} onChange={event => { setInterval(event.target.value as Interval); setPage(0); }} />
        </div>
        <div className="statistics-chart-body">
          {dashboard ? (
            <>
              <AdminBarChart data={visibleSeries} direction="horizontal" showValues animate={false} aria-label={`${interval} website traffic`} />
              {pageCount > 1 && (
                <div className="admin-top-actions">
                  <button type="button" className="admin-secondary-button" disabled={currentPage >= pageCount - 1} onClick={() => setPage(currentPage + 1)}>Older</button>
                  <small>{currentPage + 1} / {pageCount}</small>
                  <button type="button" className="admin-secondary-button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Newer</button>
                </div>
              )}
              <p className="admin-statistics-note">Only recorded calendar buckets are shown. First and last buckets may be partial.</p>
            </>
          ) : <p className="admin-statistics-note">Traffic data not available yet.</p>}
        </div>
      </section>
    </>
  );
}
