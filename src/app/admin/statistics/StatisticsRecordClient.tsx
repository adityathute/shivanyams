"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { RefreshIcon, Select } from "shivanya-ui";
import { StatisticsAccess } from "./StatisticsAccess";
import { fetchAuthAccountRecords, fetchStatisticRecords, isTimestamp, type AuthAccountRecords, type StatisticsRecords, type StatisticsPeriod, type StatisticsRow } from "./statistics-api";
import { PERIOD_OPTIONS, parsePeriod, periodLabel, recordHref, recordTitle, statisticsHref, type RecordKey, type VisitorScope } from "./statistics-navigation";

type Column = { label: string; keys: string[]; format?: "date" | "boolean" };
const col = (label: string, ...keys: string[]): Column => ({ label, keys });
const date = (label: string, ...keys: string[]): Column => ({ label, keys, format: "date" });
const post = col("Post", "post__title_en", "comment__post__title_en", "title", "title_en");
const user = col("Account / visitor", "user_name", "author_name", "full_name", "reporter_name", "user_email", "user_auth_id", "auth_user_id", "reporter_auth_id", "visitor_id");
const created = date("Created", "created_at");
const visitColumns = [user, col("Type", "visitor_type"), col("Views", "total_views"), col("Pages", "total_pages"), col("Device", "device"), col("Browser", "browser"), col("Language", "language"), date("Last visit", "last_seen")];
const statusColumns = [post, col("Category", "category__slug"), col("Status", "status"), date("Updated", "updated_at")];
const reactionColumns = [post, user, col("Target", "source"), col("Reaction", "reaction"), created];
const commentColumns = [post, user, col("Content", "content"), col("Status", "status"), created];
const columns: Record<RecordKey, Column[]> = {
  users: visitColumns,
  website_visitors: visitColumns,
  post_visitors: visitColumns,
  website_views: [col("Path", "path"), user, col("Device", "device"), col("Browser", "browser"), col("Language", "language"), date("Viewed", "viewed_at")],
  post_views: [post, user, col("View type", "view_type"), col("Device", "device"), col("Language", "language"), date("Viewed", "viewed_at")],
  questions: [post, user, col("Question", "question"), col("Answer", "answer"), date("Answered", "answered_at"), created],
  edited: statusColumns, drafts: statusColumns, review: statusColumns,
  likes: reactionColumns, dislikes: reactionColumns,
  comments: commentColumns, replies: commentColumns,
  tags: [col("Tag", "name"), col("Posts using tag", "count")],
  shares: [post, user, col("Channel", "channel"), created],
  saved: [post, user, created],
  reports: [post, user, col("Target", "source"), col("Reason", "reason"), col("Status", "status"), created],
  subscribers: [col("Email", "email"), user, col("Language", "language"), created, date("Updated", "updated_at")],
  "auth-accounts": [col("Email", "email"), col("First name", "first_name"), col("Last name", "last_name"), col("Roles", "roles"), { label: "Active", keys: ["is_active"], format: "boolean" }, date("Registered", "date_joined")],
};

function cell(row: StatisticsRow, column: Column): string {
  const value = column.keys.map(key => row[key]).find(value => value !== undefined && value !== null && value !== "");
  if (value === undefined) return "—";
  if (column.format === "date" && isTimestamp(value)) return new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return value.toLocaleString("en-IN");
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.filter(item => typeof item === "string").join(", ") || "—";
  return "—";
}

