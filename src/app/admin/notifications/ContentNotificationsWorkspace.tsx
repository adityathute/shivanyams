/* File Location: shivanyams/src/app/admin/notifications/page.tsx
 * Repository baseline: 6fff28ccd64380e827b3b17901a3d06ae88d77ad
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Reuses authenticated fetch, admin CSS and loading skeleton.
 */
"use client";
import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { ContentHubSkeleton, HubTabLabel, HubCollectionSkeletonBody, HubRowsSkeleton, HubCountSkeleton, HubInboxSummarySkeleton, HubPaginationSkeleton, HubFilterIcon, NOTIFICATION_TABS, TABLE_PAGE_SIZE, INBOX_COLUMNS, REVIEW_STATUS_OPTIONS, NOTICE_TYPE_OPTIONS, type NotificationTab } from "@/components/admin/ContentHubSkeleton";
import { StaffCategoryBadge } from "@/components/staff/StaffPostBadges";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminNotificationCount } from "../../../components/admin/AdminNotificationCount";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, EyeIcon, FileTextIcon, CheckIcon, HistoryIcon, Select } from "shivanya-ui";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { adminFetch } from "../admin-utils";
import "../../../styles/legacy/app/admin/admin.css";
import "../../../styles/legacy/app/admin/notifications/notifications.css";

type ReviewStatus = "pending" | "reviewed" | "dismissed";
function TablePagination({ page, total, pageSize = TABLE_PAGE_SIZE, onPage, onSize }: {
  page: number; total: number; pageSize?: number; noun: string; onPage: (page: number) => void; onSize: (size:number)=>void;
}) {
  const last = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);
  return (
    <div className="admin-table-footer notification-pagination">
      <span>{start}–{end} of {total} results</span>
      <div className="admin-pagination">
        <ManagementPageSize value={pageSize} options={[10,15,25,30,50,100]} onChange={onSize}/><ManagementPaginationNav page={page} pages={last} onPage={onPage}/>
      </div>
    </div>
  );
}
type Notice = { id: number; source_key: string; title: string; source_url: string; possible_categories: string[]; document_type: string; status: ReviewStatus; created_at: string; last_seen_at: string; amendment_signals: string[]; previous_title: string; title_changed_at: string | null };
type SourceState = { source_key: string; name: string; interval_minutes: number; status: string; last_success_at: string | null; next_due_at: string | null; consecutive_failures: number };
type CollectionReport = { source: string; status: string; created: number; existing: number; rejected: number; pages: number; error: string; diagnostic?: string };
type CollectionControl = { automatic_enabled: boolean; schedule_allowed: boolean; scheduled_enabled: boolean; job_status: string; requested_at: string | null; started_at: string | null; finished_at: string | null; total_sources: number; completed_sources: number; current_source: string; reports: CollectionReport[]; last_error: string };
type Inbox = { source_monitoring: { scheduled_enabled: boolean; sources: SourceState[]; control: CollectionControl }; amendment_count: number; changed_count: number; counts: Record<ReviewStatus, number>; total: number; page: number; page_size: number; rows: Notice[] };

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    idle: "Ready", queued: "Queued", running: "Running", completed: "Completed",
    partial: "Completed with issues", failed: "Failed", partial_failure: "Partial failure",
    candidates_found: "Candidates found", no_candidates: "No candidates found",
    never_checked: "Not checked yet", truncated: "Truncated", pending: "Pending",
    reviewed: "Reviewed", dismissed: "Dismissed", not_due: "Not due",
  };
  return labels[status] ?? status.replaceAll("_", " ");
}

function StatusLabel({ status }: { status: string }) {
  return <span className="notification-status" data-status={status}>{statusLabel(status)}</span>;
}

