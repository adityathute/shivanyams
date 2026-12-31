/* File Location: shivanyams/src/app/admin/reports/page.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: a3865b24dcae82706936f874712c6b5d0e0f2fbb
 * Both repositories are read-only references.
 */
// Cleanup Status: Cleanup Pending

// Cleanup Information: Legacy admin CSS remains; identical counter now uses shared app-local AnimatedNumber. No rendered UI or CSS changes; runtime verification pending.

"use client";
import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { ManagementPageSkeleton, CommunityRowsSkeleton, ContactPaginationSkeleton, ManagementBone } from "@/components/admin/ManagementPageSkeleton";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";


import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatedNumber } from "../../../components/admin/AnimatedNumber";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, Avatar, ConfirmDialog, ReportIcon, Select } from "shivanya-ui";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { AdminNotificationCount, useAdminNotificationCounts } from "../../../components/admin/AdminNotificationCount";
import { adminFetch } from "../admin-utils";
import "./../../../styles/legacy/app/admin/admin.css";
import "./../../../styles/legacy/app/admin/reports/reports.css";

type Report = { id: number; reporter_auth_id: string; reporter_name?: string; reporter_avatar?: string; reason: string; details: string; status: string; created_at: string; report_type?: "post" | "comment" | "reply"; target_id?: number; target_title?: string; target_content?: string; };
type CommentWithReports = { id: number; post: number; post_title: string; parent: number | null; author_name: string; content: string; reports?: Report[]; };
type ReportRow = Report & { comment_id: number | null; post_id: number; post_title: string; parent: number | null; author_name: string; content: string; };
type SortKey = "id" | "reason" | "content" | "reporter" | "status" | "date";
type SortDirection = "asc" | "desc";


