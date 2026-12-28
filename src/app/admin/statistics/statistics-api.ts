import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { adminFetch } from "../admin-utils";

export type StatisticsPeriod = "today" | "yesterday" | "24h" | "7" | "30" | "90" | "180" | "365" | "all";
type Views<K extends string, V = string> = Record<K, V> & { views: number };
type Totals<K extends string> = Record<K, string> & { total: number };
type Definitions = Record<string, string>;
type PostRank = { post_id: number | string; post__slug: string; post__title_en: string; total: number };
type DomainRank = { domain: string; total: number };

export type AdvancedStatistics = {
  retention: {
    dau: number; wau: number; mau: number; dau_mau_percent: number | null; wau_mau_percent: number | null;
    repeat_day_visitors_30d: number; daily_unique: {day:string; visitors:number}[];
    cohorts?: {day:number; eligible:number; returned:number; percentage:number|null}[];
    definition: string;
  };
  geography: {available:boolean; located_views:number; unknown_views:number; countries:Views<"country">[]; regions:Views<"region">[]; cities?:Views<"city">[]; definition:string};
  operating_systems: Views<"operating_system">[];
  category_activity: {
    categories: {category:string; published:number; views:number; visitors:number; quick_use:number; published_today:number; published_last_7_days:number}[];
    schedule: Record<string,number>; definition:string;
  };
  activity: {
    page_samples_received?:number; page_samples_without_duration?:number;
    measured_page_visits:number; foreground_seconds:number; average_engagement_seconds:number|null;
    measured_sessions:number; average_observed_session_seconds:number|null; ended_sample_sessions:number;
    short_single_page_percent:number|null; scroll_samples:number; average_scroll_percent:number|null;
    guide_samples:number; guide_scroll_samples?:number; guide_scroll_90_count:number; guide_average_engagement_seconds:number|null;
    guide_scroll_90_percent:number|null; video_samples:number; average_native_video_watched_percent:number|null;
    tool_runs:number; tools:{tool_key:string;total:number}[]; scheme_external_clicks:number; definition:string;
    guide_paths?: {path:string;samples:number;reached_90:number}[];
    video_paths?: {path:string;samples:number;average_watched:number}[];
    scheme_paths?: {path:string;clicks:number}[];
    guide_completion_confirmations?:number; guide_completion_paths?:{path:string;confirmations:number}[];
    youtube_samples?:number; youtube_average_coverage?:number|null; youtube_paths?:{path:string;samples:number;average_watched:number}[];
  };
  anonymous_networks?: {
    available:boolean; total_views:number; checked_views:number; unclassified_views:number;
    listed_views:number|null; not_listed_views:number|null;
    missing_ip_views?:number; nonpublic_ip_views?:number; invalid_ip_views?:number; eligible_public_ip_views?:number; unprocessed_ip_views?:number;
    categories:{category:string;views:number}[]; reason?:string|null; definition:string;
  };
  anomalies: {
    alerts:{code:string;severity:string;message:string}[]; yesterday_views:number; baseline_daily_median:number;
    yesterday_bot_events:number; yesterday_admin_events:number; yesterday_unknown_events:number; definition:string;
    today_views?:number; baseline_nonzero_days?:number; daily_baseline?:{day:string;views:number}[];
  };
};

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
    staff?: {
      total_views: number;
      unique_staff_accounts: number;
      daily: Views<"day" | "source" | "kind">[];
      top_paths: Views<"path">[];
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
  quality_report?: {
    checks: {code:string;label:string;expected:number;actual:number;status:"match"|"review"}[];
    matched_checks:number; review_checks:number;
    coverage: Record<string,number>;
    definition:string;
  };
  advanced?: AdvancedStatistics;
  auth_accounts?: {
    total_registered_users: number | null;
    new_registrations: number | null;
    available: boolean;
    reason: string | null;
    new_registrations_reason: string;
  };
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
  if (!record(payload) || payload.period !== period || !isTimestamp(payload.end) || !record(payload.metrics) || !isStatisticsV2(payload.dashboard_v2)) {
    throw new Error("Invalid statistics V2 response.");
  }
  return payload as unknown as StatisticsResponse;
}

