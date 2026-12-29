"use client";
import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { ManagementBone } from "@/components/admin/ManagementPageSkeleton";
import { StaffRegistrySkeleton, StaffRegistryRowsSkeleton, StaffRegistryFooterSkeleton, STAFF_REGISTRY_COLUMNS } from "./StaffRegistrySkeleton";
import { ManagementAutoTable } from "@/components/admin/ManagementAutoTable";
import { ResponsiveNumber } from "@/components/admin/ResponsiveNumber";
import { formatAdminCategoryLabel } from "@/lib/admin-category-label";

import { ModalCloseButton } from "../../../components/admin/ModalCloseButton";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AdminNotificationCount, useAdminNotificationCounts } from "../../../components/admin/AdminNotificationCount";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, UserPlusIcon, UsersIcon, ChartBarIcon, FolderOpenIcon, HistoryIcon, ClipboardIcon, EditIcon, FileTextIcon, ChevronDownIcon, CheckIcon, SettingsIcon, Table } from "shivanya-ui";
import { AdminLoadingSkeleton } from "../../../components/admin/AdminLoadingSkeleton";
import { API_URL, categoryConfig, normalizeCategorySlug } from "../../../components/portal/category/CategoryGrid";
import { adminFetch } from "../admin-utils";
import "../../../styles/legacy/app/admin/admin.css";
import "../../../styles/legacy/app/admin/staff/staff.css";
import "@/components/admin/ManagementSegmentedTabs.css";

type Grants = { is_active: boolean; permissions: string[]; categories: string[]; role: string };
type RolePreset = { value: string; label: string; permissions: string[]; allowed_permissions?: string[] };
type Staff = Grants & { auth_user_id: string; display_name: string; created_posts: number };
type Page<T> = { page: number; page_size: number; total: number; rows: T[] };
type Registry = Page<Staff> & { roles: RolePreset[]; configured_active: number; permissions: string[]; implemented_permissions: string[]; categories: string[]; post_counts: Record<string, number>; submission_counts: Record<string, number> };
type Creator = { owner_auth_id: string; display_name: string; staff_registered: boolean; total: number };
type CreatorPost = { id: number; title_en: string; slug: string; category__slug: string; status: string; is_active: boolean; created_at: string };
type Account = { auth_user_id: string; display_name: string; email: string; registered: boolean };
type Directory = { available: boolean; reason?: string; page: number; has_next: boolean; rows: Account[] };
type Activity = { id: number; staff_auth_id: string; staff_name: string; actor_auth_id: string; actor_name: string; action: string; before: Partial<Grants>; after: Grants; created_at: string };

const PERMISSION_LABELS: Record<string, string> = {
  "tags.manage.delegated": "Manage tags",
  "contact.manage.delegated": "Manage contact messages",
  "comments.manage.delegated": "Manage comments",
  "questions.manage.delegated": "Manage questions",
  "reports.manage.delegated": "Manage reports",
  "tags.view": "View Tags overview",
  "contact.summary": "View Contact Messages overview",
  "comments.view": "View Comments overview",
  "questions.view": "View Questions overview",
  "reports.view": "View Reports overview",
  "posts.create": "Add new posts", "posts.edit_own": "Edit own posts", "posts.edit_others": "Edit other staff posts",
  "posts.import": "Import JSON / ZIP", "posts.delete_own_drafts": "Delete own unpublished submissions", "posts.submit": "Submit for review",
  "posts.export": "Export Manager & own JSON", "posts.export_others": "Download published posts (JSON)", "posts.statistics": "View individual post statistics", "content_hub.access": "Access Content Hub",
  "tags.manage": "Manage tags", "contact.manage": "Manage contact messages", "comments.manage": "Manage comments",
  "seo.correct": "Propose SEO metadata corrections", "questions.manage": "Manage questions", "reports.manage": "Manage reports", "statistics.website": "View website statistics",
};

