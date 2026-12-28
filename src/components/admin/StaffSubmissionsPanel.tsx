"use client";
import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { ManagementPageSkeleton, ManagementFilterSkeleton, StaffReviewPanelSkeleton, StaffReviewRowsSkeleton, StaffReviewPaginationSkeleton } from "./ManagementPageSkeleton";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";

import { postExportFilename } from "../../lib/post-export-filename";

import { ModalCloseButton } from "./ModalCloseButton";
import { useEffect, useRef, useState } from "react";
import { formatAuthorName } from "../../lib/format-author-name";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { previewHref, safeDashboardReturn } from "../../lib/preview-navigation";
import { AdminNotificationCount } from "./AdminNotificationCount";
import { useAuth } from "shivanya-auth";
import { ChevronDownIcon, ChevronUpIcon, ConfirmDialog, EyeIcon, ArrowLeftIcon, ClipboardIcon, ChevronLeftIcon, ChevronRightIcon, Input, Select, PlusIcon, EditIcon, FileTextIcon } from "shivanya-ui";
import StaffDocumentEditor from "./StaffDocumentEditor";
import { ImportPostButton } from "./PostTransfer";
import { StaffLoadingFooter } from "./AdminLoadingSkeleton";
import { PostTableSkeleton } from "./PostManagementTable";
import { StaffCategoryBadge, StaffStatusBadge, staffDate } from "../staff/StaffPostBadges";
import { API_URL } from "../portal/category/CategoryGrid";
import { adminFetch } from "../../app/admin/admin-utils";
import "../../styles/legacy/app/admin/admin.css";
import "../../styles/legacy/app/staff/staff-submissions.css";
import "../../styles/legacy/app/staff/staff-document-editor.css";

type Entry = { outdated?:boolean; pending_admin_version_id?: number | null; revision_conflict?: {message:string} | null; discarded?: boolean; updated_at?: string; source?: string; id: number; author_auth_id: string; author_label?: string; title: string; slug: string; category: string; status: string; content_version?: string; live_version?: string | null; revision: number; target_post_id: number | null; published_post_id: number | null; review_note: string; document?: unknown; events?: { id:number; content_version?:string; actor_auth_id: string; actor_label?: string; action: string; revision: number; note: string; created_at: string }[] };
type Listing = { rows: Entry[]; total: number; page_size: number; counts: Record<string, number> };
type Config = { configured_permissions: string[]; categories: string[] };
const statuses = ["all", "draft", "pending_review", "changes_requested", "approved", "rejected", "published", "outdated"];
const label = (value: string) => value.replaceAll("_", " ").replaceAll("-", " ");
const filterLabel = (value:string) => value==="all"?"All statuses":label(value).replace(/\b\w/g,letter=>letter.toUpperCase());
const message = (error: unknown) => error instanceof Error ? error.message : "Request failed.";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await adminFetch(API_URL + "/" + path, init);
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) throw new Error(data ? JSON.stringify(data, null, 2) : "Request failed (" + response.status + ")");
  return data as T;
}
function json(method: string, body: unknown): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

export default function StaffSubmissionsPanel({ admin = false }: { admin?: boolean }) {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <ManagementPageSkeleton kind={admin?"staffReview":"mySubmissions"} staff={!admin}/>;
  if (!isAuthenticated || !user || (admin && !user.roles?.includes("admin"))) return <main className="admin-page"><div className="admin-shell">Access unavailable. <Link href="/">Website</Link></div></main>;
  return <Workspace key={String(user.id)} admin={admin} />;
}

