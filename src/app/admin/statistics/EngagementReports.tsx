"use client";

import { EngagementCardLink, type CardScope } from "./StatisticsCardDetails";
import type { RecordKey } from "./statistics-navigation";
import { ResponsiveNumber } from "../../../components/admin/ResponsiveNumber";
import { StatisticsCardGrid } from "./StatisticsCardGrid";
import { useState } from "react";
import { Select } from "shivanya-ui";
import { AdminBarChart } from "../../../components/admin/AdminBarChart";
import type { StatisticsV2 } from "./statistics-api";

type ChartRow = { id: string | number; label: string; value: number };
type Ranking = keyof StatisticsV2["content_engagement"]["rankings"];
const RANKINGS: { value: Ranking; label: string }[] = [
  { value: "most_liked_posts", label: "Most Liked Posts" },
  { value: "most_disliked_posts", label: "Most Disliked Posts" },
  { value: "most_commented_posts", label: "Most Commented Posts" },
  { value: "most_shared_posts", label: "Most Shared Posts" },
  { value: "most_saved_posts", label: "Most Saved Posts" },
  { value: "most_questioned_posts", label: "Most Questioned Posts" },
];

function label(value: string) {
  return value ? value.replace(/[_-]/g, " ").replace(/\b\w/g, letter => letter.toUpperCase()) : "Unknown";
}

function countRows<T extends { total: number }>(rows: T[], name: (row: T) => string): ChartRow[] {
  return rows.map((row, index) => ({ id: index, label: name(row), value: row.total }));
}