export default function AdminReportsPage({ staff = false }: { staff?: boolean }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const isAdmin = staff ? !!user : user?.roles?.includes("admin") === true;
  const endpoint = `${API_URL}/${staff ? "staff/reports" : "admin/comments"}/`;
  const [readOnly, setReadOnly] = useState(staff);
  const notificationCounts=useAdminNotificationCounts(isAdmin&&user?.id!=null?String(user.id):null, staff ? "staff" : "admin");
  const [comments, setComments] = useState<CommentWithReports[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  useEffect(()=>{const timer=window.setTimeout(()=>{if(new URLSearchParams(window.location.search).get("status")==="open")setStatusFilter("open");},0);return()=>window.clearTimeout(timer);},[]);
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [sortKey] = useState<SortKey>("date");
  const [sortDirection] = useState<SortDirection>("desc");
  const [loadingRows, setLoadingRows] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pendingAction, setPendingAction] = useState<{ reportId: number; type: "post" | "comment" | "reply"; status: "reviewed" | "dismissed" } | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [animationKey, setAnimationKey] = useState(0);

  const loadReportsData = useCallback(async () => {
    try {
      const response = await adminFetch(staff ? endpoint : endpoint + "?status=all&include_post_reports=true", { cache: "no-store" });
      if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(body.detail || "Unable to load reports."); }
      const payload = await response.json(); setComments(Array.isArray(payload) ? payload : Array.isArray(payload.rows) ? payload.rows : []); setReadOnly(staff && payload.read_only !== false); setAnimationKey((value) => value + 1);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to load reports."); }
    finally { setLoadingRows(false); }
  }, [endpoint, staff]);

  useEffect(() => { if (!loading && !isAdmin) router.replace("/"); }, [loading, isAdmin, router]);
  const loadReports = async () => {
    setLoadingRows(true);
    setError("");
    await loadReportsData();
  };

  const [previousLoad, setPreviousLoad] = useState(() => [isAdmin] as const);
  if (previousLoad[0] !== isAdmin) {
    setPreviousLoad([isAdmin]);
    if (isAdmin) {
      setLoadingRows(true);
      setError("");
    }
  }
  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    queueMicrotask(() => {
      if (active) void loadReportsData();
    });
    return () => { active = false; };
  }, [isAdmin, loadReportsData]);

  const reports = useMemo<ReportRow[]>(() => comments.flatMap((comment) => (comment.reports || []).map((report) => ({
    ...report,
    comment_id: report.report_type === "post" ? null : comment.id,
    post_id: comment.post,
    post_title: comment.post_title,
    parent: comment.parent,
    author_name: comment.author_name,
    content: report.target_content ?? comment.content,
    report_type: report.report_type ?? (comment.parent === null ? "comment" : "reply"),
    target_id: report.target_id ?? comment.id,
    target_title: report.target_title ?? comment.post_title,
  }))), [comments]);

  const filteredReports = useMemo(() => {
    const query = search.trim().toLowerCase();
    const rows = reports.filter((report) => {
      const isReply = report.report_type === "reply";
      const matchesStatus = statusFilter === "all" || String(report.status || "").trim().toLowerCase() === statusFilter;
      const matchesType = typeFilter === "all" || (typeFilter === "posts" ? report.report_type === "post" : typeFilter === "replies" ? isReply : report.report_type === "comment");
      const matchesSearch = !query || [report.reason, report.details, report.reporter_name, report.reporter_auth_id, report.post_title, report.author_name, report.content, report.status, String(report.id), String(report.comment_id), String(report.post_id), report.report_type || (isReply ? "reply" : "comment")].some((value) => String(value ?? "").trim().toLowerCase().includes(query));
      return matchesStatus && matchesType && matchesSearch;
    });
    const value = (row: ReportRow) => ({ id: row.id, reason: row.reason || "", content: row.content || "", reporter: row.reporter_auth_id || "", status: row.status || "", date: new Date(row.created_at).getTime() || 0 })[sortKey];
    return rows.sort((a, b) => {
      const av = value(a), bv = value(b);
      const comparison = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: "base" });
      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [reports, search, statusFilter, typeFilter, sortKey, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(filteredReports.length / pageSize));
  const visibleReports = filteredReports.slice((page - 1) * pageSize, page * pageSize);
  const postsWithReports = new Set(reports.map((report) => report.post_id)).size;
  const reportedComments = reports.filter((report) => report.report_type === "comment").length;
  const reportedReplies = reports.filter((report) => report.report_type === "reply").length;

  if (page > pageCount) {
    setPage(pageCount);
  }
  async function updateReportStatus(reportId: number, reportStatus: "reviewed" | "dismissed", reportType: "post" | "comment" | "reply"): Promise<boolean> {
    setBusyId(reportId);
    try {
      const response = await adminFetch(endpoint, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ [reportType === "post" ? "post_report_id" : "report_id"]: reportId, report_status: reportStatus }) });
      if (!response.ok) throw new Error("Unable to update report.");
      await loadReports();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update report.");
      return false;
    } finally { setBusyId(null); }
  }

  if (loading) return <ManagementPageSkeleton kind="reports" staff={staff}/>;
  if (!isAdmin) return null;
  return (
    <main className="admin-page admin-reports-page">
      <div className="admin-shell">
        <header className="admin-topbar management-compact-header">
          <div><span className="admin-eyebrow">SHIVANYAMS COMMUNITY</span><h1>Reports</h1><p>Review and manage reports submitted against posts, comments, and replies.</p></div>
          <div className="admin-top-actions admin-reports-header-actions">
            <Link href={staff ? "/staff" : "/admin"} aria-label="Go back" title="Go back" className="admin-secondary-button management-back-button management-icon-back"><ArrowLeftIcon size={16} /><span className="management-back-full">{staff ? "Manage Site" : "Back to dashboard"}</span><span className="management-back-short">Back</span></Link>
            
          </div>
        </header>
        <section className="admin-post-panel admin-reports-panel">
          <div className="admin-panel-heading admin-reports-panel-heading">
            <div><h2><ReportIcon size={18} /> Report activity <AdminNotificationCount count={loadingRows ? notificationCounts.reports : reports.filter(row => row.status === "open").length} label="pending items"/></h2><p>Review report reasons, related discussions, and take action on open reports.</p></div>
            <div className="admin-reports-totals" aria-label={`${reports.length} reports across ${postsWithReports} posts, including ${reportedComments} comments and ${reportedReplies} replies`}>
              <div className="admin-reports-total"><strong>{!staff && loadingRows ? <ManagementBone width="3ch" height="18px"/> : <><AnimatedNumber value={reports.length} replayKey={animationKey} /></>}</strong><span><span className="community-label-full">Total reports</span><span className="community-label-short">Total</span></span></div>
              <div className="admin-reports-total"><strong>{!staff && loadingRows ? <ManagementBone width="3ch" height="18px"/> : <><AnimatedNumber value={postsWithReports} replayKey={animationKey} /></>}</strong><span><span className="community-label-full">Posts reported</span><span className="community-label-short">Posts</span></span></div>
              <div className="admin-reports-total"><strong>{!staff && loadingRows ? <ManagementBone width="3ch" height="18px"/> : <><AnimatedNumber value={reportedComments} replayKey={animationKey} /></>}</strong><span><span className="community-label-full">Comments reported</span><span className="community-label-short">Comments</span></span></div>
              <div className="admin-reports-total"><strong>{!staff && loadingRows ? <ManagementBone width="3ch" height="18px"/> : <><AnimatedNumber value={reportedReplies} replayKey={animationKey} /></>}</strong><span><span className="community-label-full">Replies reported</span><span className="community-label-short">Replies</span></span></div>
            <button type="button" className="admin-secondary-button community-panel-refresh" onClick={() => void loadReports()} disabled={loadingRows} aria-label="Refresh reports"><RefreshGlyph size={16} spinning={loadingRows}/></button></div>
          </div>
          <div className="admin-filters admin-reports-filters">
            <ManagementSearch type="search" value={search} onValueChange={value=> { setSearch(value); setPage(1); }} placeholder="Search report, reason, user or post..." aria-label="Search reports" />
            <Select size="sm" fullWidth value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} aria-label="Filter status" options={[{ value: "all", label: "All statuses" }, { value: "open", label: "Open" }, { value: "reviewed", label: "Reviewed" }, { value: "dismissed", label: "Dismissed" }]} />
            <Select size="sm" fullWidth value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value); setPage(1); }} aria-label="Filter reported content type" options={[{ value: "all", label: "All types" }, { value: "posts", label: "Posts only" }, { value: "comments", label: "Comments only" }, { value: "replies", label: "Replies only" }]} />
          </div>
          {error ? <div className="admin-error" role="alert">{error}</div> : null}
          {loadingRows ? <CommunityRowsSkeleton kind="reports" count={visibleReports.length||pageSize} readOnly={readOnly}/> : filteredReports.length === 0 ? <div className="admin-empty">No reports match these filters.</div> : (
            <div className="admin-table-wrap admin-reports-table-wrap">
              <table className="admin-post-table admin-reports-table">
                <thead><tr><th>ID</th><th>Reason</th><th>Reported item</th><th>Reported content</th><th>User</th><th>Status</th><th>Date</th>{!readOnly && <th>Actions</th>}</tr></thead>
                <tbody>{visibleReports.map((report) => (
                  <tr key={`${report.report_type || "comment"}-${report.id}`}>
                    <td className="admin-reports-id">#{report.id}</td>
                    <td><strong className="admin-reports-reason">{report.reason ? report.reason.charAt(0).toUpperCase() + report.reason.slice(1) : "Community report"}</strong><small className="admin-reports-related">{report.report_type === "post" ? "Post report" : report.report_type === "reply" ? "Reply report" : "Comment report"}</small>{report.details ? <p className="admin-reports-details">{report.details}</p> : null}</td>
                    <td className="admin-reports-target"><strong>{report.report_type === "post" ? "Post" : report.report_type === "reply" ? "Reply" : "Comment"}</strong><span>{report.target_title || report.post_title || "Untitled post"}</span></td><td className="admin-reports-content"><span title={report.content || "No content available."}>{report.content || "No content available."}</span></td>
                    <td><div className="admin-reports-user"><Avatar size="sm" name={report.reporter_name || "Unknown user"} src={report.reporter_avatar?.trim() || undefined} /><span>{report.reporter_name || "Unknown user"}</span></div></td>
                    <td><span className={`admin-status status-${report.status}`}>{report.status}</span></td>
                    <td className="admin-reports-date">{new Date(report.created_at).toLocaleString()}</td>
                    {!readOnly && <td>{report.status === "open" ? <div className="admin-reports-actions"><button type="button" disabled={busyId === report.id} onClick={() => setPendingAction({ reportId: report.id, type: report.report_type || "comment", status: "reviewed" })}>Review</button><button type="button" className="danger" disabled={busyId === report.id} onClick={() => setPendingAction({ reportId: report.id, type: report.report_type || "comment", status: "dismissed" })}>Dismiss</button></div> : <span className="admin-reports-complete">—</span>}</td>}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          {loadingRows?<ContactPaginationSkeleton pageSize={pageSize}/>:<div className="admin-table-footer"><span>{filteredReports.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filteredReports.length)} of {filteredReports.length} results</span>
            <div className="admin-pagination"><ManagementPageSize value={pageSize} options={[10,15,25,50]} onChange={size=>{setPageSize(size);setPage(1);}}/><ManagementPaginationNav page={page} pages={pageCount} onPage={setPage}/></div>
          </div>}
        </section>
      </div>
      <ConfirmDialog
        open={pendingAction !== null}
        title={pendingAction?.status === "reviewed" ? "Mark report as reviewed?" : "Dismiss this report?"}
        message={pendingAction?.status === "reviewed" ? "Confirm that you have reviewed this report. Its status will be updated." : "Are you sure you want to dismiss this report? Its status will be updated to dismissed."}
        confirmText={pendingAction?.status === "reviewed" ? "Mark as reviewed" : "Dismiss report"}
        cancelText="Cancel"
        variant={pendingAction?.status === "dismissed" ? "danger" : "warning"}
        loading={pendingAction !== null && busyId === pendingAction.reportId}
        onCancel={() => { if (busyId === null) setPendingAction(null); }}
        onConfirm={async () => {
          if (!pendingAction) return;
          const succeeded = await updateReportStatus(pendingAction.reportId, pendingAction.status, pendingAction.type);
          if (succeeded) setPendingAction(null);
        }}
      />
      <footer className="admin-footer">SHIVANYAMS · Community Reports</footer>
    </main>
  );
}