const TABS = ["Staff", "Post creators", "Activity"] as const;
type Tab = typeof TABS[number];

function label(value: string) {
  return value.replaceAll("_", " ").replaceAll("-", " ").replace(/\b\w/g, letter => letter.toUpperCase());
}
function dateLabel(value: string) { return new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }); }
function identityLabel(name: string, _id: string) {
  const value=name.trim();
  return value ? (value===value.toLocaleLowerCase()?value.replace(/(^|\s)\p{L}/gu, letter=>letter.toLocaleUpperCase()):value) : "Unknown Account";
}
function CategoryLabel({slug}:{slug:string}) {
  const config=categoryConfig[normalizeCategorySlug(slug)];
  return <span className="staff-registry-category" data-tone={config?.color}><span aria-hidden="true">{config?.icon}</span>{formatAdminCategoryLabel(slug)}</span>;
}
const postStatusTone:Record<string,string>={published:"green",approved:"blue",pending_review:"orange",changes_requested:"orange",rejected:"red",draft:"gray"};
function PostStatus({status,active}:{status:string;active:boolean}) {
  return <span data-tone={active?postStatusTone[status]??"gray":"red"}>{label(status)}{!active&&" · Inactive"}</span>;
}
function errorMessage(error: unknown) { return error instanceof Error ? error.message : "Request failed."; }

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await adminFetch(API_URL + "/admin/" + path, {cache:"no-store",...options});
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const detail = data && typeof data === "object" ? Object.entries(data).map(([key, value]) => key + ": " + (Array.isArray(value) ? value.join(", ") : String(value))).join("; ") : "";
    throw new Error(detail || "Request failed (" + response.status + ").");
  }
  return data as T;
}

function usePage<T>(path: string | null, revision: number) {
  const key = path === null ? null : path + "#" + revision;
  const [result, setResult] = useState<{ key: string; data: T | null; error: string } | null>(null);
  useEffect(() => {
    if (path === null || key === null) return;
    const controller = new AbortController();
    request<T>(path, { signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setResult({ key, data, error: "" });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ key, data: null, error: errorMessage(error) });
    });
    return () => controller.abort();
  }, [path, key]);
  const current = result?.key === key ? result : null;
  return { data: current?.data ?? null, error: current?.error ?? "", loading: key !== null && !current };
}

function Pagination({ page, total, size = 15, onPage, onSize }: { page: number; total: number; size?: number; onPage: (page: number) => void; onSize:(size:number)=>void }) {
  const last = Math.max(1, Math.ceil(total / size));
  return <div className="admin-table-footer staff-pagination">
    <span>{total === 0 ? "0–0" : Math.min(total, (page - 1) * size + 1) + "–" + Math.min(total, page * size)} of {total} results</span>
    <div className="admin-pagination">
      <ManagementPageSize value={size} options={[10,15,25,30,50,100]} onChange={onSize}/><ManagementPaginationNav page={page} pages={last} onPage={onPage}/>
    </div>
  </div>;
}

function LoadingState({ loading, error }: { loading: boolean; error: string }) {
  return error ? <div className="admin-error" role="alert">{error}</div> : loading ? <AdminLoadingSkeleton /> : null;
}

