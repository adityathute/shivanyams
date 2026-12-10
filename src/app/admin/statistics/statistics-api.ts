import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { adminFetch } from "../admin-utils";

export type StatisticsPeriod = "24h" | "7" | "30" | "180" | "365" | "all";
type Views<K extends string, V = string> = Record<K, V> & { views: number };
type Totals<K extends string> = Record<K, string> & { total: number };
type Definitions = Record<string, string>;
type PostRank = { post_id: number | string; post__slug: string; post__title_en: string; total: number };
type DomainRank = { domain: string; total: number };

export interface StatisticsV2 {
  schema_version: 2;
  timezone: string;
  source: "website";
  today_views: number;
  yesterday_views: number;
  daily: Views<"day">[];
  weekly: Views<"bucket">[];
  monthly: Views<"bucket">[];
  yearly: Views<"bucket">[];
  growth: { current_views: number; previous_views: number | null; percentage: number | null };
  visitors: {
    unique_visitors: number;
    new_visitors: number;
    returning_visitors: number;
    registered_visitors: number;
    anonymous_visitors: number;
    definition: string;
  };
  most_viewed_pages: Views<"path">[];
  most_viewed_posts: (Omit<PostRank, "total"> & { post__category__slug: string; views: number })[];
  category_views: Views<"post__category__slug">[];
  hours: Views<"hour", number>[];
  weekdays: Views<"weekday", number>[];
  devices: Views<"device">[];
  browsers: Views<"browser">[];
  languages: Views<"language">[];
  active_last_5_minutes: number;
  active_definition: string;
  unavailable: Definitions;
  visitor_behaviour: {
    views_per_visitor: number | null;
    estimated_sessions: number;
    estimated_single_view_sessions: number;
    estimated_single_view_session_rate: number | null;
    estimated_mean_observed_span_seconds: number | null;
    sessions_with_measurable_span: number;
    estimated_views_per_session: number | null;
    entry_pages: { path: string; entries: number }[];
    exit_pages: { path: string; exits: number; estimated_exit_rate: number | null }[];
    missing_browser_views: number;
    session_timeout_minutes: number;
    definitions: Definitions;
  };
  content_engagement: {
    inventory: {
      total_posts: number;
      active_published_posts: number;
      posts_by_status: Totals<"status">[];
      posts_by_category: Totals<"category__slug">[];
      published_by_category: Totals<"category__slug">[];
      created_in_period: number;
      published_in_period: number;
    };
    interactions: {
      post_reactions: Totals<"reaction">[];
      comment_reactions: Totals<"reaction">[];
      comment_status: Totals<"status">[];
      comments: number;
      replies: number;
      questions: { total: number; answered: number; unanswered: number };
      shares: number;
      share_channels: Totals<"channel">[];
      saved_posts: number;
      post_reports: Totals<"status">[];
      comment_reports: Totals<"status">[];
    };
    rankings: Record<"most_liked_posts" | "most_disliked_posts" | "most_commented_posts" | "most_shared_posts" | "most_saved_posts" | "most_questioned_posts", PostRank[]>;
    newsletter: {
      active_subscribers: number;
      inactive_subscribers: number;
      active_created_in_period: number;
      active_by_language: Totals<"language">[];
    };
    definitions: Definitions;
  };
  non_public: {
    excluded_by_source_and_kind: Views<"source" | "kind">[];
    daily_excluded_traffic: Views<"day" | "source" | "kind">[];
    bots: {
      events_by_source_and_kind: Views<"source" | "kind">[];
      agents: Views<"agent" | "kind" | "source">[];
      verification: Views<"verification" | "source">[];
      top_paths: Views<"path">[];
    };
    admins: {
      events_by_source: Views<"source">[];
      unique_accounts_by_source: { source: string; accounts: number }[];
      daily: Views<"day" | "source" | "kind">[];
      top_paths_by_source: Record<string, Views<"path">[]>;
    };
    unknown_by_source: Views<"source">[];
    crawler_feeds: { agent: string; fetched_at: string | null; network_count: number; status: "missing" | "stale" | "fresh" }[];
    definitions: Definitions;
  };
  reports: {
    referrals: { website_views_by_referrer_type: Record<string, number>; top_external_referrer_domains: DomainRank[] };
    post_traffic: { view_types: Totals<"view_type">[]; devices: Totals<"device">[]; languages: Totals<"language">[]; quick_use_by_post: PostRank[] };
    newsletter_events: { subscriptions: number; unsubscriptions: number; net_subscription_events: number };
    content_workflow: Totals<"previous_status" | "new_status">[];
    contact_submissions: Totals<"submission_type" | "status">[];
    outbound_links: { recorded_clicks: number; top_target_domains: DomainRank[]; public_only: false };
    definitions: Definitions;
  };
  data_quality: Definitions;
}

export type StatisticsMetric = { value: number; previous: number | null; snapshot: boolean };
export interface StatisticsResponse {
  period: StatisticsPeriod;
  start: string | null;
  end: string;
  previous_start: string | null;
  metrics: Record<string, StatisticsMetric>;
  dashboard_v2: StatisticsV2;
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Envelope and section validation; individual display fields must still handle missing data.
export function isStatisticsV2(value: unknown): value is StatisticsV2 {
  return record(value) && value.schema_version === 2 && value.source === "website" &&
    typeof value.timezone === "string" &&
    ["growth", "visitors", "unavailable", "visitor_behaviour", "content_engagement", "non_public", "reports", "data_quality"].every(key => record(value[key])) &&
    ["daily", "weekly", "monthly", "yearly", "most_viewed_pages", "most_viewed_posts", "category_views", "hours", "weekdays", "devices", "browsers", "languages"].every(key => Array.isArray(value[key]));
}

export async function fetchStatisticsV2(period: StatisticsPeriod, signal: AbortSignal): Promise<StatisticsResponse> {
  const params = new URLSearchParams({ type: "statistics", period, version: "2" });
  const response = await adminFetch(API_URL + "/admin/stats/?" + params.toString(), { cache: "no-store", signal });
  if (!response.ok) throw new Error("Unable to load statistics (" + response.status + ").");
  const payload: unknown = await response.json();
  if (!record(payload) || payload.period !== period || !record(payload.metrics) || !isStatisticsV2(payload.dashboard_v2)) {
    throw new Error("Invalid statistics V2 response.");
  }
  return payload as unknown as StatisticsResponse;
}
