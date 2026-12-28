import type { StatisticsPeriod } from "./statistics-api";

export const PERIOD_OPTIONS: { value: StatisticsPeriod; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "24h", label: "Last 24 Hours" },
  { value: "7", label: "Last 7 Days" },
  { value: "30", label: "Last 30 Days" },
  { value: "90", label: "Last 3 Months" },
  { value: "180", label: "Last 6 Months" },
  { value: "365", label: "Last 1 Year" },
  { value: "all", label: "All Time" },
];

export const STATISTICS_SECTIONS = [
  { value: "overview", label: "Overview" },
  { value: "explorer", label: "Explorer" },
  { value: "traffic", label: "Traffic" },
  { value: "behaviour", label: "Visitor Behaviour" },
  { value: "retention", label: "Retention" },
  { value: "audience", label: "Audience" },
  { value: "content", label: "Content & Posts" },
  { value: "engagement", label: "Engagement & Reports" },
  { value: "usage", label: "Tool, Guide & Video Usage" },
  { value: "excluded", label: "Admin & Bots" },
  { value: "alerts", label: "Alerts & Anomalies" },
  { value: "details", label: "Detailed Records" },
  { value: "quality", label: "Data Quality" },
] as const;
export type StatisticsSection = typeof STATISTICS_SECTIONS[number]["value"];

export const RECORD_METRICS = [
  ["users", "Registered website visitors", "users"],
  ["website_views", "Website views", "website"],
  ["website_visitors", "Website visitors", "website"],
  ["questions", "Questions", "content"],
  ["post_views", "Post views", "posts"],
  ["post_visitors", "Post visitors", "posts"],
  ["edited", "Edited posts", "content"],
  ["drafts", "Drafts", "content"],
  ["review", "Pending review", "content"],
  ["likes", "Likes", "posts"],
  ["dislikes", "Dislikes", "posts"],
  ["comments", "Comments", "posts"],
  ["replies", "Replies", "posts"],
  ["tags", "Tags", "content"],
  ["shares", "Shares", "posts"],
  ["saved", "Saved posts", "posts"],
  ["reports", "Reports", "posts"],
  ["subscribers", "Active subscribers", "users"],
] as const;
export type MetricKey = typeof RECORD_METRICS[number][0];
export type RecordKey = MetricKey | "auth-accounts" | "auth-registrations";
export type VisitorScope = "anonymous" | "active" | "registered";

export function isRecordKey(value: string): value is RecordKey {
  return value === "auth-accounts" || value === "auth-registrations" || RECORD_METRICS.some(([key]) => key === value);
}
export function recordTitle(key: RecordKey) {
  return key === "auth-accounts" ? "Registered Auth accounts" : key === "auth-registrations" ? "New registrations" : RECORD_METRICS.find(([metric]) => metric === key)?.[1] ?? key;
}
export function parsePeriod(value: string | null): StatisticsPeriod {
  return PERIOD_OPTIONS.find(option => option.value === value)?.value ?? "30";
}
export function parseSection(value: string | null): StatisticsSection {
  return STATISTICS_SECTIONS.find(section => section.value === value)?.value ?? "overview";
}
export function periodLabel(period: StatisticsPeriod) {
  return PERIOD_OPTIONS.find(option => option.value === period)?.label ?? "Last 30 Days";
}
export function statisticsHref(section: StatisticsSection, period: StatisticsPeriod) {
  return "/admin/statistics?" + new URLSearchParams({ section, period }).toString();
}
export const EXPLORER_SOURCES = ["website", "post", "visitors", "network", "sources", "classified", "audience", "behaviour", "post_engagement", "usage", "workspace"] as const;
export type ExplorerSource = typeof EXPLORER_SOURCES[number];
export function parseExplorerSource(value: string | null): ExplorerSource {
  return EXPLORER_SOURCES.find(source => source === value) ?? "website";
}
export function statisticsExplorerHref(source: ExplorerSource, period: StatisticsPeriod, asOf?: string) {
  const params = new URLSearchParams({ section: "explorer", period, source });
  if (asOf) params.set("as_of", asOf);
  return "/admin/statistics?" + params.toString();
}
export type NestedRecordScope = Partial<Record<"visitor_id" | "path" | "post_id" | "comment_id" | "tag" | "device" | "language" | "category" | "view_type" | "answered", string>>;

export function recordHref(metric: RecordKey, period: StatisticsPeriod, asOf?: string, visitorScope?: VisitorScope, nested: NestedRecordScope = {}) {
  const params = new URLSearchParams({ period });
  if (asOf && metric !== "auth-accounts") params.set("as_of", asOf);
  if (visitorScope && ((metric === "website_visitors" && visitorScope !== "registered") || metric === "website_views")) params.set("visitor_scope", visitorScope);
  if (metric !== "auth-accounts" && metric !== "auth-registrations") {
    for (const key of ["visitor_id", "path", "post_id", "comment_id", "tag", "device", "language", "category", "view_type", "answered"] as const) {
      if (nested[key]) params.set(key, nested[key]);
    }
  }
  return "/admin/statistics/records/" + metric + "?" + params.toString();
}

export const COMMAND_INVENTORY_METRICS = ["drafts", "pending", "edited", "published"] as const;
export type CommandInventoryMetric = typeof COMMAND_INVENTORY_METRICS[number];
export function isCommandInventoryMetric(value: string): value is CommandInventoryMetric {
  return COMMAND_INVENTORY_METRICS.some(metric => metric === value);
}
export function commandInventoryHref(metric: CommandInventoryMetric) {
  return "/admin/inventory/" + metric;
}
/** Dedicated inventory routes preserve combined Admin/Staff scope. */
export function commandMetricLinks(cutoff?: string) {
  return {
    yesterdayViews: statisticsExplorerHref("website", "yesterday", cutoff),
    yesterdayVisitors: statisticsExplorerHref("visitors", "yesterday", cutoff),
    postViews: recordHref("post_views", "today", cutoff),
    weekViews: statisticsExplorerHref("website", "7", cutoff),
    weekVisitors: statisticsExplorerHref("visitors", "7", cutoff),
    activeVisitors: recordHref("website_visitors", "24h", cutoff, "active"),
    accounts: recordHref("auth-accounts", "all"),
    subscribers: recordHref("subscribers", "all"),
    drafts: commandInventoryHref("drafts"),
    pending: commandInventoryHref("pending"),
    edited: commandInventoryHref("edited"),
    published: commandInventoryHref("published"),
    search: "/admin/seo#google-search-performance",
    indexing: "/admin/seo#google-page-indexing",
  };
}
export const AUDIT_PRIORITIES = ["No flags", "Review", "High"] as const;
export function parseAuditPriority(raw: string | null) {
  return AUDIT_PRIORITIES.find(value => value === raw) ?? "";
}
export function auditPriorityHref(priority: typeof AUDIT_PRIORITIES[number]) {
  return "/admin/seo/content-audit?" + new URLSearchParams({ priority }).toString();
}