function AccountPicker({ target, page, revision, onPage, selected, onSelect, enabled }: {
  target?: string; page: number; revision: number; onPage: (page: number) => void;
  selected: Account | null; onSelect: (account: Account) => void; enabled: boolean;
}) {
  const state = usePage<Directory>(enabled ? "staff/accounts/?page=" + page : null, revision);
  if (!enabled) return null;
  const data = state.data;
  const rows = data?.rows.filter(row => target ? row.auth_user_id === target : !row.registered) ?? [];
  return <section className="staff-account-picker">
    <h3>{target ? "Verify existing account" : "Choose an existing Auth account"}</h3>
    <p>Only active, email-verified non-administrator accounts are eligible. Browse directory pages to find the account.</p>
    <LoadingState loading={state.loading} error={state.error} />
    {data && !data.available && <div className="admin-error" role="alert">{data.reason || "Auth directory unavailable."}</div>}
    {data?.available && <>
      {rows.length === 0 && <p>No matching eligible accounts on this directory page.</p>}
      {rows.map(row => <label className="staff-account-option" key={row.auth_user_id}>
        <input type="radio" name="staff-auth-account" checked={selected?.auth_user_id === row.auth_user_id} onChange={() => onSelect(row)} />
        <span><strong>{identityLabel(row.display_name, row.auth_user_id)}</strong><small>{row.email}</small></span>
      </label>)}
      <div className="staff-directory-pagination">
        <ManagementPaginationNav page={page} canNext={data.has_next} onPage={onPage}/>
      </div>
    </>}
  </section>;
}

function toggleValue(values: string[], value: string) { return values.includes(value) ? values.filter(item => item !== value) : [...values, value]; }

