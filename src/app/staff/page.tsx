"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { CloseIcon, Dropdown, DropdownContent, DropdownItem, DropdownTrigger, FilterIcon, FolderOpenIcon, PlusIcon, RefreshIcon, SearchIcon, Select, StocksIcon, UploadIcon } from "shivanya-ui";
import { staffDashboardActions, staffFirstName } from "../../lib/staff-dashboard-actions";
import { StaffCategoryBadge, StaffStatusBadge, staffDate, staffLabel as label } from "../../components/staff/StaffPostBadges";
import { AdminLoadingSkeleton } from "../../components/admin/AdminLoadingSkeleton";
import { API_URL } from "../../components/portal/category/CategoryGrid";
import { adminFetch } from "../admin/admin-utils";
import "../../styles/legacy/app/admin/admin.css";
import "../../styles/legacy/app/staff/staff-dashboard.css";

type PostRow = { id: number; title_en: string; slug: string; category__slug: string; status: string; is_active: boolean; updated_at: string; published_at: string | null };
type Dashboard = { display_name: string; configured_permissions: string[]; categories: string[]; feature_access_enabled: false; submission_workflow_enabled: boolean; counts: Record<string, number>; submission_counts: Record<string, number>; total: number; page: number; page_size: number; rows: PostRow[] };
type Result = { key: string; data: Dashboard | null; denied: boolean; error: string };

const STATUS_OPTIONS = ["all", "draft", "pending_review", "changes_requested", "approved", "published", "rejected", "archived"];
export default function StaffDashboardPage() {
  const { user, loading, isAuthenticated } = useAuth();
  const identity = !loading && isAuthenticated && user?.id != null ? String(user.id) : null;
  if (loading) return <AdminLoadingSkeleton fullPage />;
  if (!identity) return null;
  return <Workspace key={identity} accountId={identity} />;
}