export function ContentNotificationsWorkspace({ staff = false }: { staff?: boolean }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const isAdmin = user?.roles?.includes("admin") === true;
  const [tab, setTab] = useState<NotificationTab>("inbox");
  const [inboxPending, setInboxPending] = useState(true);
  const [filter, setFilter] = useState("pending");
  const [kind, setKind] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize,setPageSize]=useState(TABLE_PAGE_SIZE);
  const [sourceSize,setSourceSize]=useState(TABLE_PAGE_SIZE);
  const [resultSize,setResultSize]=useState(TABLE_PAGE_SIZE);
  const [sourcePage, setSourcePage] = useState(1);
  const [resultPage, setResultPage] = useState(1);
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [manualRefreshing,setManualRefreshing]=useState(false);
  const [controlBusy, setControlBusy] = useState(false);
  const [controlError, setControlError] = useState("");
  const control = inbox?.source_monitoring.control;
  const active = control?.job_status === "queued" || control?.job_status === "running";
  const sources = inbox?.source_monitoring.sources ?? [];
  const reports = control?.reports ?? [];
  const currentSourcePage = Math.min(sourcePage, Math.max(1, Math.ceil(sources.length / sourceSize)));
  const currentResultPage = Math.min(resultPage, Math.max(1, Math.ceil(reports.length / resultSize)));
  const sourceRows = sources.slice((currentSourcePage - 1) * sourceSize, currentSourcePage * sourceSize);
  const resultRows = reports.slice((currentResultPage - 1) * resultSize, currentResultPage * resultSize);
  const endpoint = API_URL + (staff ? "/staff/content-notifications/" : "/admin/content-notifications/");
  const canLoad = staff ? !!user : isAdmin;

  useEffect(() => { if (!loading && !canLoad) router.replace("/"); }, [loading, canLoad, router]);

  const reload = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    if (!canLoad) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await adminFetch(endpoint + "?status=" + filter + "&kind=" + kind + "&page=" + page + "&page_size=" + pageSize, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Unable to load notifications.");
        const data: Inbox = await response.json();
        if (!controller.signal.aborted) {
          const lastPage = Math.max(1, Math.ceil(data.total / data.page_size));
          if (page > lastPage) {
            setPage(lastPage);
            setInboxPending(true);
            return;
          }
          setInbox(data); setError(""); setInboxPending(false); setManualRefreshing(false);
        }
      } catch {
        if (!controller.signal.aborted) { setError("Unable to load notifications."); setManualRefreshing(false); }
      }
    }
    void load();
    return () => controller.abort();
  }, [canLoad, endpoint, filter, kind, page, pageSize, revision]);

  useEffect(() => {
    if (!canLoad) return;
    const timer = window.setInterval(reload, active ? 4000 : 15000);
    return () => window.clearInterval(timer);
  }, [canLoad, active, reload]);

  async function collectionAction(payload: { action: "fetch_all" } | { action: "set_automatic"; enabled: boolean }) {
    setControlBusy(true);
    setControlError("");
    try {
      const response = await adminFetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(typeof data?.detail === "string" ? data.detail : "Unable to update collection controls.");
      }
      const updated: CollectionControl = await response.json();
      if (payload.action === "fetch_all") setResultPage(1);
      setInbox(previous => previous ? { ...previous, source_monitoring: { ...previous.source_monitoring, control: updated, scheduled_enabled: updated.scheduled_enabled } } : previous);
      reload();
    } catch (failure) {
      setControlError(failure instanceof Error ? failure.message : "Unable to update collection controls.");
      reload();
    } finally { setControlBusy(false); }
  }

  async function update(id: number, status: ReviewStatus) {
    setBusy(true);
    try {
      const response = await adminFetch(endpoint, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
      if (!response.ok) throw new Error("Unable to update review status.");
      reload();
    } catch { setError("Unable to update review status."); }
    finally { setBusy(false); }
  }

  if (loading) return <ContentHubSkeleton staff={staff}/>;
  if (!canLoad) return null;
  return (
    <main className="admin-page notification-admin">
      <div className="admin-shell">
        <header className="admin-topbar management-compact-header">
          <div><span className="admin-eyebrow">SHIVANYAMS CONTENT AUTOMATION</span><h1>Content Hub</h1><p>Review unverified official notice candidates. Reviewing does not import or publish a post.</p></div>
          <div className="admin-top-actions">
            <Link href={staff ? "/staff" : "/admin"} aria-label="Go back" title="Go back" className="admin-secondary-button management-back-button management-icon-back"><ArrowLeftIcon size={16} /><span className="management-back-full">{staff ? "Manage Site" : "Back to dashboard"}</span><span className="management-back-short">Back</span></Link>
            {staff && <button type="button" className="admin-secondary-button management-icon-refresh" onClick={()=>{setManualRefreshing(true);reload();}} disabled={manualRefreshing} aria-busy={manualRefreshing} aria-label="Refresh notifications" title="Refresh notifications"><RefreshGlyph size={16} spinning={manualRefreshing}/></button>}
          </div>
        </header>
        <section className="admin-post-panel">
          <div className={"admin-panel-heading"+(!staff?" notification-collection-heading":"")}><div><h2>{staff ? "Collection overview" : "Collection controls"}</h2><p>Collect official notice candidates only. No posts are imported or published.</p></div>{!staff && <button type="button" className="admin-secondary-button notification-collection-refresh" onClick={()=>{setManualRefreshing(true);reload();}} disabled={manualRefreshing} aria-busy={manualRefreshing} aria-label="Refresh notifications" title="Refresh notifications"><RefreshGlyph size={16} spinning={manualRefreshing}/></button>}</div>
          {control ? <>
          {!staff && <div className="notification-toolbar">
            <div className="notification-switch-group">
              <button type="button" role="switch" className="notification-switch" aria-label="Automatic notification collection" aria-checked={control.automatic_enabled} disabled={controlBusy || (!control.schedule_allowed && !control.automatic_enabled)} onClick={() => void collectionAction({ action: "set_automatic", enabled: !control.automatic_enabled })}><span aria-hidden="true" /></button>
              <div className="notification-switch-copy"><strong>Automatic collection</strong><small>{control.scheduled_enabled ? "ON — scheduled collection permitted" : "OFF — scheduled collection paused"}</small></div>
            </div>
            <button type="button" className="admin-primary-button notification-fetch" disabled={controlBusy || active} onClick={() => void collectionAction({ action: "fetch_all" })}>{active ? "Collection in progress" : "Fetch All Data"}</button>
          </div>}
          {!staff && !control.schedule_allowed && <p className="notification-hint">Automatic scheduling is blocked by the environment safety gate. Manual collection remains available.</p>}
          {controlError && <div className="admin-error" role="alert">{controlError}</div>}
          <div className="notification-summary" role="status" aria-live="polite">
            <div className="notification-summary-heading"><StatusLabel status={control.job_status} /><strong>{control.completed_sources} / {control.total_sources || inbox?.source_monitoring.sources.length || 0} sources checked</strong>{control.finished_at && <span className="notification-finished">Finished: <time dateTime={control.finished_at}>{new Date(control.finished_at).toLocaleString()}</time></span>}</div>
            {active && <progress aria-label="Collection progress" max={control.total_sources || inbox?.source_monitoring.sources.length || 1} value={control.completed_sources} />}
            {control.job_status === "queued" && <p>Waiting for the collection worker. Manual collection is available even when automatic collection is OFF.</p>}
            {control.current_source && <p>Checking: {control.current_source}</p>}
            {control.last_error && <p>{control.last_error}</p>}
            {control.reports.length > 0 && <div className="notification-metrics">
              {[
                ["New candidates", control.reports.reduce((sum, row) => sum + row.created, 0)],
                ["Existing sightings", control.reports.reduce((sum, row) => sum + row.existing, 0)],
                ["Rejected", control.reports.reduce((sum, row) => sum + row.rejected, 0)],
                ["Failed / partial sources", control.reports.filter(row => ["failed", "partial_failure"].includes(row.status)).length],
                ["Other inconclusive", control.reports.filter(row => !["failed", "partial_failure", "candidates_found"].includes(row.status)).length],
              ].map(([label, value]) => <div className="notification-metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}
            </div>}
          </div>
          </> : error ? <p className="admin-error" role="alert">{error}</p> : <HubCollectionSkeletonBody staff={staff}/>}
        </section>

        <section className="admin-post-panel notification-tab-panel">
          <div className={"notification-view-toolbar"+(tab==="inbox"?" has-filters":"")}>
            <div className="notification-view-copy">{tab==="inbox"?<div className="notification-inbox-heading-copy"><h2>Notification inbox</h2>{inbox ? <p className="notification-inbox-summary">Pending: {inbox.counts.pending} · Reviewed: {inbox.counts.reviewed} · Dismissed: {inbox.counts.dismissed} · Possible amendments: {inbox.amendment_count} · Changed titles: {inbox.changed_count}</p> : !error && <HubInboxSummarySkeleton/>}</div>:tab==="sources"?<div><h2>Source monitoring</h2>{inbox?<p>Scheduled collection {inbox.source_monitoring.scheduled_enabled ? "permitted (collection worker required)" : "disabled"}</p>:<HubInboxSummarySkeleton/>}</div>:<div><h2>Collection results</h2><p>Latest manual collection outcomes by registered source.</p></div>}</div>
            <div className="notification-tabs management-segmented-tabs" role="tablist" aria-label="Content notification views">
            {NOTIFICATION_TABS.map((item, index) => (
              <button
                key={item.id}
                id={"notification-tab-" + item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                aria-controls={"notification-panel-" + item.id}
                tabIndex={tab === item.id ? 0 : -1}
                onClick={() => setTab(item.id)}
                onKeyDown={event => {
                  const last = NOTIFICATION_TABS.length - 1;
                  const next = event.key === "ArrowRight" ? (index + 1) % NOTIFICATION_TABS.length
                    : event.key === "ArrowLeft" ? (index + last) % NOTIFICATION_TABS.length
                    : event.key === "Home" ? 0 : event.key === "End" ? last : -1;
                  if (next < 0) return;
                  event.preventDefault();
                  setTab(NOTIFICATION_TABS[next].id);
                  event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
                }}
              >
                <HubTabLabel id={item.id} label={item.label}/>
                {item.id === "inbox" && inbox && <AdminNotificationCount count={inbox.counts.pending} label="pending candidates"/>}
                {item.id === "sources" && inbox && <small>{inbox.source_monitoring.sources.length}</small>}
                {item.id === "results" && control && <small>{control.reports.length}</small>}
                {!inbox && !error && <HubCountSkeleton/>}
              </button>
            ))}
          </div>
            {tab==="inbox"&&<div className="notification-inbox-filters"><div className="notification-filter-with-icon"><HubFilterIcon kind="review"/><Select size="sm" fullWidth aria-label="Review status" value={filter} options={REVIEW_STATUS_OPTIONS} onChange={event => { setFilter(event.target.value); setPage(1); setError(""); setInboxPending(true); }}/></div><div className="notification-filter-with-icon"><HubFilterIcon kind="notice"/><Select size="sm" fullWidth aria-label="Notice type" value={kind} options={NOTICE_TYPE_OPTIONS} onChange={event => { setKind(event.target.value); setPage(1); setError(""); setInboxPending(true); }}/></div></div>}
          </div>
          <div id="notification-panel-inbox" role="tabpanel" aria-labelledby="notification-tab-inbox" hidden={tab !== "inbox"}>

          {error && <div role="alert" className="admin-error">{error}</div>}
          {inboxPending && !error && <><HubRowsSkeleton staff={staff}/><HubPaginationSkeleton/></>}
          {inbox && !inboxPending && (inbox.rows.length === 0 ? <div className="admin-empty">No notifications on this page. Use Fetch All Data to queue collection.</div> : <div className="admin-table-wrap notification-inbox-scroll" tabIndex={0} role="region" aria-label="Notification inbox table">
            <table className="admin-post-table"><thead><tr>{INBOX_COLUMNS.map(label=><th key={label}>{label}</th>)}</tr></thead>
              <tbody>{inbox.rows.map(row => <tr key={row.id}>
                <td>{row.title}{row.amendment_signals.length > 0 && <p>Possible amendment: {row.amendment_signals.join(", ")}</p>}{row.title_changed_at && <p>Previous title: {row.previous_title}</p>}</td><td><div className="notification-category-list">{[...new Set(row.possible_categories)].map(category=><StaffCategoryBadge key={category} category={category.toLowerCase().replaceAll("_"," ").replace(/\s+/g,"-")}/>)}{row.possible_categories.length===0&&<span>—</span>}</div></td>
                <td><a href={row.source_url} target="_blank" rel="noopener noreferrer">{row.source_key} ({row.document_type})</a></td>
                <td><StatusLabel status={row.status} /></td><td>{new Date(row.last_seen_at).toLocaleString()}</td>
                <td>{staff ? <div className="notification-row-actions"><a className="admin-secondary-button" href={row.source_url} target="_blank" rel="noopener noreferrer"><EyeIcon size={14}/><span>View notice</span></a></div> : <div className="notification-row-actions"><Link className="admin-secondary-button" href={"/admin/notifications/" + row.id}><FileTextIcon size={14}/><span>Review JSON</span></Link> {row.status !== "reviewed" && <button type="button" className="admin-secondary-button" disabled={busy} onClick={() => void update(row.id, "reviewed")}><CheckIcon size={14}/><span>Mark reviewed</span></button>} {row.status !== "dismissed" && <button type="button" className="admin-secondary-button" disabled={busy} onClick={() => void update(row.id, "dismissed")}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg><span>Dismiss</span></button>} {row.status !== "pending" && <button type="button" className="admin-secondary-button" disabled={busy} onClick={() => void update(row.id, "pending")}><HistoryIcon size={14}/><span>Reopen</span></button>}</div>}</td>
              </tr>)}</tbody>
            </table>
          </div>)}
          {inbox && !inboxPending && <TablePagination page={page} total={inbox.total} pageSize={inbox.page_size} noun="notifications" onSize={size=>{setPageSize(size);setPage(1);setError("");setInboxPending(true);}} onPage={next => { setPage(next); setError(""); setInboxPending(true); }} />}
          </div>
          <div id="notification-panel-sources" role="tabpanel" aria-labelledby="notification-tab-sources" hidden={tab !== "sources"}>
            {inbox && <><div className="admin-table-wrap notification-source-scroll" tabIndex={0} role="region" aria-label="Source monitoring"><table className="admin-post-table notification-source-table"><thead><tr><th>Source</th><th>Interval</th><th>Last outcome</th><th>Last successful check</th><th>Next due</th><th>Failures</th></tr></thead><tbody>{sourceRows.map(source => <tr key={source.source_key}><td>{source.name}</td><td>{source.interval_minutes} min</td><td><StatusLabel status={source.status} /></td><td>{source.last_success_at ? new Date(source.last_success_at).toLocaleString() : "—"}</td><td>{source.next_due_at ? new Date(source.next_due_at).toLocaleString() : "—"}</td><td>{source.consecutive_failures}</td></tr>)}</tbody></table></div><TablePagination page={currentSourcePage} total={sources.length} noun="sources" pageSize={sourceSize} onSize={size=>{setSourceSize(size);setSourcePage(1);}} onPage={setSourcePage} /></>}
            {!inbox && (error ? <div role="alert" className="admin-error">{error}</div> : <><HubRowsSkeleton tab="sources"/><HubPaginationSkeleton/></>)}
          </div>
          <div id="notification-panel-results" role="tabpanel" aria-labelledby="notification-tab-results" hidden={tab !== "results"}>
            
            {control && control.reports.length > 0 && <><div className="admin-table-wrap notification-source-scroll" tabIndex={0} role="region" aria-label="Collection results"><table className="admin-post-table notification-source-table"><thead><tr><th>Source</th><th>Outcome</th><th>Pages</th><th>New</th><th>Existing sightings</th><th>Rejected</th><th>Diagnostic</th></tr></thead><tbody>{resultRows.map(row => <tr key={row.source}><td>{row.source}</td><td><StatusLabel status={row.status} /></td><td>{row.pages}</td><td>{row.created}</td><td>{row.existing}</td><td>{row.rejected}</td><td className="notification-diagnostic">{row.error || row.diagnostic || "—"}</td></tr>)}</tbody></table></div><TablePagination page={currentResultPage} total={reports.length} noun="results" pageSize={resultSize} onSize={size=>{setResultSize(size);setResultPage(1);}} onPage={setResultPage} /></>}
            {control && control.reports.length === 0 && <div className="admin-empty">{active ? "Collection is in progress. Source results will appear here." : "No collection results yet. Use Fetch All Data to start."}</div>}
            {!control && (error ? <div role="alert" className="admin-error">{error}</div> : <><HubRowsSkeleton tab="results"/><HubPaginationSkeleton/></>)}
          </div>
        </section>
      </div>
    </main>
  );
}