export function isTimestamp(value: unknown): value is string {
  return typeof value === "string" && /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) && Number.isFinite(Date.parse(value));
}

export type StatisticsRow = Record<string, unknown>;
export type StatisticsRecords = {
  total: number; scope_total: number; results: StatisticsRow[]; end: string; start: string | null;
  snapshot: boolean; offset: number; limit: number; next_offset: number | null;
};
export type AuthAccountRecords = {
  available: boolean; total: number | null; scope_total?: number; page?: number; has_next?: boolean;
  limit?: number; end?: string; snapshot?: boolean;
  reason?: string; results?: StatisticsRow[];
};

export async function fetchStatisticRecords(
  metric: string, period: StatisticsPeriod, asOf: string | undefined,
  offset: number, limit: number, signal: AbortSignal, visitorScope?: "anonymous" | "active" | "registered",
  filters: Readonly<Record<string, string>> = {},
): Promise<StatisticsRecords> {
  const params = new URLSearchParams({ metric, period, offset: String(offset), limit: String(limit) });
  if (asOf) params.set("as_of", asOf);
  if (visitorScope) params.set("visitor_scope", visitorScope);
  for (const key of ["q", "sort", "device", "language", "visitor_type", "view_type", "category", "answered", "target", "status", "channel", "visitor_id", "path", "post_id", "comment_id", "tag"]) {
    if (filters[key]) params.set(key, filters[key]);
  }
  const response = await adminFetch(API_URL + "/admin/statistics/records/?" + params, { cache: "no-store", signal });
  if (!response.ok) throw new Error("Unable to load records (" + response.status + ").");
  const payload: unknown = await response.json();
  if (!record(payload) || payload.metric !== metric || payload.period !== period ||
    !isTimestamp(payload.end) || typeof payload.snapshot !== "boolean" ||
    typeof payload.total !== "number" || !Number.isSafeInteger(payload.total) || payload.total < 0 ||
    typeof payload.scope_total !== "number" || !Number.isSafeInteger(payload.scope_total) || payload.scope_total < payload.total ||
    payload.offset !== offset || payload.limit !== limit ||
    !(payload.next_offset === null || (typeof payload.next_offset === "number" && payload.next_offset === offset + limit)) ||
    !Array.isArray(payload.results) || !payload.results.every(record)) {
    throw new Error("Invalid statistics record response.");
  }
  return payload as StatisticsRecords;
}

export async function fetchAuthAccountRecords(page: number, signal: AbortSignal, period: StatisticsPeriod, cutoff: string | undefined, registrations: boolean, filters: Record<string,string>, limit: number): Promise<AuthAccountRecords> {
  const params = new URLSearchParams({page:String(page),limit:String(limit),period,scope:registrations?"registrations":"all"});
  if (cutoff) params.set("as_of",cutoff);
  for (const key of ["q","sort","active","verified"]) if(filters[key]) params.set(key,filters[key]);
  const response = await adminFetch(API_URL + "/admin/statistics/auth-accounts/?" + params, { cache: "no-store", signal });
  if (!response.ok) throw new Error("Unable to load Auth accounts (" + response.status + ").");
  const payload: unknown = await response.json();
  if (!record(payload) || typeof payload.available !== "boolean") throw new Error("Invalid Auth response.");
  if (payload.available && (typeof payload.total !== "number" || !Number.isSafeInteger(payload.total) ||
    payload.total < 0 || payload.page !== page || !Array.isArray(payload.results) || !payload.results.every(record))) {
    throw new Error("Invalid Auth account records.");
  }
  return payload as AuthAccountRecords;
}
