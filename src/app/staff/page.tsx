"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, FolderOpenIcon, PlusIcon, RefreshIcon, SearchIcon, UploadIcon } from "shivanya-ui";
import { AdminLoadingSkeleton } from "../../components/admin/AdminLoadingSkeleton";
import StaffWelcome from "../../components/staff/StaffWelcome";
import { API_URL } from "../../components/portal/category/CategoryGrid";
import { adminFetch } from "../admin/admin-utils";
import "../../styles/legacy/app/admin/admin.css";
import "../../styles/legacy/app/staff/staff-dashboard.css";

type PostRow = { id: number; title_en: string; slug: string; category__slug: string; status: string; is_active: boolean; updated_at: string };
type Dashboard = { display_name: string; welcome_pending: boolean; configured_permissions: string[]; categories: string[]; feature_access_enabled: false; submission_workflow_enabled: boolean; counts: Record<string, number>; submission_counts: Record<string, number>; total: number; page: number; page_size: number; rows: PostRow[] };
type Result = { key: string; data: Dashboard | null; denied: boolean; error: string };

const STATUS_OPTIONS = ["all", "draft", "pending_review", "changes_requested", "approved", "published", "rejected", "archived"];
function label(value: string) {
  if (value === "pending_review") return "Under review";
  return value.replaceAll("_", " ").replaceAll("-", " ").replace(/\b\w/g, letter => letter.toUpperCase());
}

export default function StaffDashboardPage() {
  const { user, loading, isAuthenticated } = useAuth();
  const identity = !loading && isAuthenticated && user?.id != null ? String(user.id) : null;
  if (loading) return <AdminLoadingSkeleton fullPage />;
  if (!identity) return <main className="admin-page staff-workspace"><div className="admin-shell"><section className="admin-post-panel staff-workspace-message"><h1>Staff Dashboard</h1><p>Sign in with your authorized Shivanya Auth account to continue.</p><Link href="/" className="admin-secondary-button">Back to website</Link></section></div></main>;
  return <Workspace key={identity} accountId={identity} />;
}

