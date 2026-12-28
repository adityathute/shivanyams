"use client";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";

import { ResponsiveNumber } from "../../components/admin/ResponsiveNumber";
import { postExportFilename } from "../../lib/post-export-filename";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { formatAuthorName } from "../../lib/format-author-name";
import { ImportPostButton } from "../../components/admin/PostTransfer";
import { ExportManagerButton, type ExportManagerHandle } from "../../components/admin/ExportManager";
import { DownloadIcon, GridIcon, BadgeIcon, ClipboardIcon, TagIcon, MailIcon, MessagesIcon, QuestionMarkCircleIcon, ReportIcon, GlobeIcon, HistoryIcon, ConfirmDialog, CloseIcon, Dropdown, DropdownContent, DropdownItem, DropdownTrigger, FilterIcon, FolderOpenIcon, PlusIcon, SearchIcon, Select, StocksIcon } from "shivanya-ui";
import { previewHref, readDashboardState, rememberDashboardPosition, restoreDashboardPosition } from "../../lib/preview-navigation";
import { staffDashboardActions, staffGreeting } from "../../lib/staff-dashboard-actions";
import { StaffCategoryBadge, StaffStatusBadge, staffDate, staffLabel as label } from "../../components/staff/StaffPostBadges";
import { AdminNotificationCount, useAdminNotificationCounts, type AdminNotificationCounts } from "../../components/admin/AdminNotificationCount";
import { StaffDashboardSkeleton } from "../../components/admin/AdminLoadingSkeleton";
import { ModalCloseButton } from "../../components/admin/ModalCloseButton";
import { PostManagementTable, PostTableSkeleton } from "../../components/admin/PostManagementTable";
import { postMetricSortOptions } from "../../lib/post-management-sort";
import { subscribeContentAuditUpdates } from "../../lib/admin-audit-actions";
import { API_URL } from "../../components/portal/category/CategoryGrid";
import { adminFetch, formatCompactNumber } from "../admin/admin-utils";
import "../../styles/legacy/app/admin/admin.css";
import "../../styles/legacy/app/staff/staff-dashboard.css";

type PostRow = { id: number; title_en: string; slug: string; category__slug: string; status: string; is_active: boolean; updated_at: string; published_at: string | null; is_own: boolean; row_kind: "post" | "submission"; views_count: number; author_label: string; revision_author_label?: string; publisher_label?: string | null; seo_score: number | null; content_version?: string; live_version?: string | null; outdated?: boolean; can_edit: boolean; can_delete: boolean; revision?: number };
type Dashboard = { scope: "mine" | "all"; display_name: string; configured_permissions: string[]; categories: string[]; feature_access_enabled: false; submission_workflow_enabled: boolean; counts: Record<string, number>; submission_counts: Record<string, number>; total: number; table_total: number; published_total: number; page: number; page_size: number; rows: PostRow[] };
type Result = { key: string; data: Dashboard | null; denied: boolean; error: string };

const DEFAULT_FILTERS = { category: "all", status: "all", active: "all", changed: "all", sort: "updated" };
const STATUS_OPTIONS = ["all", "draft", "pending_review", "changes_requested", "approved", "published", "rejected", "archived"];
export default function StaffDashboardPage() {
  const { user, loading, isAuthenticated } = useAuth();
  const identity = !loading && isAuthenticated && user?.id != null ? String(user.id) : null;
  if (loading) return <StaffDashboardSkeleton fullPage />;
  if (!identity) return null;
  return <Workspace key={identity} accountId={identity} />;
}