function ReportChart({ title, description, data }: { title: string; description: string; data: ChartRow[] }) {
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

function ReportCards({ title, cards, scope }: { title: string; cards: { label: string; value: number | undefined; note: string; metric?:RecordKey; answered?:"yes"|"no" }[]; scope?:CardScope }) {
  return (
    <StatisticsCardGrid className="admin-stats" label={title}>
      {cards.map(card => (
        <article key={card.label} className="admin-stat-card admin-stat-content">
          <EngagementCardLink metric={card.metric} answered={card.answered} scope={scope} label={card.label}><span>{card.label}</span>
          <strong>{typeof card.value === "number" && Number.isFinite(card.value) ? <ResponsiveNumber value={card.value}/> : "—"}</strong>
          <small>{card.note}</small></EngagementCardLink>
        </article>
      ))}
    </StatisticsCardGrid>
  );
}

export function EngagementReports({ dashboard, scope }: { dashboard?: StatisticsV2; scope?:CardScope }) {
  const [ranking, setRanking] = useState<Ranking>("most_liked_posts");
  const engagement = dashboard?.content_engagement;
  const interactions = engagement?.interactions;
  const newsletter = engagement?.newsletter;
  const reports = dashboard?.reports;
  const events = reports?.newsletter_events;
  const reactionTotal = (reaction: string) => interactions ? [...interactions.post_reactions, ...interactions.comment_reactions]
    .filter(row => row.reaction === reaction).reduce((sum, row) => sum + row.total, 0) : undefined;
  const interactionCards: {label:string;value:number|undefined;note:string;metric:RecordKey;answered?:"yes"|"no"}[] = [
    { metric:"likes", label: "Likes", value: reactionTotal("like"), note: "Post and comment reactions" },
    { metric:"dislikes", label: "Dislikes", value: reactionTotal("dislike"), note: "Post and comment reactions" },
    { metric:"comments", label: "Comments", value: interactions?.comments, note: "Top-level comments" },
    { metric:"replies", label: "Replies", value: interactions?.replies, note: "Comment replies" },
    { metric:"shares", label: "Shares", value: interactions?.shares, note: "Recorded shares" },
    { metric:"saved", label: "Saved Posts", value: interactions?.saved_posts, note: "Retained save records" },
    { metric:"questions", label: "Questions", value: interactions?.questions.total, note: "Active questions" },
    { metric:"questions",answered:"yes", label: "Answered Questions", value: interactions?.questions.answered, note: "Active questions answered" },
    { metric:"questions",answered:"no", label: "Unanswered Questions", value: interactions?.questions.unanswered, note: "Active questions unanswered" },
  ];
  return (
    <>
      <h2>Engagement Statistics</h2>
      <ReportCards title="Engagement metrics" cards={interactionCards} scope={scope} />
      {engagement && interactions && reports && (
        <>
          <p className="admin-statistics-note">{engagement.definitions.interactions} {engagement.definitions.audience}</p>
          <div className="statistics-chart-grid">
            <ReportChart title="Post Reactions" description="Retained post reactions" data={countRows(interactions.post_reactions, row => label(row.reaction))} />
            <ReportChart title="Comment Reactions" description="Retained comment reactions" data={countRows(interactions.comment_reactions, row => label(row.reaction))} />
            <ReportChart title="Comment Status" description="Current status of recorded comments" data={countRows(interactions.comment_status, row => label(row.status))} />
            <ReportChart title="Share Channels" description="Recorded shares by channel" data={countRows(interactions.share_channels, row => label(row.channel))} />
            <ReportChart title="Post Reports" description="Current status of recorded reports" data={countRows(interactions.post_reports, row => label(row.status))} />
            <ReportChart title="Comment Reports" description="Current status of recorded reports" data={countRows(interactions.comment_reports, row => label(row.status))} />
          </div>
          <section className="admin-stat-card" aria-label="Post engagement rankings">
            <div className="admin-panel-heading">
              <div><h2>Post Rankings</h2><p>Top 10 by selected interaction</p></div>
              <Select size="sm" aria-label="Post ranking metric" options={RANKINGS} value={ranking} onChange={event => setRanking(event.target.value as Ranking)} />
            </div>
            <div className="statistics-chart-body">
              <AdminBarChart data={engagement.rankings[ranking].map(row => ({ id: row.post_id, label: row.post__title_en || row.post__slug, value: row.total }))} direction="horizontal" showValues animate={false} aria-label={RANKINGS.find(option => option.value === ranking)?.label} />
            </div>
          </section>
        </>
      )}
      <h2>Newsletter Statistics</h2>
      <ReportCards title="Newsletter metrics" cards={[
        { label: "Active Subscribers", value: newsletter?.active_subscribers, note: "Current active records · all time" },
        { label: "Inactive Subscribers", value: newsletter?.inactive_subscribers, note: "Current inactive records · all time" },
        { label: "Active Subscribers Created", value: newsletter?.active_created_in_period, note: "Created in displayed period and still active" },
        { label: "Subscriptions", value: events?.subscriptions, note: "Recorded subscription events" },
        { label: "Unsubscriptions", value: events?.unsubscriptions, note: "Recorded unsubscribe events" },
        { label: "Net Subscription Events", value: events?.net_subscription_events, note: "Subscriptions minus unsubscriptions" },
      ]} />
      {newsletter && reports && engagement && (
        <>
          <p className="admin-statistics-note">{engagement.definitions.newsletter} {reports.definitions.newsletter}</p>
          <ReportChart title="Active Subscribers by Language" description="Current subscriber state" data={countRows(newsletter.active_by_language, row => label(row.language))} />
        </>
      )}
      <h2>Referral &amp; Additional Reports</h2>
      {reports ? (
        <>
          <div className="statistics-chart-grid">
            <ReportChart title="Website Referrer Types" description="Recorded page views, not session acquisition" data={Object.entries(reports.referrals.website_views_by_referrer_type).map(([key, value]) => ({ id: key, label: label(key), value }))} />
            <ReportChart title="Top External Referrer Domains" description="Recorded referrers; domain only" data={countRows(reports.referrals.top_external_referrer_domains, row => row.domain)} />
            <ReportChart title="Post View Types" description="Recorded post view events" data={countRows(reports.post_traffic.view_types, row => label(row.view_type))} />
            <ReportChart title="Post Views by Device" description="Recorded post view events" data={countRows(reports.post_traffic.devices, row => label(row.device))} />
            <ReportChart title="Post Views by Language" description="Recorded post view events" data={countRows(reports.post_traffic.languages, row => label(row.language))} />
            <ReportChart title="Content Workflow" description="Recorded status transitions" data={countRows(reports.content_workflow, row => label(row.previous_status) + " → " + label(row.new_status))} />
            <ReportChart title="Contact Submissions" description="Current status of submissions created in period" data={countRows(reports.contact_submissions, row => label(row.submission_type) + " · " + label(row.status))} />
          </div>
          <p className="admin-statistics-note">{reports.definitions.referrals}</p>
          <ReportCards title="Outbound links" cards={[{ label: "Recorded Outbound Clicks", value: reports.outbound_links.recorded_clicks, note: "Raw events · not public-only" }]} />
          <ReportChart title="Top Outbound Target Domains" description="Raw recorded clicks, including unclassified traffic" data={countRows(reports.outbound_links.top_target_domains, row => row.domain)} />
          <p className="admin-statistics-note">{reports.definitions.outbound_links}</p>
        </>
      ) : <p className="admin-statistics-note">Report data not available yet.</p>}
    </>
  );
}