function RecordTable({ metric, period, initialCutoff, visitorScope }: { metric: RecordKey; period: StatisticsPeriod; initialCutoff?: string; visitorScope?: VisitorScope }) {
  const auth = metric === "auth-accounts";
  const [request, setRequest] = useState({ offset: 0, limit: 50, page: 1, asOf: initialCutoff, retry: 0 });
  const [result, setResult] = useState<StatisticsRecords | AuthAccountRecords | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) { setLoading(true); setError(""); } });
    const pending = auth ? fetchAuthAccountRecords(request.page, controller.signal)
      : fetchStatisticRecords(metric, period, request.asOf, request.offset, request.limit, controller.signal, visitorScope);
    pending.then(payload => {
      if (!controller.signal.aborted) setResult(payload);
    }).catch(error => {
      if (!controller.signal.aborted) { setResult(null); setError(error instanceof Error ? error.message : "Unable to load records."); }
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [auth, metric, period, request, visitorScope]);
  const detail = result && "snapshot" in result ? result : null;
  const accounts = result && "available" in result ? result : null;
  // A requested new page must never display records under the old page number.
  const rows = loading ? [] : result?.results ?? [];
  const total = result?.total;
  const next = auth ? accounts?.has_next === true : detail?.next_offset != null;
  const previous = auth ? request.page > 1 : request.offset > 0;
  const move = (direction: -1 | 1) => {
    setLoading(true);
    setRequest(current => ({ ...current, page: auth ? Math.max(1, current.page + direction) : current.page,
      offset: auth ? current.offset : Math.max(0, current.offset + direction * current.limit),
      asOf: current.asOf ?? detail?.end }));
  };
  const refresh = () => {
    setLoading(true);
    setRequest(current => ({ ...current, retry: current.retry + 1, asOf: current.asOf ?? detail?.end }));
  };
  return <div className="statistics-stack" aria-busy={loading}>
    <div className="statistics-record-summary">
      <div><small>Total records</small><strong>{total == null ? result ? "N/A" : "—" : total.toLocaleString("en-IN")}</strong></div>
      <p>{auth || detail?.snapshot ? "Current snapshot · all time" : (visitorScope === "active" ? "Last 5 minutes at the cutoff" : periodLabel(period) + (visitorScope === "anonymous" ? " · anonymous visitors" : "")) + " · " + (detail ? "cutoff " + new Date(detail.end).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST" : "selected event window")}</p>
      <button type="button" className="admin-refresh-button statistics-refresh" aria-label="Refresh records" title="Refresh records" disabled={loading} onClick={refresh}><RefreshIcon size={16} /></button>
    </div>
    {error && <div className="statistics-error" role="alert">{error}<button type="button" className="admin-secondary-button" onClick={refresh}>Retry</button></div>}
    {accounts && !accounts.available && <p className="statistics-error" role="status">{accounts.reason ?? "Authoritative Auth account data is unavailable."}</p>}
    <section className="statistics-record-panel" aria-label={recordTitle(metric)}>
      <div className="statistics-table-scroll">
        <table className="statistics-table">
          <thead><tr>{columns[metric].map(column => <th scope="col" key={column.label}>{column.label}</th>)}</tr></thead>
          <tbody>
            {rows.map((row, index) => <tr key={String(row.source ?? "") + ":" + String(row.id ?? row.visitor_id ?? row.name ?? index)}>{columns[metric].map(column => <td key={column.label}>{cell(row, column)}</td>)}</tr>)}
            {!rows.length && <tr><td colSpan={columns[metric].length} className="statistics-empty">{loading ? "Loading records…" : error || accounts?.available === false ? "Records unavailable." : "No records in this scope."}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="statistics-pagination">
        <span>{loading ? "Loading page…" : auth ? "Page " + request.page : total == null ? "—" : rows.length === 0 ? "0 records on this page · " + total.toLocaleString("en-IN") + " total" : (request.offset + 1) + "–" + (request.offset + rows.length) + " of " + total.toLocaleString("en-IN")}</span>
        <div>
          {!auth && <Select size="sm" aria-label="Records per page" value={String(request.limit)} options={[25, 50, 100, 250, 500].map(value => ({ value: String(value), label: String(value) + " rows" }))} onChange={event => {
            setLoading(true); setRequest(current => ({ ...current, offset: 0, limit: Number(event.target.value), asOf: current.asOf ?? detail?.end }));
          }} />}
          <button type="button" className="admin-secondary-button" disabled={loading || !previous} onClick={() => move(-1)}>Previous</button>
          <button type="button" className="admin-secondary-button" disabled={loading || !next} onClick={() => move(1)}>Next</button>
        </div>
      </div>
    </section>
    <p className="admin-statistics-note">Records use the backend metric scope. Current snapshots and mutable engagement records may change between requests.</p>
  </div>;
}

function RecordWorkspace({ metric, accountId }: { metric: RecordKey; accountId: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const period = parsePeriod(params.get("period"));
  const raw = params.get("as_of");
  const cutoff = isTimestamp(raw) ? raw : undefined;
  const requestedScope = params.get("visitor_scope");
  const visitorScope = metric === "website_visitors" && (requestedScope === "anonymous" || requestedScope === "active") ? requestedScope : undefined;
  const title = visitorScope === "anonymous" ? "Anonymous Visitors" : visitorScope === "active" ? "Active Visitors — Last 5 Min" : recordTitle(metric);
  return <div className="statistics-dashboard">
    <Link className="statistics-back" href={statisticsHref("details", period)}>← Back to Statistics</Link>
    <header className="admin-topbar statistics-header">
      <div><span className="admin-eyebrow">DETAILED RECORDS</span><h1>{title}</h1><p>Administrator-only statistics records.</p></div>
      {metric !== "auth-accounts" && <div className="statistics-controls"><Select size="sm" aria-label="Statistics period" value={period} options={PERIOD_OPTIONS} onChange={event => router.push(recordHref(metric, parsePeriod(event.target.value), undefined, visitorScope))} /></div>}
    </header>
    <RecordTable key={accountId + ":" + metric + ":" + period + ":" + (cutoff ?? "") + ":" + (visitorScope ?? "")} metric={metric} period={period} initialCutoff={cutoff} visitorScope={visitorScope} />
  </div>;
}

export function StatisticsRecordClient({ metric }: { metric: RecordKey }) {
  return <StatisticsAccess>{accountId => <RecordWorkspace metric={metric} accountId={accountId} />}</StatisticsAccess>;
}