export default function StaffPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const isAdmin = user?.roles?.includes("admin") === true;
  const notificationCounts=useAdminNotificationCounts(isAdmin&&user?.id!=null?String(user.id):null);
  const [tab, setTab] = useState<Tab>("Staff");
  const [revision, setRevision] = useState(0);
  const [staffPage, setStaffPage] = useState(1);
  const [staffSize,setStaffSize]=useState(15);
  const [creatorPage, setCreatorPage] = useState(1);
  const [creatorSize,setCreatorSize]=useState(15);
  const [activityPage, setActivityPage] = useState(1);
  const [activitySize,setActivitySize]=useState(15);
  const [postPage, setPostPage] = useState(1);
  const [postSize,setPostSize]=useState(15);
  const [creator, setCreator] = useState<{ id: string; name: string } | null>(null);
  const [activityFilter, setActivityFilter] = useState<string | null>(null);
  const [mode, setMode] = useState<"add" | "edit" | null>(null);
  const [member, setMember] = useState<Staff | null>(null);
  const [draft, setDraft] = useState<Grants>({ is_active: false, permissions: [], categories: [], role: "custom" });
  const [directoryPage, setDirectoryPage] = useState(1);
  const [account, setAccount] = useState<Account | null>(null);
  const [busy, setBusy] = useState(false);
  const [mutationError, setMutationError] = useState("");
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const saving = useRef(false);
  const registry = usePage<Registry>(isAdmin ? "staff/?page=" + staffPage + "&page_size=" + staffSize : null, revision);
  const creators = usePage<Page<Creator>>(isAdmin && tab === "Post creators" && !creator ? "post-creators/?page=" + creatorPage + "&page_size=" + creatorSize : null, revision);
  const posts = usePage<Page<CreatorPost>>(isAdmin && tab === "Post creators" && creator ? "post-creators/posts/?auth_user_id=" + encodeURIComponent(creator.id) + "&page=" + postPage + "&page_size=" + postSize : null, revision);
  const activity = usePage<Page<Activity>>(isAdmin && tab === "Activity" ? "staff/activity/?page=" + activityPage + "&page_size=" + activitySize + (activityFilter === null ? "" : "&auth_user_id=" + encodeURIComponent(activityFilter)) : null, revision);

  useEffect(() => { if (!loading && !isAdmin) router.replace("/"); }, [loading, isAdmin, router]);

  function openEditor(row?: Staff) {
    setMode(row ? "edit" : "add");
    setMember(row ?? null);
    setDraft(row ? { is_active: row.is_active, permissions: [...row.permissions], categories: [...row.categories], role: row.role || "custom" } : { is_active: false, permissions: [], categories: [], role: "custom" });
    setDirectoryPage(1); setAccount(null); setMutationError(""); setNotice("");
    dialog.current?.showModal();
  }

  function closeEditor() { if (!saving.current) dialog.current?.close(); }
  function viewPosts(id: string, name: string) { setCreator({ id, name }); setPostPage(1); setTab("Post creators"); }
  function viewActivity(id: string) { setActivityFilter(id); setActivityPage(1); setTab("Activity"); }

  async function save() {
    if (saving.current || !mode) return;
    if (mode === "add" && !account) return;
    if (mode === "edit" && (!member || (draft.is_active && account?.auth_user_id !== member.auth_user_id))) return;
    saving.current = true; setBusy(true); setMutationError("");
    try {
      const adding = mode === "add";
      await request(adding ? "staff/" : "staff/" + encodeURIComponent(member!.auth_user_id) + "/", {
        method: adding ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(adding ? { auth_user_id: account!.auth_user_id, auth_page: directoryPage } :
          { ...draft, ...(draft.is_active ? { auth_page: directoryPage } : {}) }),
      });
      setNotice(adding ? "Staff added with all access disabled." : "Staff configuration saved.");
      dialog.current?.close();
      setRevision(value => value + 1);
    } catch (error) { setMutationError(errorMessage(error)); }
    finally { saving.current = false; setBusy(false); }
  }

  if (loading) return <StaffRegistrySkeleton/>;
  if (!isAdmin) return null;

  const data = registry.data;
  const counts = data?.post_counts;
  const metrics = [
    ["Total Staff", data?.total,"blue"], ["Configured Active", data?.configured_active,"green"],
    ["Inactive Staff", data ? data.total - data.configured_active : undefined,"red"],
    ["Staff Posts", counts?.total,"purple"], ["Under Review", data?.submission_counts.pending_review ?? (data ? 0 : undefined),"orange"], ["Published Submissions", data?.submission_counts.published ?? (data ? 0 : undefined),"green"],
  ] as const;

  return (
    <main className="admin-page staff-admin staff-registry-page">
      <div className="admin-shell">
        <header className="admin-topbar management-compact-header">
          <div><span className="admin-eyebrow">SHIVANYAMS TEAM MANAGEMENT</span><h1>Staff</h1><p>Manage staff permissions, post ownership and activity.</p></div>
          <div className="admin-top-actions staff-header-actions">
            <Link href="/admin" aria-label="Go back" title="Go back" className="admin-secondary-button management-back-button management-icon-back"><ArrowLeftIcon size={16} /><span className="management-back-full">Back to dashboard</span><span className="management-back-short">Back</span></Link>
            <Link href="/admin/staff/review" className="admin-secondary-button staff-header-review"><ClipboardIcon size={16}/><span>Review Queue</span><AdminNotificationCount count={notificationCounts.staff} label="pending reviews"/></Link>
            <Link href="/admin/staff/statistics" className="admin-secondary-button staff-header-statistics"><ChartBarIcon size={16}/><span>Statistics</span></Link>
            <button type="button" className="admin-primary-button staff-header-add" disabled={busy || !data} onClick={() => openEditor()}><UserPlusIcon size={16}/><span>Add Staff</span></button>
          </div>
        </header>
        <div className="staff-metrics">
          {metrics.map(([name, value, tone]) => <div className="staff-metric" key={name}><span>{name}</span><strong data-tone={tone}>{value === undefined && registry.loading ? <ManagementBone width="3ch" height="1em"/> : value === undefined ? "—" : <ResponsiveNumber value={value}/>}</strong></div>)}
        </div>
        <p className="staff-access-note">Configured staff can prepare private submissions with their assigned grants. Approval and publishing remain administrator-only. Configured active does not confirm current Auth account availability.</p>
        {notice && <p className="staff-notice" role="status">{notice}</p>}
        <section className="admin-post-panel staff-content-panel">
          <nav className="management-segmented-tabs" aria-label="Staff management sections">
            {TABS.map(item => <button type="button" key={item} aria-pressed={tab === item} onClick={() => { setTab(item); if (item === "Post creators") setCreator(null); if (item === "Activity") { setActivityFilter(null); setActivityPage(1); } }}>{item==="Staff"?<UsersIcon size={16}/>:item==="Post creators"?<FileTextIcon size={16}/>:<HistoryIcon size={16}/>}<span className="segment-label-full">{item==="Post creators"?"Post Creators":item}</span><span className="segment-label-short">{item==="Post creators"?"Creators":item}</span></button>)}
          </nav>
          {tab === "Staff" && <>
            <div className="admin-panel-heading"><div><h2 className="staff-panel-title"><UsersIcon size={18} /> Staff Members</h2><p>Manage existing accounts. Deactivation never deletes posts.</p></div></div>
            {registry.error ? <LoadingState loading={false} error={registry.error}/> : registry.loading && <><StaffRegistryRowsSkeleton kind="staff" count={staffSize}/><StaffRegistryFooterSkeleton size={staffSize}/></>}
            {data && <>
              {data.rows.length === 0 ? <div className="admin-empty">No staff on this page. Add an existing verified Auth account to get started.</div> :
                <ManagementAutoTable label="Staff members">
                  <Table.Head><Table.Row>{STAFF_REGISTRY_COLUMNS.staff.map((value,i) => <Table.HeaderCell key={value} data-column={i>=3&&i<=5?"number":undefined}>{value}</Table.HeaderCell>)}</Table.Row></Table.Head>
                  <Table.Body>{data.rows.map(row => <Table.Row key={row.auth_user_id}><Table.Cell><strong>{identityLabel(row.display_name, row.auth_user_id)}</strong></Table.Cell><Table.Cell><span className="staff-role-badge" data-tone="purple">{data.roles?.find(role => role.value === row.role)?.label || "Custom"}</span></Table.Cell><Table.Cell><span className="staff-status" data-active={row.is_active}>{row.is_active ? "Configured Active" : "Inactive"}</span></Table.Cell><Table.Cell data-column="number"><strong data-tone="blue">{row.permissions.length}</strong><small>{row.permissions.filter(value => data.implemented_permissions.includes(value)).length} implemented</small></Table.Cell><Table.Cell data-column="number" data-tone="cyan">{row.categories.length} / {data.categories.length}</Table.Cell><Table.Cell data-column="number" data-tone="green">{row.created_posts.toLocaleString("en-IN")}</Table.Cell><Table.Cell><div className="staff-row-actions"><Link className="admin-secondary-button" aria-label="Manage staff" title="Manage staff" href={"/admin/staff/"+encodeURIComponent(row.auth_user_id)+"/manage"}><SettingsIcon size={16}/><span>Manage</span></Link><button type="button" className="admin-secondary-button" aria-label="View posts" title="View posts" onClick={() => viewPosts(row.auth_user_id, row.display_name)}><FolderOpenIcon size={16}/><span>Posts</span></button><button type="button" className="admin-secondary-button" aria-label="Permission activity" title="Permission activity" onClick={() => viewActivity(row.auth_user_id)}><HistoryIcon size={16}/><span>Activity</span></button><Link className="admin-secondary-button" aria-label="Staff statistics" title="Staff statistics" href={"/admin/staff/statistics?auth_user_id=" + encodeURIComponent(row.auth_user_id)}><ChartBarIcon size={16}/><span>Statistics</span></Link></div></Table.Cell></Table.Row>)}</Table.Body>
                </ManagementAutoTable>}
              <Pagination page={data.page} total={data.total} size={data.page_size} onPage={setStaffPage} onSize={size=>{setStaffSize(size);setStaffPage(1);}} />
            </>}
          </>}
          {tab === "Post creators" && <>
            <div className="admin-panel-heading"><div><h2 className="staff-panel-title"><FolderOpenIcon size={18}/>{creator ? identityLabel(creator.name, creator.id) : "Post Creators"}</h2><p>{creator ? "Posts attributed to this original owner." : "Includes administrator posts and historical accounts."}</p></div>{creator && <button type="button" className="admin-secondary-button" onClick={() => setCreator(null)}><ArrowLeftIcon size={16}/><span>All Creators</span></button>}</div>
            {creator ? <>
              {posts.error?<LoadingState loading={false} error={posts.error}/>:posts.loading&&<><StaffRegistryRowsSkeleton kind="posts" count={postSize}/><StaffRegistryFooterSkeleton size={postSize}/></>}
              {posts.data && <>
                {posts.data.rows.length === 0 ? <div className="admin-empty">No attributed posts on this page.</div> :
                  <ManagementAutoTable label="Creator posts"><Table.Head><Table.Row>{STAFF_REGISTRY_COLUMNS.posts.map(value => <Table.HeaderCell key={value}>{value}</Table.HeaderCell>)}</Table.Row></Table.Head><Table.Body>
                    {posts.data.rows.map(row => <Table.Row key={row.id}><Table.Cell><strong className="staff-registry-post-title">{row.title_en}</strong><small className="staff-registry-post-title">/{row.slug}</small></Table.Cell><Table.Cell><CategoryLabel slug={row.category__slug}/></Table.Cell><Table.Cell><PostStatus status={row.status} active={row.is_active}/></Table.Cell><Table.Cell>{dateLabel(row.created_at)}</Table.Cell><Table.Cell><Link className="admin-secondary-button" href={"/admin/edit-post/" + encodeURIComponent(row.category__slug) + "/" + encodeURIComponent(row.slug)}><EditIcon size={14}/><span>View / Edit</span></Link></Table.Cell></Table.Row>)}
                  </Table.Body></ManagementAutoTable>}
                <Pagination page={posts.data.page} total={posts.data.total} size={posts.data.page_size} onPage={setPostPage} onSize={size=>{setPostSize(size);setPostPage(1);}} />
              </>}
            </> : <>
              {creators.error?<LoadingState loading={false} error={creators.error}/>:creators.loading&&<><StaffRegistryRowsSkeleton kind="creators" count={creatorSize}/><StaffRegistryFooterSkeleton size={creatorSize}/></>}
              {creators.data && <>
                {creators.data.rows.length === 0 ? <div className="admin-empty">No creator records on this page.</div> :
                  <ManagementAutoTable label="Post creators"><Table.Head><Table.Row>{STAFF_REGISTRY_COLUMNS.creators.map((value,i) => <Table.HeaderCell key={value} data-column={i===2?"number":undefined}>{value}</Table.HeaderCell>)}</Table.Row></Table.Head><Table.Body>
                    {creators.data.rows.map(row => <Table.Row key={row.owner_auth_id}><Table.Cell><strong>{identityLabel(row.display_name, row.owner_auth_id)}</strong></Table.Cell><Table.Cell><span data-tone={row.staff_registered?"green":"gray"}>{row.staff_registered ? "Registered Staff" : "Historical / Other Account"}</span></Table.Cell><Table.Cell data-column="number" data-tone="blue">{row.total}</Table.Cell><Table.Cell><button className="admin-secondary-button" type="button" onClick={() => viewPosts(row.owner_auth_id, row.display_name)}><FolderOpenIcon size={14}/><span>View Posts</span></button></Table.Cell></Table.Row>)}
                  </Table.Body></ManagementAutoTable>}
                <Pagination page={creators.data.page} total={creators.data.total} size={creators.data.page_size} onPage={setCreatorPage} onSize={size=>{setCreatorSize(size);setCreatorPage(1);}} />
              </>}
            </>}
          </>}
          {tab === "Activity" && <>
            <div className="admin-panel-heading"><div><h2 className="staff-panel-title"><HistoryIcon size={18}/> Permission activity</h2><p>{activityFilter ? "Showing one staff member." : "Administrator registration and configuration history."}</p></div>{activityFilter && <button type="button" className="admin-secondary-button" onClick={() => { setActivityFilter(null); setActivityPage(1); }}><ArrowLeftIcon size={16}/><span>All Activity</span></button>}</div>
            {activity.error?<LoadingState loading={false} error={activity.error}/>:activity.loading&&<><StaffRegistryRowsSkeleton kind="activity" count={activitySize}/><StaffRegistryFooterSkeleton size={activitySize}/></>}
            {activity.data && <>
              {activity.data.rows.length === 0 ? <div className="admin-empty">No configuration activity on this page.</div> :
                <div className="staff-activity-list">{activity.data.rows.map(row => <details key={row.id}><summary className="staff-audit-summary"><span className="staff-audit-icon" aria-hidden="true"><HistoryIcon size={16}/></span><span className="staff-audit-person"><strong>{identityLabel(row.staff_name, row.staff_auth_id)}</strong><small>By {identityLabel(row.actor_name, row.actor_auth_id)}</small></span><span className="staff-audit-action" data-tone={row.action==="register"?"green":"blue"}>{label(row.action)}</span><time className="staff-audit-date" dateTime={row.created_at}>{dateLabel(row.created_at)}</time><span className="staff-audit-chevron" aria-hidden="true"><ChevronDownIcon size={16}/></span></summary><div className="staff-audit-values">{[["Before", row.before], ["After", row.after]].map(([name, values]) => { const grants = values as Partial<Grants>; return <div key={String(name)} className="staff-audit-card"><h3>{String(name)}</h3><dl><div><dt>Configuration</dt><dd>{grants.is_active===undefined?"No prior configuration":<span className="staff-status" data-active={grants.is_active}>{grants.is_active?"Configured Active":"Inactive"}</span>}</dd></div><div><dt>Role</dt><dd>{grants.role?label(grants.role):"Custom (legacy)"}</dd></div><div><dt>Permissions ({grants.permissions?.length??0})</dt><dd className="staff-audit-chips">{grants.permissions?.length?grants.permissions.map(value=><span key={value}>{PERMISSION_LABELS[value]||value}</span>):"None"}</dd></div><div><dt>Categories ({grants.categories?.length??0})</dt><dd className="staff-audit-chips">{grants.categories?.length?grants.categories.map(value=><span key={value}><CategoryLabel slug={value}/></span>):"None"}</dd></div></dl></div>; })}</div></details>)}</div>}
              <Pagination page={activity.data.page} total={activity.data.total} size={activity.data.page_size} onPage={setActivityPage} onSize={size=>{setActivitySize(size);setActivityPage(1);}} />
            </>}
          </>}
        </section>

        <dialog ref={dialog} className="staff-editor" aria-labelledby="staff-editor-title" onClose={() => { setMode(null); setAccount(null); }} onCancel={event => { if (saving.current) event.preventDefault(); }}>
          <header className="staff-editor-heading"><div><h2 id="staff-editor-title">{mode === "add" ? "Add Staff" : "Manage staff"}</h2>{member && mode === "edit" && <p>{identityLabel(member.display_name, member.auth_user_id)}</p>}</div><ModalCloseButton disabled={busy} onClick={closeEditor}/></header>
          <div className="staff-editor-body">
            <fieldset disabled={busy} className="staff-editor-fieldset">
              {mode === "edit" && <>
                <label className="staff-active-option"><input type="checkbox" checked={draft.is_active} onChange={event => { setDraft(old => ({ ...old, is_active: event.target.checked })); setAccount(null); }} /> Configured active</label>
                <label className="staff-role-field">Staff role<select value={draft.role} onChange={event => { const role = event.target.value; const preset = data?.roles.find(item => item.value === role); setDraft(old => ({ ...old, role, permissions: role === "custom" ? old.permissions : (preset?.permissions ?? []).filter(value => data?.implemented_permissions.includes(value)) })); }}><option value="main_admin" disabled>Main Admin — Auth managed</option>{data?.roles.map(role => <option key={role.value} value={role.value}>{role.label}</option>)}</select></label>
                <p className="staff-access-note">Role presets do not grant Auth administrator access. Select Custom for permissions outside a preset. SEO corrections require administrator approval.</p>
                <h3 className="staff-grant-heading">Feature permissions <small>{draft.permissions.filter(value => data?.implemented_permissions.includes(value)).length} selected</small></h3>
                {[
                  { heading: "Content management", values: ["posts.create", "posts.edit_own", "posts.edit_others", "posts.import", "posts.delete_own_drafts", "posts.submit", "content_hub.access"] },
                  { heading: "Export permissions", values: ["posts.export", "posts.export_others"] },
                  { heading: "Website management", values: ["tags.manage.delegated", "contact.manage.delegated", "comments.manage.delegated", "questions.manage.delegated", "reports.manage.delegated"] },
                  { heading: "Statistics and SEO", values: ["statistics.website", "posts.statistics", "seo.correct"] },
                  { heading: "Read-only access", values: ["tags.view", "contact.summary", "comments.view", "questions.view", "reports.view"] },
                ].map(({ heading, values }) => <section key={heading}><h3>{heading}</h3><div className="staff-grant-grid">{values.filter(value => data?.implemented_permissions.includes(value) || value==="posts.export" || value==="posts.export_others").map(value => <label key={value}><input type="checkbox" checked={draft.permissions.includes(value)} disabled={!data?.implemented_permissions.includes(value) || (draft.role !== "custom" && !(data?.roles.find(role => role.value === draft.role)?.allowed_permissions ?? data?.roles.find(role => role.value === draft.role)?.permissions ?? []).includes(value) && !draft.permissions.includes(value))} onChange={() => setDraft(old => ({ ...old, permissions: toggleValue(old.permissions, value) }))} /><span>{PERMISSION_LABELS[value] || value}{!data?.implemented_permissions.includes(value)&&<small>Backend update required.</small>}</span></label>)}</div></section>)}
                {draft.permissions.some(value => !data?.implemented_permissions.includes(value)) && <p className="staff-grant-unavailable">Existing inactive legacy grants are preserved and do not provide access.</p>}
                <h3 className="staff-grant-heading">Allowed categories <small>{draft.categories.length} selected</small></h3>
                <div className="staff-grant-grid">{data?.categories.map(value => <label key={value}><input type="checkbox" checked={draft.categories.includes(value)} onChange={() => setDraft(old => ({ ...old, categories: toggleValue(old.categories, value) }))} />{label(value)}</label>)}</div>
                <p className="staff-access-note">Approval, publishing, permanent deletion and staff management remain administrator-only. Empty categories grant no content categories.</p>
              </>}
              <AccountPicker target={mode === "edit" ? member?.auth_user_id : undefined} page={directoryPage} revision={revision} enabled={mode === "add" || (mode === "edit" && draft.is_active)} selected={account} onSelect={setAccount} onPage={next => { setDirectoryPage(next); setAccount(null); }} />
            </fieldset>
            {mutationError && <div className="admin-error" role="alert">{mutationError}</div>}
          </div>
          <footer className="staff-editor-footer"><button type="button" className="admin-secondary-button" disabled={busy} onClick={closeEditor}>Cancel</button><button type="button" className="admin-primary-button" disabled={busy || !mode || (mode === "add" ? !account : !member || (draft.is_active && account?.auth_user_id !== member.auth_user_id))} onClick={() => void save()}>{mode==="add"?<UserPlusIcon size={16}/>:<CheckIcon size={16}/>}<span>{busy ? "Saving…" : mode === "add" ? "Add inactive staff" : "Save permissions"}</span></button></footer>
        </dialog>
      </div>
    </main>
  );
}