function Workspace({ admin }: { admin: boolean }) {
  const router=useRouter();
  const endpoint = admin ? "admin/staff-submissions/" : "staff/submissions/";
  const [config, setConfig] = useState<Config | null>(null);
  const [listing, setListing] = useState<Listing | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize,setPageSize]=useState(15);
  const [filter, setFilter] = useState(admin ? "pending_review" : "all");
  const [query,setQuery] = useState("");
  const [author,setAuthor] = useState("");
  const [category,setCategory] = useState("");
  const [revision, refresh] = useState(0);
  const [listingRefreshing,setListingRefreshing]=useState(false);
  const [selected, setSelected] = useState<Entry | null>(null);
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");
  const [target, setTarget] = useState<number | null>(null);
  const [baseToken, setBaseToken] = useState("");
  const [mode, setMode] = useState<"detail" | "new" | null>(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmation,setConfirmation] = useState<"withdraw"|"discard"|"publish"|"approve_publish"|"reopen"|null>(null);
  const [notice, setNotice] = useState("");
  const [autoImport,setAutoImport]=useState(false);
  const lock = useRef(false);
  const initialized = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [originalDraft,setOriginalDraft] = useState("");
  const [unsavedConfirm,setUnsavedConfirm] = useState(false);
  const dirty = !admin && (mode==="new"||mode==="detail") && draft!==originalDraft;
  useEffect(()=>{if(!dirty)return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[dirty]);
  useEffect(()=>{const status=new URLSearchParams(window.location.search).get("status");if(status&&statuses.includes(status))queueMicrotask(()=>setFilter(status));},[]);
  function loadDraft(value:string){setDraft(value);setOriginalDraft(value);}
  function closeEditor(){if(dirty){dialog.current?.close();setUnsavedConfirm(true);}else dialog.current?.close();}

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const grants = admin ? null : await request<Config>("staff/dashboard/", { signal: controller.signal });
        const data = await request<Listing>(endpoint + "?" + new URLSearchParams({page:String(page),page_size:String(pageSize),status:filter,...(admin?{q:query,author,category}:{})}), { signal: controller.signal });
        if (controller.signal.aborted) return;
        setConfig(grants); setListing(data); setError(""); setListingRefreshing(false);
        if (!initialized.current) {
          initialized.current = true;
          const params = new URLSearchParams(window.location.search);
          const submission = Number(params.get("submission"));
          const id = Number(params.get("target"));
          if (submission > 0 && Number.isSafeInteger(submission)) {
            const item = await request<Entry>(endpoint + submission + "/", {signal:controller.signal});
            if (!controller.signal.aborted) {
              if(!admin && !params.has("json") && item.status!=="pending_review" && ["draft","changes_requested"].includes(item.status)){router.replace(previewHref("/staff/editor?submission="+item.id,safeDashboardReturn(params.get("back"),true,"/staff/submissions"),params.get("sidebar_status")??undefined,Number(params.get("sidebar_page")||1)));return;}
              setSelected(item); loadDraft(JSON.stringify(item.document,null,2)); setMode("detail");
              if (!admin && params.has("edit") && item.status==="pending_review") setConfirmation("withdraw");
              else dialog.current?.showModal();
            }
          } else if (grants && id > 0 && Number.isSafeInteger(id)) {
            if(!params.has("json")){router.replace(previewHref("/staff/editor?target="+id,safeDashboardReturn(params.get("back"),true,"/staff/submissions")));return;}
            const source = await request<{ document: unknown; base_token: string }>("staff/revision-source/" + id + "/", { signal: controller.signal });
            if (!controller.signal.aborted) {
              setTarget(id); setBaseToken(source.base_token); loadDraft(JSON.stringify(source.document, null, 2)); setMode("new"); dialog.current?.showModal();
            }
          } else if (params.has("new") && grants?.configured_permissions.includes("posts.create")) {
            if(!params.has("json")){router.replace("/staff/editor");return;}
            setTarget(null); loadDraft(JSON.stringify({ schema_version: "1.0", category: grants.categories[0] ?? "", post: { title_en: "", slug: "" } }, null, 2)); setMode("new"); dialog.current?.showModal();
          } else if (params.has("import") && grants?.configured_permissions.includes("posts.import")) {
            setAutoImport(true);
          }
        }
      } catch (failure) {
        if (!controller.signal.aborted) { setListing(null); setConfig(null); setError(message(failure)); setListingRefreshing(false); }
      }
    }
    void load();
    return () => controller.abort();
  }, [admin, endpoint, page, pageSize, filter, revision, query, author, category,router]);

  async function confirmRowAction(item: Entry, action: "withdraw"|"discard") {
    if (admin || lock.current) return;
    lock.current=true; setBusy(true); setError("");
    try {
      const latest=await request<Entry>(endpoint+item.id+"/");
      if(latest.discarded || (action==="discard" ? !["draft","changes_requested"].includes(latest.status) || !config?.configured_permissions.includes("posts.delete_own_drafts") : latest.status!=="pending_review")) throw new Error("This action is no longer available.");
      setSelected(latest); setMode("detail"); setFormError(""); setConfirmation(action);
    } catch(failure){setError(message(failure));}
    finally{lock.current=false;setBusy(false);}
  }
  async function open(id: number) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try {
      const data = await request<Entry>(endpoint + id + "/");
      if(!admin && ["draft","changes_requested"].includes(data.status)){router.push("/staff/editor?submission="+data.id);return;}
      setSelected(data); loadDraft(JSON.stringify(data.document, null, 2)); setNote(""); setFormError(""); setMode("detail"); dialog.current?.showModal();
    } catch (failure) { setError(message(failure)); }
    finally { lock.current = false; setBusy(false); }
  }
  async function act(action: string) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setFormError(""); setNotice("");
    try {
      if (mode === "new") {
        const created=await request<Entry>(endpoint, json("POST", { document: JSON.parse(draft), ...(target ? { target_post_id: target, base_token: baseToken } : {}) }));
        if(action==="preview"){setOriginalDraft(draft);dialog.current?.close();router.push(previewHref("/staff/preview/submission/"+created.id,"/staff/submissions"));return;}
      } else if (selected) {
        const body = { revision: selected.revision, action:action==="preview"?"save":action, ...(admin ? { note, ...(["publish","approve_publish"].includes(action) && selected.pending_admin_version_id ? {preserve_admin_draft:selected.pending_admin_version_id}: {}) } : action === "save" || action === "preview" ? { document: JSON.parse(draft) } : {}) };
        await request(endpoint + selected.id + "/", json("PATCH", body));
        if(action==="withdraw"&&!admin){dialog.current?.close();const params=new URLSearchParams(window.location.search);router.replace(previewHref("/staff/editor?submission="+selected.id,safeDashboardReturn(params.get("back"),true,"/staff/submissions"),params.get("sidebar_status")??undefined,Number(params.get("sidebar_page")||1)));return;}
        if(action==="preview"){setOriginalDraft(draft);dialog.current?.close();router.push(previewHref("/staff/preview/submission/"+selected.id,admin?"/admin/staff/review":"/staff/submissions"));return;}
      }
      setNotice(action==="discard"?"Draft deleted successfully.":action==="withdraw"?"Submission withdrawn successfully.":["publish","approve_publish"].includes(action)?"Approved submission published.":"Submission updated successfully.");
      setOriginalDraft(draft);dialog.current?.close(); refresh(value => value + 1);
    } catch (failure) { setFormError(message(failure)); setError(message(failure)); }
    finally { lock.current = false; setBusy(false); }
  }

  const grants = config?.configured_permissions ?? [];
  const preparing = selected?.target_post_id ? grants.some(value => value === "posts.edit_own" || value === "posts.edit_others") :
    selected?.source === "manual" ? grants.includes("posts.create") :
    selected?.source === "json" || selected?.source === "zip" ? grants.includes("posts.import") :
    grants.includes("posts.create") && grants.includes("posts.import");
  const editable = !admin && selected && !selected.revision_conflict && ["draft", "changes_requested"].includes(selected.status);
  const canEdit = Boolean(editable && preparing);
  async function exportDraft() {
    if (!selected || lock.current) return;
    lock.current = true; setBusy(true); setFormError("");
    try {
      const document = await request<unknown>(endpoint + selected.id + "/export/");
      const url = URL.createObjectURL(new Blob([JSON.stringify(document, null, 2)], { type: "application/json" }));
      const anchor = window.document.createElement("a");
      anchor.href = url; anchor.download = postExportFilename({categories:[selected.category],count:1,slug:selected.slug,scope:"submission",extension:"json"}); anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (failure) { setFormError(message(failure)); }
    finally { lock.current = false; setBusy(false); }
  }
  const canSubmit = config?.configured_permissions.includes("posts.submit");
  return <main className={"admin-page staff-submissions"+(!admin?" staff-my-submissions":"")}><div className="admin-shell">
    <header className="admin-topbar management-compact-header"><div><span className="admin-eyebrow">SHIVANYAMS</span><h1>{admin ? "Staff Review Queue" : "My Submissions"}</h1><p>{admin ? "Review the exact proposal before approving and publishing." : "Private drafts and review feedback. Nothing publishes without admin approval."}</p></div><div className="admin-top-actions"><Link href={admin ? "/admin/staff" : "/staff"} aria-label="Go back" title="Go back" className="admin-secondary-button management-back-button management-icon-back"><ArrowLeftIcon size={16}/><span className="management-back-full">{admin?"Back to Staff":"Back to Manage Site"}</span><span className="management-back-short">Back</span></Link></div></header>
    {notice && <div className="staff-submission-notice" role="status"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/></svg><span>{notice}</span><button type="button" aria-label="Dismiss message" onClick={()=>setNotice("")}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>}{error && <pre className="admin-error" role="alert">{error}</pre>}
    {!listing&&!error&&admin&&<StaffReviewPanelSkeleton pageSize={pageSize} filter={filter} query={query} category={category} author={author}/>}
    {!listing&&!error&&!admin&&<section className="admin-post-panel"><div className="submission-toolbar"><div className="submission-toolbar-heading"><div><h2>{admin?"Review submissions":"My submissions"}</h2><p>Loading submissions…</p></div><button aria-label="Refresh" title="Refresh" className="admin-secondary-button workspace-panel-refresh" type="button" disabled={busy||listingRefreshing} aria-busy={listingRefreshing} onClick={() => {setListingRefreshing(true);refresh(value => value + 1);}}><RefreshGlyph size={16} spinning={listingRefreshing}/></button></div><div className={"submission-filters"+(admin?" submission-filters-admin":"")}>{admin?<ManagementFilterSkeleton count={5} search/>:<span className="admin-post-placeholder staff-loading-placeholder staff-loading-control"/>}</div>{!admin&&<div className="submission-shortcuts">{Array.from({length:3},(_,i)=><span key={i} className="admin-post-placeholder staff-loading-placeholder staff-loading-control"/>)}</div>}</div><PostTableSkeleton variant="submissions" staff={!admin} actions={admin ? 2 : 3}/><StaffLoadingFooter/></section>}
    {listing && <section className="admin-post-panel">
      <div className="submission-toolbar">
        <div className="submission-toolbar-heading"><div><h2><ClipboardIcon size={18}/> {admin?"Review submissions":"My submissions"} {admin&&<AdminNotificationCount count={listing.counts.pending_review} label="pending reviews"/>}</h2><p>{listing.total} matching submissions</p></div><button aria-label="Refresh" title="Refresh" className="admin-secondary-button workspace-panel-refresh" type="button" disabled={busy||listingRefreshing} aria-busy={listingRefreshing} onClick={() => {setListingRefreshing(true);refresh(value => value + 1);}}><RefreshGlyph size={16} spinning={listingRefreshing}/></button></div>
        <div className={"submission-filters"+(admin?" submission-filters-admin":"")}>
          {admin&&<ManagementSearch label="Search submissions" placeholder="Search title or slug" value={query} onValueChange={value=>{setQuery(value);setPage(1);}}/>}
          <Select label={admin?"Status":undefined} aria-label="Status" fullWidth value={filter} options={statuses.map(value=>({value,label:filterLabel(value)+(value!=="all"?" ("+(listing.counts[value]??0)+")":"")}))} onChange={event=>{setFilter(event.target.value);setPage(1);}}/>
          {admin&&<><Select label="Category" fullWidth value={category} options={[{value:"",label:"All categories"},...["jobs","schemes","exams","admit-cards","results","guides","videos","tools"].map(value=>({value,label:filterLabel(value)}))]} onChange={event=>{setCategory(event.target.value);setPage(1);}}/><Input label="Staff ID" placeholder="Filter by staff ID" value={author} onChange={event=>{setAuthor(event.target.value);setPage(1);}}/></>}
          {admin&&<button type="button" className="admin-secondary-button submission-clear-filters" disabled={!query&&!author&&!category&&filter==="pending_review"} onClick={()=>{setQuery("");setAuthor("");setCategory("");setFilter("pending_review");setPage(1);}}>Reset filters</button>}
        </div>
        {!admin && <div className="submission-shortcuts"><button type="button" className="admin-secondary-button" onClick={()=>{setFilter("changes_requested");setPage(1);}} aria-pressed={filter==="changes_requested"}>Feedback ({listing.counts.changes_requested??0})</button><button type="button" className="admin-secondary-button" onClick={()=>{setFilter("approved");setPage(1);}} aria-pressed={filter==="approved"}>Approved ({listing.counts.approved??0})</button><button type="button" className="admin-secondary-button" onClick={()=>{setFilter("published");setPage(1);}} aria-pressed={filter==="published"}>Published Contributions ({listing.counts.published??0})</button></div>}
        {!admin && <div className="submission-create-actions">{config?.configured_permissions.includes("posts.create") && <button type="button" className="admin-primary-button" onClick={()=>router.push("/staff/editor")}><PlusIcon size={16}/><span>Add New Post</span></button>}
        {config?.configured_permissions.includes("posts.import") && <ImportPostButton staff initialCategory={config.categories[0]??"jobs"} allowedCategories={config.categories} autoOpen={autoImport} disabled={busy} onImportComplete={()=>refresh(value=>value+1)}/>}</div>}
      </div>
      {admin&&listingRefreshing?<StaffReviewRowsSkeleton count={listing.rows.length||pageSize}/>:listing.rows.length === 0 ? <div className="admin-empty submission-empty"><ClipboardIcon size={30}/><strong>{admin&&filter==="pending_review"&&!query&&!author&&!category?"No pending reviews":"No submissions found"}</strong><p>{admin&&filter==="pending_review"&&!query&&!author&&!category?"New staff proposals will appear here when submitted for review.":"Try another status or adjust the filters."}</p></div> : <div className="admin-table-wrap submission-table-wrap" role="region" aria-label="Submissions" tabIndex={0}><table className={admin?"admin-post-table submission-table":"admin-post-table admin-post-table-stable admin-management-table staff-compact-management-table"}><thead><tr><th>Post</th><th>Category</th><th>Status</th><th>Last Changed</th><th>Actions</th></tr></thead><tbody>{listing.rows.map(item => <tr key={item.id}><td><div className="admin-post-select-row"><div><strong>{item.title}</strong><small>/{item.slug} · {item.target_post_id ? "Revision" : "New post"}{admin ? " · " + formatAuthorName(item.author_label, "Unknown Staff") : ""}</small></div></div></td><td><StaffCategoryBadge category={item.category}/></td><td><StaffStatusBadge status={item.status} version={item.content_version} liveVersion={item.live_version} outdated={item.outdated}/></td><td>{staffDate(item.updated_at)}</td><td><div className="admin-row-actions"><Link href={admin ? "/admin/preview/submission/" + item.id : "/staff/preview/submission/" + item.id}><EyeIcon size={14}/><span>Preview</span></Link><button disabled={busy} type="button" onClick={() => void open(item.id)}>{!admin&&["draft","changes_requested"].includes(item.status)?<><EditIcon size={14}/><span>Edit</span></>:<><FileTextIcon size={14}/><span>View</span></>}</button>{!admin && ["draft","changes_requested"].includes(item.status) && <Link href={"/staff/submissions?submission="+item.id+"&json=1"} onClick={()=>{initialized.current=false;refresh(value=>value+1);}}><FileTextIcon size={14}/><span>JSON</span></Link>}{!admin&&!item.discarded&&["draft","changes_requested"].includes(item.status)&&grants.includes("posts.delete_own_drafts")&&<button type="button" className="danger" disabled={busy} onClick={()=>void confirmRowAction(item,"discard")}>Delete</button>}{!admin&&!item.discarded&&item.status==="pending_review"&&<button type="button" disabled={busy} onClick={()=>void confirmRowAction(item,"withdraw")}>Withdraw</button>}</div></td></tr>)}</tbody></table></div>}
      {admin&&listingRefreshing?<StaffReviewPaginationSkeleton pageSize={pageSize}/>:<div className="admin-table-footer"><span>{listing.total?(page-1)*listing.page_size+1:0}–{Math.min(page*listing.page_size,listing.total)} of {listing.total} results</span><div className="admin-pagination"><ManagementPageSize value={pageSize} options={[10,15,25,30,50,100]} onChange={size=>{setPageSize(size);setPage(1);}}/><ManagementPaginationNav page={page} pages={Math.max(1,Math.ceil(listing.total/listing.page_size))} onPage={setPage}/></div></div>}
    </section>}
    <dialog ref={dialog} className="submission-dialog staff-editor-dialog" onCancel={event => { if (lock.current||dirty){event.preventDefault();if(!lock.current)closeEditor();} }} aria-labelledby="submission-heading">
      <header><h2 id="submission-heading">{mode === "new" ? target ? "Propose revision" : "Add New Post" : selected?.title}</h2><ModalCloseButton disabled={busy} onClick={closeEditor}/></header>
      <div className="submission-body">
        {selected && mode === "detail" && <><p><StaffStatusBadge status={selected.status} version={selected.content_version} liveVersion={selected.live_version} outdated={selected.outdated}/> · Author: {formatAuthorName(selected.author_label, "Unknown Staff")}</p>{selected.review_note && <p>Review feedback: {selected.review_note}</p>}{selected.revision_conflict && <p role="status">{selected.revision_conflict.message} <Link href={(admin?"/admin/preview/submission/":"/staff/preview/submission/")+selected.id}>Compare Changes</Link></p>}{admin && selected.pending_admin_version_id && <p role="status">A competing administrator draft exists. Publication will preserve it in history.</p>}</>}
        {<StaffDocumentEditor key={(mode ?? "") + ":" + (selected?.id ?? target ?? "new")} value={draft} onChange={setDraft} categories={config?.categories ?? []} disabled={busy || (mode === "detail" && !canEdit)} categoryLocked={Boolean(target || mode === "detail")} admin={admin} />}
        {admin && selected && ["pending_review", "approved"].includes(selected.status) && <label>Administrator feedback<textarea rows={3} maxLength={4000} value={note} disabled={busy} onChange={event => setNote(event.target.value)} /></label>}
        {selected?.events?.length && mode === "detail" ? <details className="seo-audit-disclosure"><summary><span>Review history</span><span className="seo-disclosure-icons" aria-hidden="true"><ChevronDownIcon size={14} className="seo-disclosure-down"/><ChevronUpIcon size={14} className="seo-disclosure-up"/></span></summary>{selected.events.map((event, index) => <p key={index}>{label(event.action)} · v{event.content_version ?? "—"} · {formatAuthorName(event.actor_label)} · {new Date(event.created_at).toLocaleString()} {event.note} · <Link href={(admin?"/admin/preview/submission/":"/staff/preview/submission/")+selected.id+"?event="+event.id}>Preview</Link></p>)}</details> : null}
        {formError && <pre className="admin-error" role="alert">{formError}</pre>}
      </div>
      <footer>
        {mode==="new"&&!admin&&<button type="button" className="admin-secondary-button staff-editor-preview-action" disabled={busy} onClick={()=>void act("preview")}><EyeIcon size={16} decorative/> Save &amp; Preview</button>}
        {mode==="detail"&&selected&&(canEdit&&dirty?<button type="button" className="admin-secondary-button staff-editor-preview-action" disabled={busy} onClick={()=>void act("preview")}><EyeIcon size={16} decorative/> Save &amp; Preview</button>:<Link className="admin-secondary-button staff-editor-preview-action" href={(admin?"/admin/preview/submission/":"/staff/preview/submission/")+selected.id}><EyeIcon size={16} decorative/> Preview</Link>)}
        {mode === "new" && <button className="admin-primary-button" type="button" disabled={busy} onClick={()=>void act("create")}>Save private draft</button>}
        {mode === "detail" && !admin && selected && grants.includes("posts.export") && <button type="button" className="admin-secondary-button" disabled={busy} onClick={() => void exportDraft()}>Export JSON</button>}
        {mode === "detail" && !admin && selected && preparing && ["pending_review"].includes(selected.status) && <button type="button" className="admin-secondary-button" disabled={busy} onClick={() => { dialog.current?.close();setConfirmation("withdraw"); }}>Withdraw for editing</button>}
        {mode === "detail" && canEdit && <><button className="admin-secondary-button" type="button" disabled={busy} onClick={() => void act("save")}>Save draft</button>{canSubmit && <button className="admin-primary-button" type="button" disabled={busy || draft !== JSON.stringify(selected?.document, null, 2)} onClick={() => void act("submit")}>Submit for review</button>}</>}
        {mode === "detail" && !admin && selected && !selected.discarded && ["draft","changes_requested"].includes(selected.status) && grants.includes("posts.delete_own_drafts") && <button className="admin-secondary-button" type="button" disabled={busy} onClick={() => { dialog.current?.close();setConfirmation("discard"); }}>Delete</button>}
        {mode === "detail" && admin && selected?.status === "pending_review" && <><button className="admin-secondary-button" type="button" disabled={busy || !note.trim()} onClick={() => void act("request_changes")}>Request changes</button><button className="admin-secondary-button" type="button" disabled={busy || !note.trim()} onClick={() => void act("reject")}>Reject</button><button className="admin-primary-button" type="button" disabled={busy || !!selected.revision_conflict} onClick={() => void act("approve")}>Approve</button><button className="admin-primary-button" type="button" disabled={busy || !!selected.revision_conflict} onClick={()=>{dialog.current?.close();setConfirmation("approve_publish");}}>Approve &amp; Publish</button></>}
        {mode === "detail" && admin && selected?.status === "approved" && <><button className="admin-secondary-button" type="button" disabled={busy || !note.trim()} onClick={() => void act("request_changes")}>Request changes</button><button className="admin-primary-button" type="button" disabled={busy || !!selected.revision_conflict} onClick={() => { dialog.current?.close();setConfirmation("publish"); }}>Publish</button><button className="admin-secondary-button" type="button" disabled={busy || !note.trim()} onClick={()=>{dialog.current?.close();setConfirmation("reopen");}}>Reopen Review</button></>}
      </footer>
    </dialog>
    <ConfirmDialog open={unsavedConfirm} title="Discard unsaved changes?" message="Your last saved revision is safe. Unsaved edits will be lost." confirmText="Discard changes" cancelText="Keep editing" onCancel={()=>{setUnsavedConfirm(false);dialog.current?.showModal();}} onConfirm={()=>{setUnsavedConfirm(false);setDraft(originalDraft);setMode(null);}}/>
    <ConfirmDialog open={confirmation!==null} title={confirmation==="withdraw"?"Withdraw submission?":confirmation==="discard"?"Delete private submission?":confirmation==="reopen"?"Reopen review?":confirmation==="approve_publish"?"Approve and publish?":"Publish submission?"} message={confirmation==="withdraw"?"Withdraw this submission from review before editing? It must be submitted and approved again.":confirmation==="discard"?"Delete this private submission? History and published content will be preserved.":confirmation==="reopen"?"Invalidate the existing approval and return this revision to review?":selected?.pending_admin_version_id?"Publish the selected staff revision? The competing administrator draft remains in version history.":"Publish this submission to the public website?"} confirmText={confirmation==="withdraw"?"Withdraw":confirmation==="discard"?"Delete":confirmation==="reopen"?"Reopen":confirmation==="approve_publish"?"Approve & Publish":"Publish"} cancelText="Cancel" variant={confirmation==="discard"?"danger":undefined} loading={busy} onCancel={()=>{setConfirmation(null);}} onConfirm={()=>{const action=confirmation;setConfirmation(null);if(action)void act(action);}}/>
  </div></main>;
}
