"use client";

import { StatisticsCardGrid } from "./StatisticsCardGrid";
import { AdminBarChart } from "../../../components/admin/AdminBarChart";
import { AnimatedNumber } from "../../../components/admin/AnimatedNumber";
import type { StatisticsV2 } from "./statistics-api";

type ChartRow = { id: string | number; label: string; value: number };

function label(value: string) {
  return value ? value.replace(/[_-]/g, " ").replace(/\b\w/g, letter => letter.toUpperCase()) : "Unknown";
}

function ContentChart({ title, description, data }: { title: string; description: string; data: ChartRow[] }) {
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

export function ContentStatistics({ dashboard }: { dashboard?: StatisticsV2 }) {
  const inventory = dashboard?.content_engagement.inventory;
  const cards = [
    { title: "Total Posts", value: inventory?.total_posts, note: "Current inventory" },
    { title: "Active Published Posts", value: inventory?.active_published_posts, note: "Current published and active posts" },
    { title: "Posts Created", value: inventory?.created_in_period, note: "Created in displayed period" },
    { title: "Posts Published", value: inventory?.published_in_period, note: "Published in displayed period" },
  ];
  return (
    <>
      <h2>Content &amp; Post Statistics</h2>
      <StatisticsCardGrid className="admin-stats" label="Content inventory">
        {cards.map(card => (
          <article key={card.title} className="admin-stat-card admin-stat-content">
            <span>{card.title}</span>
            <strong>{typeof card.value === "number" && Number.isFinite(card.value) ? <AnimatedNumber value={card.value} fromCurrent /> : "—"}</strong>
            <small>{card.note}</small>
          </article>
        ))}
      </StatisticsCardGrid>
      {dashboard && inventory && (
        <>
          <p className="admin-statistics-note">{dashboard.content_engagement.definitions.inventory}</p>
          <div className="statistics-chart-grid">
            <ContentChart title="Posts by Status" description="Current content inventory" data={inventory.posts_by_status.map(row => ({ id: row.status, label: label(row.status), value: row.total }))} />
            <ContentChart title="Posts by Category" description="All current posts" data={inventory.posts_by_category.map(row => ({ id: row.category__slug, label: label(row.category__slug), value: row.total }))} />
            <ContentChart title="Published Posts by Category" description="Current active published content" data={inventory.published_by_category.map(row => ({ id: row.category__slug, label: label(row.category__slug), value: row.total }))} />
            <ContentChart title="Category Views" description="Recorded post views in displayed period" data={dashboard.category_views.map(row => ({ id: row.post__category__slug, label: label(row.post__category__slug), value: row.views }))} />
          </div>
          <ContentChart title="Most Viewed Pages" description="Top 10 recorded public website paths" data={dashboard.most_viewed_pages.map(row => ({ id: row.path, label: row.path, value: row.views }))} />
          <ContentChart title="Most Viewed Posts" description="Top 10 by recorded post views, not unique visitors" data={dashboard.most_viewed_posts.map(row => ({ id: row.post_id, label: row.post__title_en || row.post__slug, value: row.views }))} />
          <ContentChart title="Quick Use by Post" description="Top 10 recorded quick-use events" data={dashboard.reports.post_traffic.quick_use_by_post.map(row => ({ id: row.post_id, label: row.post__title_en || row.post__slug, value: row.total }))} />
          <p className="admin-statistics-note">Website views and post views are separate event sources and should not be added as unique visits.</p>
        </>
      )}
    </>
  );
}