function Workspace({ accountId }: { accountId: string }) {
  const router = useRouter();
  const notificationCounts = useAdminNotificationCounts(accountId, "staff");
  const featureCount = (href: string) => {
    const keys: Record<string, keyof AdminNotificationCounts> = {"/staff/features/contact-messages":"contact","/staff/features/comments":"comments","/staff/features/questions":"questions","/staff/features/reports":"reports","/staff/content-hub":"content"};
    return notificationCounts[keys[href]];
  };
  const [revision, setRevision] = useState(0);
  const [discardTarget,setDiscardTarget] = useState<PostRow|null>(null);
  const [page, setPage] = useState(1);
  const [scope, setScope] = useState<"mine" | "all">("mine");
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  useEffect(()=>{if(filters.sort==="audit_asc"||filters.sort==="audit_desc")return subscribeContentAuditUpdates(()=>setRevision(value=>value+1));},[filters.sort]);
  const [pageSize, setPageSize] = useState(15);
  const [ready,setReady] = useState(false);
  useEffect(()=>{const state=readDashboardState(new URLSearchParams(window.location.search),true);queueMicrotask(()=>{setScope(state.scope);setPage(state.page);setPageSize(state.page_size);setSearch(state.q);setSubmittedSearch(state.q);setFilters({category:state.category,status:state.status,active:state.active,changed:state.changed,sort:state.sort});setReady(true);});},[]);
  const [exporting, setExporting] = useState(false);
  const exportManagerRef = useRef<ExportManagerHandle>(null);
  const [exportError, setExportError] = useState("");
  const [greeting, setGreeting] = useState("");
  useEffect(() => {
    const update = () => setGreeting(staffGreeting(new Date().getHours()));
    update(); const timer = window.setInterval(update, 60000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    const next = search.trim();
    if (next === submittedSearch) return;
    const timer = window.setTimeout(() => { setSubmittedSearch(next); setPage(1);  }, 300);
    return () => window.clearTimeout(timer);
  }, [search, submittedSearch]);
  const filterDialog = useRef<HTMLDialogElement>(null);
  const postSearchInput = useRef<HTMLInputElement>(null);
  const [filterDraft, setFilterDraft] = useState(DEFAULT_FILTERS);
  const [result, setResult] = useState<Result | null>(null);
  const query = new URLSearchParams({ page: String(page), page_size: String(pageSize), q: submittedSearch, scope, ...filters }).toString();
  const key = accountId + ":" + query + ":" + revision;

  useEffect(() => {
    if (!ready) return;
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
  }, [query, key, ready]);

  const current = result?.key === key ? result : null;
  useEffect(() => {
    if (current?.denied) router.replace("/");
  }, [current?.denied, router]);
  const data = current?.data ?? (current ? null : result?.data);
  const tableLoading = !current;
  const tableData = current?.data;
  const dashboardBack = "/staff?"+query;
  useEffect(()=>{if(ready && tableData)return restoreDashboardPosition(dashboardBack);},[ready,tableData,dashboardBack]);
  const fullName = formatAuthorName(result?.data?.display_name, "");
  const actions = data ? staffDashboardActions(data.configured_permissions, data.submission_workflow_enabled) : null;
  const featureIcon = (href: string) => {
    const icons = {
      "/staff/website-statistics": StocksIcon,
      "/staff/statistics": StocksIcon,
      "/staff/achievements": BadgeIcon,
      "/staff/submissions": ClipboardIcon,
      "/staff/features/tags": TagIcon,
      "/staff/features/contact-messages": MailIcon,
      "/staff/features/comments": MessagesIcon,
      "/staff/features/questions": QuestionMarkCircleIcon,
      "/staff/features/reports": ReportIcon,
      "/staff/content-hub": GridIcon,
      "/staff/seo": GlobeIcon,
      "/staff/revisions": HistoryIcon,
    };
    const Icon = icons[href as keyof typeof icons] ?? FolderOpenIcon;
    return <Icon size={16}/>;
  };
  const secondaryFeatures = actions?.features.filter(action => action.href !== actions.statistics.href) ?? [];
  const mobileFeatures = actions?.features.filter(action => action.href !== "/staff/statistics") ?? [];
  const activeFilterCount = Object.keys(DEFAULT_FILTERS).filter(key => filters[key as keyof typeof DEFAULT_FILTERS] !== DEFAULT_FILTERS[key as keyof typeof DEFAULT_FILTERS]).length;
  const categoryOptions = [{ value: "all", label: "All allowed categories" }, ...(data?.categories ?? []).map(value => ({ value, label: label(value) }))];
  const statusOptions = STATUS_OPTIONS.map(value => ({ value, label: value === "all" ? "All statuses" : label(value) }));
  const last = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;
  const reset = () => { setSearch(""); setSubmittedSearch(""); setFilters(DEFAULT_FILTERS); setPage(1);  setRevision(value => value + 1); };
  const applyFilters = (next: typeof DEFAULT_FILTERS) => { setFilters(next); setPage(1);  };
  const switchScope = (value: string) => { if ((value !== "mine" && value !== "all") || value === scope) return; setScope(value); setPage(1); setExportError(""); };
  const activeOptions = [{value:"all",label:"Active & inactive"},{value:"active",label:"Active posts"},{value:"inactive",label:"Inactive posts"}];
  const changedOptions = [{value:"all",label:"Changed any time"},{value:"1",label:"Changed in 24 hours"},{value:"7",label:"Changed in 7 days"},{value:"30",label:"Changed in 30 days"}];
  const sortOptions = [{value:"updated",label:"Last Changed: newest"},{value:"updated_oldest",label:"Last Changed: oldest"},{value:"newest",label:"Published: newest"},{value:"oldest",label:"Published: oldest"},{value:"title",label:"Title A–Z"},...postMetricSortOptions];
  const filterFields = [{key:"category",label:"Category",options:categoryOptions},{key:"status",label:"Publishing status",options:statusOptions},{key:"active",label:"Active status",options:activeOptions},{key:"changed",label:"Last changed",options:changedOptions},{key:"sort",label:"Sort by",options:sortOptions}] as const;
  const canExport = Boolean(data?.configured_permissions.includes("posts.export"));
  const canExportOthers = Boolean(data?.configured_permissions.includes("posts.export_others"));
  const canUseExportManager = canExport && Boolean(data?.categories.length);
  const busy = tableLoading || exporting;
  const canDownloadPost = (row: PostRow) => (canExport && row.is_own) || (row.row_kind==="post" && canExportOthers && row.status==="published" && row.is_active && Boolean(row.published_at));
  async function exportPosts(row: PostRow) {
    if (busy || !canDownloadPost(row)) return;
    setExporting(true); setExportError("");
    try {
      const response = await adminFetch(API_URL + "/staff/posts/export/", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ids:[row.id]})});
      if (!response.ok) throw new Error("Unable to export post (" + response.status + ").");
      const payload = await response.json();
      const documents = payload.documents as unknown[];
      const url = URL.createObjectURL(new Blob([JSON.stringify(documents.length === 1 ? documents[0] : documents,null,2)],{type:"application/json"}));
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = postExportFilename({categories:[row.category__slug],count:1,slug:row.slug,scope:row.row_kind==="submission"?"submission":"staff",extension:"json"}); anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url),1000);
    } catch (error) { setExportError(error instanceof Error ? error.message : "Export failed."); }
    finally { setExporting(false); }
  }
  async function discardSubmission(row: PostRow) {
    if (!row.can_delete || row.row_kind !== "submission" || busy) return;
    setExporting(true); setExportError("");
    try {
      const response = await adminFetch(API_URL + "/staff/submissions/" + row.id + "/", {method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"discard",revision:row.revision})});
      if (!response.ok) throw new Error("Unable to delete this submission. Refresh and try again.");
       setPage(1); setRevision(value => value + 1);
    } catch (error) { setExportError(error instanceof Error ? error.message : "Delete failed."); }
    finally { setExporting(false); }
  }
  async function exportSubmission(row: PostRow) {
    if (!canExport || busy) return;
    setExporting(true); setExportError("");
    try {
      const response = await adminFetch(API_URL + "/staff/submissions/" + row.id + "/export/", {cache:"no-store"});
      if (!response.ok) throw new Error("Unable to export this submission.");
      const url = URL.createObjectURL(new Blob([JSON.stringify(await response.json(),null,2)],{type:"application/json"}));
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = postExportFilename({categories:[row.category__slug],count:1,slug:row.slug,scope:row.row_kind==="submission"?"submission":"staff",extension:"json"}); anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url),1000);
    } catch (error) { setExportError(error instanceof Error ? error.message : "Export failed."); }
    finally { setExporting(false); }
  }
  if (current?.denied) return null;
  return <main className="admin-page staff-workspace">
    <div className="admin-shell">
      <header className="admin-topbar staff-workspace-header">
        <div><span className="admin-eyebrow">SHIVANYAMS STAFF WORKSPACE</span><h1>{fullName ? "Welcome, " + fullName : "Welcome"}</h1><p>{greeting}</p></div>
        {actions && <div className="admin-top-actions admin-dashboard-header-actions staff-workspace-navigation" data-create={actions.create} data-import={actions.import}>
          {secondaryFeatures.map(action => (
            <Link key={action.href} href={action.href} className="admin-secondary-button admin-dashboard-desktop-action">
              {featureIcon(action.href)}<span>{action.href === "/staff/features/contact-messages" ? "Contact" : action.label}</span><AdminNotificationCount count={featureCount(action.href)} label="pending items"/>
            </Link>
          ))}
          <Link href="/staff/seo/content-audit" className="admin-secondary-button admin-dashboard-desktop-action"><ClipboardIcon size={16}/><span>Content Audit</span></Link>
          <Dropdown className="admin-dashboard-mobile-actions" placement="bottom-end" closeOnOutsideClick closeOnEscape closeOnSelect>
            <DropdownTrigger className="admin-secondary-button">Dashboard Actions</DropdownTrigger>
            <DropdownContent>{mobileFeatures.map(action => (
              <DropdownItem key={action.href} icon={featureIcon(action.href)} onClick={() => router.push(action.href)}><span className="admin-notification-menu-label">{action.href === "/staff/features/contact-messages" ? "Contact" : action.label}<AdminNotificationCount count={featureCount(action.href)} label="pending items"/></span></DropdownItem>
            ))}<DropdownItem icon={<ClipboardIcon size={16}/>} onClick={()=>router.push("/staff/seo/content-audit")}>Content Audit</DropdownItem>{canUseExportManager&&<DropdownItem icon={<DownloadIcon size={16}/>} onClick={()=>exportManagerRef.current?.open()}>Export Manager</DropdownItem>}</DropdownContent>
          </Dropdown>
          <Link href={actions.statistics.href} className="admin-secondary-button admin-statistics-action staff-desktop-statistics"><StocksIcon size={16}/><span>Statistics</span></Link>
          <Link href="/staff/statistics" className="admin-secondary-button admin-statistics-action staff-mobile-statistics"><StocksIcon size={16}/><span>My Statistics</span></Link>
          {(actions.create || actions.import) && <span className="admin-dashboard-desktop-break" aria-hidden="true"/>}
          {actions.import && data && <ImportPostButton staff initialCategory={data.categories[0]??"jobs"} allowedCategories={data.categories} />}
          {canUseExportManager && data && <ExportManagerButton ref={exportManagerRef} staff allowedCategories={data.categories} canExportOthers={canExportOthers}/>}
          {actions.create && <Link href={previewHref("/staff/editor",dashboardBack)} onClick={()=>rememberDashboardPosition(dashboardBack)} className="admin-primary-button admin-dashboard-add-post"><PlusIcon size={16}/><span>Add New Post</span></Link>}
        </div>}
      </header>
      {!data ? current?.error ? <div className="admin-error" role="alert">{current.error} <button type="button" className="admin-secondary-button" onClick={reset}>Reset and retry</button></div> : <StaffDashboardSkeleton pageSize={pageSize}/> : <>
          <section className="admin-post-panel staff-workspace-posts">
            <div className="admin-panel-heading admin-dashboard-posts-heading"><div className="admin-dashboard-posts-heading-copy"><div className="staff-post-scope"><Select aria-label="Post scope" fullWidth value={scope} disabled={busy} options={[{value:"mine",label:"My Posts"},{value:"all",label:"All Posts"}]} onChange={event=>switchScope(event.target.value)}/></div><p>{scope === "mine" ? "View, search and manage your posts." : "View posts in your allowed categories."}</p></div><div className="admin-toolbar-actions"><div className="admin-posts-total" aria-live="polite"><strong>{data.scope === scope ? <ResponsiveNumber value={data.published_total}/> : "—"}</strong><span>Published posts</span></div><div className="admin-posts-total" aria-live="polite"><strong>{data.scope === scope ? <ResponsiveNumber value={data.table_total ?? 0}/> : "—"}</strong><span>Total posts</span></div><button type="button" className="admin-refresh-button admin-toolbar-action admin-toolbar-icon-button" aria-label="Refresh posts" title="Refresh posts" disabled={busy} onClick={() => { setRevision(value => value + 1);}}><RefreshGlyph size={16} spinning={tableLoading}/></button></div></div>
            <div className="admin-filters admin-dashboard-post-filters staff-workspace-filters">
              <form className="portal-topbar-search admin-dashboard-post-search" role="search" onSubmit={event => { event.preventDefault(); setSubmittedSearch(search.trim()); setPage(1);  }}>
                <SearchIcon size={17} aria-hidden="true"/><input ref={postSearchInput} value={search} onChange={event => setSearch(event.target.value)} maxLength={200} placeholder="Search title, slug or ID..." aria-label={scope === "mine" ? "Search my posts" : "Search all permitted posts"}/>
                {search && <button type="button" className="portal-search-clear" aria-label="Clear search" onClick={() => { setSearch(""); setSubmittedSearch(""); setPage(1); postSearchInput.current?.focus(); }}><CloseIcon size={16}/></button>}
              </form>
              <div className="admin-dashboard-desktop-filters">{filterFields.map(field => <Select key={field.key} size="sm" fullWidth aria-label={field.label} value={filters[field.key]} options={field.options} onChange={event => applyFilters({...filters,[field.key]:event.target.value})}/>)}</div>
              <button type="button" className="admin-secondary-button admin-dashboard-filter-trigger" aria-haspopup="dialog" aria-controls="staff-post-filter-dialog" onClick={() => { setFilterDraft(filters); filterDialog.current?.showModal(); }}><FilterIcon size={16}/><span>Filters</span>{activeFilterCount > 0 && <span className="admin-dashboard-filter-count">{activeFilterCount}</span>}</button>
            </div>
            <dialog ref={filterDialog} id="staff-post-filter-dialog" className="admin-dashboard-filter-dialog" aria-labelledby="staff-filter-title">
              <header className="admin-dashboard-filter-heading"><div><h2 id="staff-filter-title">Filters</h2><p>Filter and sort permitted posts.</p></div><ModalCloseButton label="Close filters" onClick={() => filterDialog.current?.close()}/></header>
              <div className="admin-dashboard-filter-fields">{filterFields.map(field => <Select key={field.key} size="sm" fullWidth label={field.label} value={filterDraft[field.key]} options={field.options} onChange={event => setFilterDraft(old => ({ ...old,[field.key]:event.target.value }))}/>)}</div>
              <footer className="admin-dashboard-filter-footer"><button type="button" className="admin-secondary-button" onClick={() => { reset(); filterDialog.current?.close(); }}>Reset</button><button type="button" className="admin-primary-button" onClick={() => { applyFilters(filterDraft); filterDialog.current?.close(); }}>Apply filters</button></footer>
            </dialog>
            {exportError && <div className="admin-error" role="alert">{exportError}</div>}
            {tableLoading ? <PostTableSkeleton staff pageSize={pageSize} actions={4}/> : !tableData ? <div className="admin-error" role="alert">{current?.error || "Unable to load posts."}</div> : tableData.rows.length === 0 ? <div className="admin-empty">No posts match your current filters and category permissions.</div> :
              <div className="admin-table-wrap staff-workspace-table" role="region" aria-label={scope === "mine" ? "My posts" : "All permitted posts"} tabIndex={0}>
                <PostManagementTable sortOrder={filters.sort} onSortChange={next=>{setFilters(previous=>({...previous,sort:next}));setPage(1);}} refreshKey={revision} rows={tableData.rows.map(row => {
                  const proposal = row.row_kind === "submission";
                  return {
                    key: row.row_kind + "-" + row.id, title: row.title_en, slug: row.slug, subtitle: proposal ? "Private submission" : undefined,
                    auditTarget:{kind:row.row_kind,id:row.id,title:row.title_en,score:row.seo_score,editHref:row.can_edit&&!(proposal&&row.outdated)?previewHref(proposal?(row.status==="pending_review"?"/staff/submissions?submission="+row.id+"&edit=1":"/staff/editor?submission="+row.id):"/staff/editor?target="+row.id,dashboardBack):undefined},
                    views: row.views_count, author: row.author_label, revisionAuthor: row.revision_author_label, publisher: row.publisher_label, seo: row.seo_score,
                    category: <StaffCategoryBadge category={row.category__slug}/>,
                    status: <StaffStatusBadge status={row.status} version={row.content_version} liveVersion={row.live_version} outdated={row.outdated}/>,
                    activity: <span className={"admin-activity-badge " + (row.is_active ? "active" : "inactive")}>{proposal ? "Private" : row.is_active ? "Active" : "Inactive"}</span>,
                    published: staffDate(row.published_at), updated: staffDate(row.updated_at),
                    actions: <>
                      <Link href={previewHref("/staff/preview/" + row.row_kind + "/" + row.id,dashboardBack)} onClick={()=>rememberDashboardPosition(dashboardBack)}>Preview</Link>
                      {row.outdated && proposal ? <Link href={previewHref("/staff/preview/submission/"+row.id,dashboardBack)} onClick={()=>rememberDashboardPosition(dashboardBack)}>Compare</Link> : row.can_edit && <Link href={previewHref(proposal?(row.status==="pending_review"?"/staff/submissions?submission="+row.id+"&edit=1":"/staff/editor?submission="+row.id):"/staff/editor?target="+row.id,dashboardBack)} onClick={()=>rememberDashboardPosition(dashboardBack)}>Edit</Link>}
                      {!proposal && row.status === "published" && row.is_active && row.published_at && data.configured_permissions.includes("posts.statistics") && <Link href={"/staff/post-statistics/" + row.id}>Stats</Link>}
                      {canDownloadPost(row) && <button type="button" title="Download post JSON" aria-label={"Download JSON for "+row.title_en} disabled={busy} onClick={() => void (proposal ? exportSubmission(row) : exportPosts(row))}>JSON</button>}
                      {row.can_delete && <button type="button" className="danger" disabled={busy} onClick={() => setDiscardTarget(row)}>Delete</button>}
                    </>,
                  };
                })}/>
              </div>}
            <div className="admin-table-footer" aria-busy={tableLoading}><span>{tableLoading ? "Loading posts…" : tableData ? "Showing " + (tableData.rows.length ? (page - 1) * tableData.page_size + 1 : 0) + "–" + (tableData.rows.length ? (page - 1) * tableData.page_size + tableData.rows.length : 0) + " of " + formatCompactNumber(tableData.total) + " filtered posts · " + formatCompactNumber(tableData.table_total) + " total" : "0 posts"}</span><div className="admin-pagination"><select value={pageSize} disabled={busy} aria-label="Rows per page" onChange={event => {setPageSize(Number(event.target.value));setPage(1);}}>{[10,15,25,50].map(size => <option key={size} value={size}>{size} rows</option>)}</select><button type="button" disabled={busy || page <= 1} onClick={() => {setPage(value => value - 1);}}>Previous</button><span>Page {page} of {last}</span><button type="button" disabled={busy || page >= last} onClick={() => {setPage(value => value + 1);}}>Next</button></div></div>
          </section>
        </>}
    </div><ConfirmDialog open={discardTarget!==null} title="Delete private submission?" message="The published original and audit history will be preserved." confirmText="Delete" cancelText="Cancel" variant="danger" loading={busy} onCancel={()=>setDiscardTarget(null)} onConfirm={()=>{const row=discardTarget;setDiscardTarget(null);if(row)void discardSubmission(row);}}/>
  
    </main>;
}