function Workspace({ accountId }: { accountId: string }) {
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [result, setResult] = useState<Result | null>(null);
  const [welcomeCompleted, setWelcomeCompleted] = useState(false);
  const query = new URLSearchParams({ page: String(page), q: submittedSearch, category, status }).toString();
  const key = accountId + ":" + query + ":" + revision;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await adminFetch(API_URL + "/staff/dashboard/?" + query, { signal: controller.signal, cache: "no-store" });
        if (controller.signal.aborted) return;
        if (response.status === 401 || response.status === 403) {
          setResult({ key, data: null, denied: true, error: "" });
          return;
        }
        if (!response.ok) throw new Error("Unable to load your workspace (" + response.status + ").");
        const data: Dashboard = await response.json();
        if (!controller.signal.aborted) setResult({ key, data, denied: false, error: "" });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ key, data: null, denied: false, error: error instanceof Error ? error.message : "Unable to load your workspace." });
      }
    }
    void load();
    return () => controller.abort();
  }, [query, key]);

  useEffect(() => {
    const refresh = () => setRevision(value => value + 1);
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, []);

  const current = result?.key === key ? result : null;
  const data = current?.data;
  const last = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;
  const metrics = [["Total submissions", "total"], ["Drafts", "draft"], ["Under review", "pending_review"], ["Approved", "approved"], ["Changes requested", "changes_requested"], ["Published submissions", "published"]];
  const reset = () => { setSearch(""); setSubmittedSearch(""); setCategory("all"); setStatus("all"); setPage(1); setRevision(value => value + 1); };
  return <main className="admin-page staff-workspace">
    <div className="admin-shell">
      <header className="admin-topbar">
        <div><span className="admin-eyebrow">SHIVANYAMS STAFF PORTAL</span><h1>Staff Dashboard</h1><p>{data?.display_name ? "Welcome, " + data.display_name : "Your assigned workspace."}</p></div>
        <div className="admin-top-actions staff-workspace-actions">
          <Link href="/" className="admin-secondary-button"><ArrowLeftIcon size={16} /> Website</Link>
          <button type="button" className="admin-secondary-button" onClick={() => setRevision(value => value + 1)}><RefreshIcon size={16} /> Refresh</button>
        </div>
      </header>
      {!current ? <AdminLoadingSkeleton /> : current.denied ?
        <section className="admin-post-panel staff-workspace-message"><h2>Staff access unavailable</h2><p>Your account does not have an active, verified staff configuration. Contact your administrator if you need access.</p></section> : current.error ?
        <div className="admin-error" role="alert">{current.error} <button type="button" className="admin-secondary-button" onClick={reset}>Reset and retry</button></div> : data && <>
          <div className="staff-workspace-action-grid">
            {data.submission_workflow_enabled && data.configured_permissions.includes("posts.create") && <Link href="/staff/submissions?new=1" className="admin-primary-button"><PlusIcon size={16} /> Add New Post</Link>}
            {data.submission_workflow_enabled && data.configured_permissions.includes("posts.import") && <Link href="/staff/submissions?import=1" className="admin-secondary-button"><UploadIcon size={16} /> Import Post</Link>}
            {(data.configured_permissions.includes("posts.edit_own") || data.configured_permissions.includes("posts.edit_others")) && <Link href="/staff/revisions" className="admin-secondary-button"><FolderOpenIcon size={16} /> Propose Revision</Link>}
          </div>
          <p className="staff-workspace-note">All new content and revisions are private submissions. Only administrators can approve and publish. <Link href="/staff/submissions">My submissions and review feedback</Link> · <Link href="/staff/statistics">My Statistics</Link></p>
          <section className="staff-workspace-metrics" aria-label="My submission statistics">
            {metrics.map(([name, value]) => <div key={value}><span>{name}</span><strong>{value === "total" ? Object.values(data.submission_counts).reduce((sum, count) => sum + count, 0) : data.submission_counts[value] ?? 0}</strong></div>)}
          </section>
          <section className="admin-post-panel staff-workspace-posts">
            <div className="admin-panel-heading"><div><h2>My Posts</h2><p>Original posts in your currently allowed categories.</p></div><strong>{data.total} matching</strong></div>
            <div className="staff-workspace-filters">
              <form className="portal-topbar-search staff-workspace-search" role="search" onSubmit={event => { event.preventDefault(); setSubmittedSearch(search.trim()); setPage(1); }}>
                <SearchIcon size={17} aria-hidden="true" /><input value={search} onChange={event => setSearch(event.target.value)} maxLength={200} placeholder="Search my posts..." aria-label="Search my posts" /><button type="submit">Search</button>
              </form>
              <select aria-label="Filter by category" value={category} onChange={event => { setCategory(event.target.value); setPage(1); }}><option value="all">All allowed categories</option>{data.categories.map(value => <option key={value} value={value}>{label(value)}</option>)}</select>
              <select aria-label="Filter by status" value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}>{STATUS_OPTIONS.map(value => <option key={value} value={value}>{value === "all" ? "All statuses" : label(value)}</option>)}</select>
              <button type="button" className="admin-secondary-button" onClick={reset}>Reset</button>
            </div>
            {data.rows.length === 0 ? <div className="admin-empty">No posts match your current filters and category permissions.</div> :
              <div className="admin-table-wrap staff-workspace-table" role="region" aria-label="My posts" tabIndex={0}>
                <table className="admin-post-table"><thead><tr><th scope="col">Post</th><th scope="col">Category</th><th scope="col">Status</th><th scope="col">Last changed</th><th scope="col">Revision</th></tr></thead>
                  <tbody>{data.rows.map(row => <tr key={row.id}><td><strong>{row.title_en}</strong><small>/{row.slug}</small></td><td>{label(row.category__slug)}</td><td><span className="staff-workspace-status" data-status={row.status}>{label(row.status)}</span>{!row.is_active && <small>Inactive</small>}</td><td>{new Date(row.updated_at).toLocaleString()}</td><td>{data.submission_workflow_enabled && data.configured_permissions.includes("posts.edit_own") && <Link className="admin-secondary-button" href={"/staff/submissions?target=" + row.id}>Propose edit</Link>}</td></tr>)}</tbody>
                </table>
              </div>}
            <div className="admin-table-footer"><span>{data.total ? Math.min(data.total, (page - 1) * data.page_size + 1) + "–" + Math.min(data.total, page * data.page_size) : "0"} of {data.total} posts</span><div className="admin-pagination"><button type="button" disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Previous</button><span>Page {page} of {last}</span><button type="button" disabled={page >= last} onClick={() => setPage(value => value + 1)}>Next</button></div></div>
          </section>
        </>}
    </div>
    {!welcomeCompleted && result?.data?.welcome_pending === true && (
      <StaffWelcome name={result.data.display_name} onComplete={() => setWelcomeCompleted(true)} onAccessLost={() => setRevision(value => value + 1)} />
    )}
  </main>;
}