function Workspace({ accountId }: { accountId: string }) {
  const router = useRouter();
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const filterDialog = useRef<HTMLDialogElement>(null);
  const [filterDraft, setFilterDraft] = useState({ category: "all", status: "all" });
  const [result, setResult] = useState<Result | null>(null);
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
  useEffect(() => {
    if (current?.denied) router.replace("/");
  }, [current?.denied, router]);
  const data = current?.data;
  const firstName = staffFirstName(result?.data?.display_name ?? "");
  const actions = data ? staffDashboardActions(data.configured_permissions, data.submission_workflow_enabled) : null;
  const featureIcon = (kind: string) => kind === "statistics" ? <StocksIcon size={16}/> : <FolderOpenIcon size={16}/>;
  const categoryOptions = [{ value: "all", label: "All allowed categories" }, ...(data?.categories ?? []).map(value => ({ value, label: label(value) }))];
  const statusOptions = STATUS_OPTIONS.map(value => ({ value, label: value === "all" ? "All statuses" : label(value) }));
  const last = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;
  const metrics = [["Total submissions", "total"], ["Drafts", "draft"], ["Under review", "pending_review"], ["Approved", "approved"], ["Changes requested", "changes_requested"], ["Published submissions", "published"]];
  const reset = () => { setSearch(""); setSubmittedSearch(""); setCategory("all"); setStatus("all"); setPage(1); setRevision(value => value + 1); };
  if (current?.denied) return null;
  return <main className="admin-page staff-workspace">
    <div className="admin-shell">
      <header className="admin-topbar staff-workspace-header">
        <h1>{firstName ? "Welcome, " + firstName : "Welcome"}</h1>
        <button type="button" className="admin-refresh-button admin-toolbar-icon-button" aria-label="Refresh Manage Site" title="Refresh" disabled={!current} onClick={() => setRevision(value => value + 1)}><RefreshIcon size={16}/></button>
      </header>
      {!current ? <AdminLoadingSkeleton /> : current.error ?
        <div className="admin-error" role="alert">{current.error} <button type="button" className="admin-secondary-button" onClick={reset}>Reset and retry</button></div> : data && actions && <>
          <div className="staff-workspace-navigation">
            <div className="staff-workspace-feature-row">
              <Link href={actions.statistics.href} className="admin-secondary-button staff-statistics-action"><StocksIcon size={16}/><span>Statistics</span></Link>
              <div className="staff-workspace-features" data-multiple={actions.features.length > 1}>
                <div className="staff-workspace-feature-links">{actions.features.map(action => <Link key={action.href} href={action.href} className="admin-secondary-button">{featureIcon(action.kind)}<span>{action.label}</span></Link>)}</div>
                {actions.features.length > 1 && <Dropdown className="staff-workspace-feature-dropdown" placement="bottom-start" closeOnOutsideClick closeOnEscape closeOnSelect>
                  <DropdownTrigger className="admin-secondary-button">Dashboard Actions</DropdownTrigger>
                  <DropdownContent>{actions.features.map(action => <DropdownItem key={action.href} icon={featureIcon(action.kind)} onClick={() => router.push(action.href)}>{action.label}</DropdownItem>)}</DropdownContent>
                </Dropdown>}
              </div>
            </div>
            {(actions.create || actions.import) && <div className="staff-workspace-create-row" data-single={!(actions.create && actions.import)}>
              {actions.create && <Link href="/staff/submissions?new=1" className="admin-primary-button"><PlusIcon size={16}/><span>Add New Post</span></Link>}
              {actions.import && <Link href="/staff/submissions?import=1" className="admin-secondary-button"><UploadIcon size={16}/><span>Import Post</span></Link>}
            </div>}
          </div>
          <section className="admin-stats staff-workspace-metrics" aria-label="My submission statistics">
            {metrics.map(([name, value]) => <article key={value} className="admin-stat-card admin-stat-content"><span>{name}</span><strong>{value === "total" ? Object.values(data.submission_counts).reduce((sum, count) => sum + count, 0) : data.submission_counts[value] ?? 0}</strong></article>)}
          </section>
          <section className="admin-post-panel staff-workspace-posts">
            <div className="admin-panel-heading"><h2>My Posts</h2><div className="admin-posts-total"><strong>{data.total}</strong><span>Matching posts</span></div></div>
            <div className="admin-filters admin-dashboard-post-filters staff-workspace-filters">
              <form className="portal-topbar-search admin-dashboard-post-search" role="search" onSubmit={event => { event.preventDefault(); setSubmittedSearch(search.trim()); setPage(1); }}>
                <SearchIcon size={17} aria-hidden="true"/><input value={search} onChange={event => setSearch(event.target.value)} maxLength={200} placeholder="Search posts..." aria-label="Search my posts"/>
                {search && <button type="button" className="portal-search-clear" aria-label="Clear search" onClick={() => { setSearch(""); setSubmittedSearch(""); setPage(1); }}><CloseIcon size={16}/></button>}
                <button type="submit" className="staff-search-submit" aria-label="Search" title="Search"><SearchIcon size={16}/></button>
              </form>
              <div className="admin-dashboard-desktop-filters">
                <Select size="sm" fullWidth aria-label="Filter by category" value={category} options={categoryOptions} onChange={event => { setCategory(event.target.value); setPage(1); }}/>
                <Select size="sm" fullWidth aria-label="Filter by status" value={status} options={statusOptions} onChange={event => { setStatus(event.target.value); setPage(1); }}/>
                <button type="button" className="admin-secondary-button" onClick={reset}>Reset</button>
              </div>
              <button type="button" className="admin-secondary-button admin-dashboard-filter-trigger" aria-haspopup="dialog" onClick={() => { setFilterDraft({ category, status }); filterDialog.current?.showModal(); }}><FilterIcon size={16}/><span>Filters</span></button>
            </div>
            <dialog ref={filterDialog} className="admin-dashboard-filter-dialog" aria-labelledby="staff-filter-title">
              <header className="admin-dashboard-filter-heading"><h2 id="staff-filter-title">Filters</h2><button type="button" className="admin-secondary-button" aria-label="Close filters" onClick={() => filterDialog.current?.close()}><CloseIcon size={18}/></button></header>
              <div className="admin-dashboard-filter-fields">
                <Select size="sm" fullWidth label="Category" value={filterDraft.category} options={categoryOptions} onChange={event => setFilterDraft(old => ({ ...old, category: event.target.value }))}/>
                <Select size="sm" fullWidth label="Status" value={filterDraft.status} options={statusOptions} onChange={event => setFilterDraft(old => ({ ...old, status: event.target.value }))}/>
              </div>
              <footer className="admin-dashboard-filter-footer"><button type="button" className="admin-secondary-button" onClick={() => { reset(); filterDialog.current?.close(); }}>Reset</button><button type="button" className="admin-primary-button" onClick={() => { setCategory(filterDraft.category); setStatus(filterDraft.status); setPage(1); filterDialog.current?.close(); }}>Apply filters</button></footer>
            </dialog>
            {data.rows.length === 0 ? <div className="admin-empty">No posts match your current filters and category permissions.</div> :
              <div className="admin-table-wrap staff-workspace-table" role="region" aria-label="My posts" tabIndex={0}>
                <table className="admin-post-table admin-post-table-stable">
                  <colgroup>{[30,10,12,9,13,13,13].map((width,index) => <col key={index} style={{width: width + "%"}}/>)}</colgroup>
                  <thead><tr><th scope="col">Post</th><th scope="col">Category</th><th scope="col">Status</th><th scope="col">Activity</th><th scope="col">Published</th><th scope="col">Last Changed</th><th scope="col">Actions</th></tr></thead>
                  <tbody>{data.rows.map(row => <tr key={row.id}>
                    <td><div className="admin-post-select-row"><div><strong>{row.title_en || row.slug}</strong><small>/{row.slug}</small></div></div></td>
                    <td><StaffCategoryBadge category={row.category__slug}/></td>
                    <td><StaffStatusBadge status={row.status}/></td>
                    <td><span className={"admin-activity-badge " + (row.is_active ? "active" : "inactive")}>{row.is_active ? "Active" : "Inactive"}</span></td>
                    <td>{staffDate(row.published_at)}</td><td>{staffDate(row.updated_at)}</td>
                    <td><div className="admin-row-actions">{row.status === "published" && row.is_active && row.published_at && <Link href={"/" + row.category__slug + "/" + row.slug} target="_blank" rel="noopener noreferrer">View</Link>}{data.submission_workflow_enabled && data.configured_permissions.includes("posts.edit_own") && <Link href={"/staff/submissions?target=" + row.id}>Edit</Link>}</div></td>
                  </tr>)}</tbody>
                </table>
              </div>}
            <div className="admin-table-footer"><span>{data.total ? Math.min(data.total, (page - 1) * data.page_size + 1) + "–" + Math.min(data.total, page * data.page_size) : "0"} of {data.total} posts</span><div className="admin-pagination"><button type="button" disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Previous</button><span>Page {page} of {last}</span><button type="button" disabled={page >= last} onClick={() => setPage(value => value + 1)}>Next</button></div></div>
          </section>
        </>}
    </div>
  </main>;
}
