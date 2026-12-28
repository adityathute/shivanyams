/* File Location: shivanyams/src/app/admin/comments/page.tsx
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
import { ManagementPageSkeleton, ManagementRowsSkeleton, ManagementBone } from "@/components/admin/ManagementPageSkeleton";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";

import { AdminLoadingSkeleton } from "../../../components/admin/AdminLoadingSkeleton";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatedNumber } from "../../../components/admin/AnimatedNumber";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, Avatar, ConfirmDialog, CloseIcon, AlertCircleIcon as DislikeIcon, IconButton, FavoriteIcon as LikeIcon, MessagesIcon, Select } from "shivanya-ui";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { AdminNotificationCount, useAdminNotificationCounts } from "../../../components/admin/AdminNotificationCount";
import { adminFetch, formatCompactNumber } from "../admin-utils";
import "./../../../styles/legacy/app/admin/admin.css";
import "./../../../styles/legacy/app/admin/comments/comments.css";

type CommentRow = {
  id: number; post: number; post_title: string; parent: number | null;
  user_auth_id: string; author_name: string; author_avatar: string; content: string;
  status: string; is_admin_reply: boolean; likes_count: number; dislikes_count: number; created_at: string;
};
type SortKey = "id" | "content" | "author" | "post" | "type" | "status" | "date";
type SortDirection = "asc" | "desc";


export default function AdminCommentsPage({ staff = false }: { staff?: boolean }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const isAdmin = staff ? !!user : user?.roles?.includes("admin") === true;
  const endpoint = `${API_URL}/${staff ? "staff" : "admin"}/comments/`;
  const [readOnly, setReadOnly] = useState(staff);
  const notificationCounts=useAdminNotificationCounts(isAdmin&&user?.id!=null?String(user.id):null, staff ? "staff" : "admin");
  const [allComments, setAllComments] = useState<CommentRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  useEffect(()=>{const timer=window.setTimeout(()=>{if(new URLSearchParams(window.location.search).get("status")==="pending")setStatusFilter("pending");},0);return()=>window.clearTimeout(timer);},[]);
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [sortKey] = useState<SortKey>("date");
  const [sortDirection] = useState<SortDirection>("desc");
  const [loadingRows, setLoadingRows] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [replyTarget, setReplyTarget] = useState<CommentRow | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [pendingAction, setPendingAction] = useState<{ comment: CommentRow; status: "approved" | "rejected" } | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [animationKey, setAnimationKey] = useState(0);

  const totalComments = allComments.filter((row) => row.parent === null).length;
  const totalReplies = allComments.filter((row) => row.parent !== null).length;
  const postsWithComments = new Set(allComments.filter((row) => row.parent === null).map((row) => row.post)).size;
  const postsWithReplies = new Set(allComments.filter((row) => row.parent !== null).map((row) => row.post)).size;

  const filteredComments = useMemo(() => {
    const query = search.trim().toLowerCase();
    const rows = allComments.filter((comment) => {
      const isReply = comment.parent !== null;
      const matchesStatus = statusFilter === "all" || String(comment.status || "").trim().toLowerCase() === statusFilter;
      const matchesType = typeFilter === "all" || (typeFilter === "replies" ? isReply : !isReply);
      const matchesSearch = !query || [
        comment.content, comment.post_title, comment.author_name, comment.user_auth_id,
        comment.status, String(comment.id), String(comment.post), String(comment.parent ?? ""),
        isReply ? "reply" : "comment",
      ].some((value) => String(value ?? "").toLowerCase().includes(query));
      return matchesStatus && matchesType && matchesSearch;
    });
    const value = (row: CommentRow) => ({
      id: row.id, content: row.content, author: row.author_name || row.user_auth_id,
      post: row.post_title || String(row.post), type: row.parent === null ? "Comment" : "Reply",
      status: row.status, date: new Date(row.created_at).getTime() || 0,
    })[sortKey];
    return rows.sort((a, b) => {
      const av = value(a), bv = value(b);
      const comparison = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: "base" });
      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [allComments, search, statusFilter, typeFilter, sortKey, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(filteredComments.length / pageSize));
  const visibleComments = filteredComments.slice((page - 1) * pageSize, page * pageSize);

  const loadCommentsData = useCallback(async () => {
    try {
      const response = await adminFetch(staff ? endpoint : endpoint + "?status=all", { cache: "no-store" });
      if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(body.detail || "Unable to load comments."); }
      const payload = await response.json();
      setAllComments(Array.isArray(payload) ? payload : Array.isArray(payload.rows) ? payload.rows : []);
      setReadOnly(staff && payload.read_only !== false);
      setAnimationKey((value) => value + 1);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to load comments."); }
    finally { setLoadingRows(false); }
  }, [endpoint, staff]);

  useEffect(() => { if (!loading && !isAdmin) router.replace("/"); }, [loading, isAdmin, router]);
  const loadComments = async () => {
    setLoadingRows(true);
    setError("");
    await loadCommentsData();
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
      if (active) void loadCommentsData();
    });
    return () => { active = false; };
  }, [isAdmin, loadCommentsData]);
  if (page > pageCount) {
    setPage(pageCount);
  }

  async function updateStatus(comment: CommentRow, status: "approved" | "rejected" | "hidden"): Promise<boolean> {
    setBusyId(comment.id);
    try {
      const response = await adminFetch(endpoint, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: comment.id, status }) });
      if (!response.ok) throw new Error("Unable to update comment status.");
      await loadComments();
      return true;
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update comment."); return false; }
    finally { setBusyId(null); }
  }

  async function sendAdminReply() {
    if (!replyTarget || !replyDraft.trim()) return;
    setBusyId(replyTarget.id);
    try {
      const response = await adminFetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ post: replyTarget.post, parent: replyTarget.id, content: replyDraft.trim() }) });
      if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(body.detail || "Unable to send admin reply."); }
      setReplyDraft(""); setReplyTarget(null); await loadComments();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to send reply."); }
    finally { setBusyId(null); }
  }

  if (loading) return staff ? <AdminLoadingSkeleton fullPage /> : <ManagementPageSkeleton kind="comments" />;
  if (!isAdmin) return null;
  return (
    <main className="admin-page admin-comments-page">
      <div className="admin-shell">
        <header className="admin-topbar management-compact-header">
          <div><span className="admin-eyebrow">SHIVANYAMS COMMUNITY</span><h1>Comments & Replies</h1><p>Review community discussions and reply to community members.</p></div>
          <div className="admin-top-actions admin-comments-header-actions">
            <button type="button" className="admin-secondary-button" onClick={()=>{setStatusFilter("pending");setPage(1);}}>Pending moderation <AdminNotificationCount count={loadingRows ? notificationCounts.comments : allComments.filter(row => row.status === "pending").length} label="pending items"/></button><Link href={staff ? "/staff" : "/admin"} aria-label="Go back" title="Go back" className="admin-secondary-button management-back-button management-icon-back"><ArrowLeftIcon size={16} /><span className="management-back-full">{staff ? "Manage Site" : "Back to dashboard"}</span><span className="management-back-short">Back</span></Link>
            <button type="button" className="admin-secondary-button management-icon-refresh" onClick={() => void loadComments()} disabled={loadingRows} aria-label="Refresh comments and replies"><RefreshGlyph size={16} spinning={loadingRows}/><span>Refresh</span></button>
          </div>
        </header>
        <section className="admin-post-panel admin-comments-panel">
          <div className="admin-panel-heading admin-comments-panel-heading">
            <div><h2><MessagesIcon size={18} /> Community Discussions</h2><p>Monitor community conversations and manage member comments and replies.</p></div>
            <div className="admin-comments-totals" aria-label={`${totalComments} comments across ${postsWithComments} posts and ${totalReplies} replies across ${postsWithReplies} posts`}>
              <div className="admin-comments-total"><strong>{!staff && loadingRows ? <ManagementBone width="3ch" height="18px"/> : <><AnimatedNumber value={totalComments} replayKey={animationKey} /></>}</strong><span>Total comments</span><small><AnimatedNumber value={postsWithComments} replayKey={animationKey} /> posts</small></div>
              <div className="admin-comments-total"><strong>{!staff && loadingRows ? <ManagementBone width="3ch" height="18px"/> : <><AnimatedNumber value={totalReplies} replayKey={animationKey} /></>}</strong><span>Total replies</span><small><AnimatedNumber value={postsWithReplies} replayKey={animationKey} /> posts</small></div>
            </div>
          </div>
          <div className="admin-filters admin-comments-filters">
            <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search comment, reply, user ID or post..." aria-label="Search comments and replies" />
            <Select size="sm" fullWidth value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} aria-label="Filter status" options={[{ value: "all", label: "All statuses" }, { value: "approved", label: "Approved" }, { value: "pending", label: "Pending" }, { value: "hidden", label: "Hidden" }, { value: "rejected", label: "Rejected" }]} />
            <Select size="sm" fullWidth value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value); setPage(1); }} aria-label="Filter type" options={[{ value: "all", label: "All types" }, { value: "comments", label: "Comments only" }, { value: "replies", label: "Replies only" }]} />
          </div>
          {error ? <div className="admin-error" role="alert">{error}</div> : null}
          {loadingRows ? (staff ? <AdminLoadingSkeleton /> : <ManagementRowsSkeleton kind="comments" />) : filteredComments.length === 0 ? <div className="admin-empty">No comments or replies match these filters.</div> : (
            <div className="admin-table-wrap admin-comments-table-wrap">
              <table className="admin-post-table admin-comments-table">
                <thead><tr><th>Type</th><th>Content</th><th>Author</th><th>Post</th><th>Status</th><th>Date</th><th>Reactions</th>{!readOnly && <th>Actions</th>}</tr></thead>
                <tbody>{visibleComments.map((comment, index) => (
                  <tr key={`${comment.parent === null ? "comment" : "reply"}-${comment.id}-${index}`}>
                    <td><span className={`admin-comments-type ${comment.parent === null ? "is-comment" : "is-reply"}`}>{comment.parent === null ? "Comment" : "Reply"}</span></td>
                    <td className="admin-comments-content"><span title={comment.content || "No content available."}>{comment.content || "No content available."}</span></td>
                    <td><div className="admin-comments-author"><Avatar size="sm" name={comment.author_name || (comment.is_admin_reply ? "SHIVANYAMS Admin" : "Member")} src={comment.author_avatar?.trim() || undefined} /><span>{comment.author_name || (comment.is_admin_reply ? "SHIVANYAMS Admin" : `User ${comment.user_auth_id}`)}</span></div></td>
                    <td className="admin-comments-post"><span title={comment.post_title || `Post #${comment.post}`}>{comment.post_title || `Post #${comment.post}`}</span></td>
                    <td><span className={`admin-status admin-comments-status status-${String(comment.status || "pending").trim().toLowerCase()}`}>{String(comment.status || "pending").trim().toLowerCase().replace(/^./, (character) => character.toUpperCase())}</span></td>
                    <td className="admin-comments-date">{new Date(comment.created_at).toLocaleString()}</td>
                    <td className="admin-comments-reactions"><span><LikeIcon size={13} /> {formatCompactNumber(comment.likes_count)}</span><span><DislikeIcon size={13} /> {formatCompactNumber(comment.dislikes_count)}</span></td>
                    {!readOnly && <td><div className="admin-comments-actions">
                      {comment.status !== "approved" ? <button type="button" className="approve" disabled={busyId === comment.id} onClick={() => setPendingAction({ comment, status: "approved" })}>Approve</button> : null}
                      {comment.status !== "hidden" ? <button type="button" disabled={busyId === comment.id} onClick={() => void updateStatus(comment, "hidden")}>Hide</button> : null}
                      {comment.status !== "rejected" ? <button type="button" className="danger" disabled={busyId === comment.id} onClick={() => setPendingAction({ comment, status: "rejected" })}>Reject</button> : null}
                      {comment.parent === null && (!staff || comment.status === "approved") ? <button type="button" className="reply" onClick={() => { setReplyTarget(comment); setReplyDraft(""); }}>Reply</button> : null}
                    </div></td>}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          <div className="admin-table-footer"><span>Showing {filteredComments.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filteredComments.length)} of {formatCompactNumber(filteredComments.length)} discussions</span>
            <div className="admin-pagination"><select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} aria-label="Rows per page"><option value={10}>10 rows</option><option value={15}>15 rows</option><option value={25}>25 rows</option><option value={50}>50 rows</option></select><button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span>Page {page} of {pageCount}</span><button type="button" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}>Next</button></div>
          </div>
        </section>
      </div>
      {replyTarget ? (
        <div className="admin-comments-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && busyId !== replyTarget.id) setReplyTarget(null); }}>
          <section className="admin-comments-reply-modal" role="dialog" aria-modal="true" aria-labelledby="admin-comments-reply-title">
            <div className="admin-comments-reply-modal-head"><div><span className="admin-eyebrow">SHIVANYAMS COMMUNITY</span><h2 id="admin-comments-reply-title">Reply to comment</h2><p>{staff ? "Respond as a staff member." : "Respond officially as SHIVANYAMS."}</p></div><IconButton type="button" size="lg" variant="ghost" iconRotateOnHover className="admin-comments-reply-close portal-modal-close" onClick={() => setReplyTarget(null)} disabled={busyId === replyTarget.id} aria-label="Close reply dialog" title="Close reply"><CloseIcon /></IconButton></div>
            <div className="admin-comments-reply-context"><strong>{replyTarget.author_name || "Community member"}</strong><p>{replyTarget.content}</p></div>
            <label className="admin-comments-reply-label" htmlFor="admin-comments-reply-input">Your reply</label>
            <textarea id="admin-comments-reply-input" value={replyDraft} onChange={(event) => setReplyDraft(event.target.value)} rows={5} maxLength={staff ? 2000 : 10000} placeholder="Write an official reply..." autoFocus />
            <div className="admin-comments-reply-modal-actions"><button type="button" className="cancel" onClick={() => setReplyTarget(null)} disabled={busyId === replyTarget.id}>Cancel</button><button type="button" className="send" disabled={!replyDraft.trim() || busyId === replyTarget.id} onClick={() => void sendAdminReply()}>{busyId === replyTarget.id ? "Sending..." : "Send reply"}</button></div>
          </section>
        </div>
      ) : null}
      <ConfirmDialog
        open={pendingAction !== null}
        title={pendingAction?.status === "approved" ? "Approve this comment?" : "Reject this comment?"}
        message={pendingAction?.status === "approved" ? "This comment will be approved and visible to the community." : "This comment will be rejected and will not be visible to the community."}
        confirmText={pendingAction?.status === "approved" ? "Approve comment" : "Reject comment"}
        cancelText="Cancel"
        variant={pendingAction?.status === "rejected" ? "danger" : "warning"}
        loading={pendingAction !== null && busyId === pendingAction.comment.id}
        onCancel={() => { if (busyId === null) setPendingAction(null); }}
        onConfirm={async () => {
          if (!pendingAction) return;
          const succeeded = await updateStatus(pendingAction.comment, pendingAction.status);
          if (succeeded) setPendingAction(null);
        }}
      />
      <footer className="admin-footer">SHIVANYAMS · Comments & Replies</footer>
    </main>
  );
}
