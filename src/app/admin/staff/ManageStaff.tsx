"use client";

import { ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, ClipboardIcon, FolderOpenIcon, StocksIcon, ChevronLeftIcon, ChevronRightIcon, CheckIcon, Select } from "shivanya-ui";
import { AdminLoadingSkeleton } from "../../../components/admin/AdminLoadingSkeleton";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { adminFetch } from "../admin-utils";
import "../../../styles/legacy/app/admin/admin.css";
import "../../../styles/legacy/app/admin/staff/staff.css";
import "@/components/admin/ManagementSegmentedTabs.css";

type Grants = { is_active: boolean; permissions: string[]; categories: string[]; role: string };
type RolePreset = { value: string; label: string; permissions: string[]; allowed_permissions?: string[] };
type Staff = Grants & { auth_user_id: string; display_name: string; created_posts: number };
type Page<T> = { page: number; page_size: number; total: number; rows: T[] };
type Registry = Page<Staff> & { roles: RolePreset[]; configured_active: number; permissions: string[]; implemented_permissions: string[]; categories: string[]; post_counts: Record<string, number>; submission_counts: Record<string, number> };
type Account = { auth_user_id: string; display_name: string; email: string; registered: boolean };
type Directory = { available: boolean; reason?: string; page: number; has_next: boolean; rows: Account[] };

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


function label(value: string) {
  return value.replaceAll("_", " ").replaceAll("-", " ").replace(/\b\w/g, letter => letter.toUpperCase());
}
function identityLabel(name: string, id: string) { return name || (id ? "Account " + id : "Unknown creator"); }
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


const STATISTICS_LEVELS = [
 {value:"statistics.website",label:"Level 1 — Basic",description:"Existing website statistics."},
 {value:"statistics.website.standard",label:"Level 2 — Standard",description:"Extended website analytics (dashboard upgrade pending)."},
 {value:"statistics.website.advanced",label:"Level 3 — Advanced",description:"Admin-style aggregate analytics (dashboard upgrade pending)."},
];
const isStatisticsLevel = (value:string) => STATISTICS_LEVELS.some(level=>level.value===value);

const FEATURES = [
 ["Tags","tags.view","tags.manage.delegated","View tags and post counts","Rename and delete permitted tags"],
 ["Contact","contact.summary","contact.manage.delegated","View message statistics only","Read messages and send replies"],
 ["Comments","comments.view","comments.manage.delegated","View comments and replies","Moderate comments and reply"],
 ["Questions","questions.view","questions.manage.delegated","View public questions and answers","Submit and update answers"],
 ["Reports","reports.view","reports.manage.delegated","View reports and statuses","Review and dismiss reports"],
];
function toggleGrant(values:string[],value:string){
 const next=toggleValue(values,value);
 if(!next.includes(value))return next;
 const pair=FEATURES.find(([,read,write])=>read===value||write===value);
 return pair?next.filter(v=>v!==(pair[1]===value?pair[2]:pair[1])):next;
}
export default function ManageStaff({id}:{id:string}){
 const {user,loading}=useAuth(); const router=useRouter(); const isAdmin=user?.roles?.includes("admin")===true;
 const [loaded,setLoaded]=useState<{registry:Registry;member:Staff}|null>(null);
 const [draft,setDraft]=useState<Grants|null>(null);
 const [error,setError]=useState(""); const [busy,setBusy]=useState(false); const saving=useRef(false);
 const [directoryPage,setDirectoryPage]=useState(1); const [account,setAccount]=useState<Account|null>(null);
 const [tab,setTab]=useState("Permissions");
 useEffect(()=>{if(!loading&&!isAdmin)router.replace("/");},[loading,isAdmin,router]);
 useEffect(()=>{if(!isAdmin)return;const controller=new AbortController();void(async()=>{try{let page=1;while(!controller.signal.aborted){const registry=await request<Registry>("staff/?page="+page,{signal:controller.signal});const member=registry.rows.find(row=>row.auth_user_id===id);if(member){if(!controller.signal.aborted){setLoaded({registry,member});setDraft({is_active:member.is_active,permissions:[...member.permissions],categories:[...member.categories],role:member.role||"custom"});}return;}if(page*registry.page_size>=registry.total)throw new Error("Staff member not found.");page++;}}catch(e){if(!controller.signal.aborted)setError(errorMessage(e));}})();return()=>controller.abort();},[id,isAdmin]);
 const sameValues=(a:string[],b:string[])=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
 const hasChanges=!!draft&&!!loaded&&(draft.is_active!==loaded.member.is_active||draft.role!==(loaded.member.role||"custom")||!sameValues(draft.permissions,loaded.member.permissions)||!sameValues(draft.categories,loaded.member.categories));
 const canSave=!!draft&&hasChanges&&!busy&&(!draft.is_active||account?.auth_user_id===id);
 async function save(){if(!draft||saving.current||!loaded||!canSave)return;saving.current=true;setBusy(true);setError("");try{await request("staff/"+encodeURIComponent(id)+"/",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({...draft,...(draft.is_active?{auth_page:directoryPage}:{})})});router.push("/admin/staff");}catch(e){setError(errorMessage(e));}finally{saving.current=false;setBusy(false);}}
 if(loading)return <AdminLoadingSkeleton fullPage/>;if(!isAdmin)return null;
 const data=loaded?.registry;
 const selectedLevel=STATISTICS_LEVELS.find(level=>draft?.permissions.includes(level.value));
 const allowedLevels=STATISTICS_LEVELS.filter(level=>data?.implemented_permissions.includes(level.value)&&(draft?.role==="custom"||data?.roles.find(role=>role.value===draft?.role)?.permissions.includes(level.value)));
 function setStatisticsLevel(value:string){
   if(value&&!allowedLevels.some(level=>level.value===value))return;
   setDraft(old=>old?{...old,permissions:[...old.permissions.filter(permission=>!isStatisticsLevel(permission)),...(value?[value]:[])]}:old);
 }

 function grant(value:string,description?:string){if(!draft||!data)return null;const supported=data.implemented_permissions.includes(value);const isExport=value==="posts.export"||value==="posts.export_others";if(!supported&&!isExport)return null;const role=data.roles.find(role=>role.value===draft.role);return <label key={value}><input type="checkbox" role="switch" className="staff-modern-switch" checked={draft.permissions.includes(value)} disabled={!supported||(draft.role!=="custom"&&!(role?.allowed_permissions??role?.permissions??[]).includes(value)&&!draft.permissions.includes(value))} onChange={()=>setDraft(old=>old?{...old,permissions:toggleGrant(old.permissions,value)}:old)}/><span>{PERMISSION_LABELS[value]||value}{description&&<small className="staff-manage-description">{description}</small>}{!supported&&<small className="staff-manage-description">Backend update required.</small>}</span></label>;}
 function accessText(read:string,write:string){return !draft?.is_active?"Inactive — no access":draft.permissions.includes(write)?"View and manage":draft.permissions.includes(read)?"Read-only access":"No access";}
 return <main className="admin-page staff-admin"><div className="admin-shell staff-manage-page"><header className="admin-topbar management-compact-header"><div><span className="admin-eyebrow">SHIVANYAMS STAFF MANAGEMENT</span><h1>Manage Staff</h1><p>Configure role, permissions and assigned categories.</p></div><div className="admin-top-actions"><Link href="/admin/staff" aria-label="Back to Staff" title="Back to Staff" className="admin-secondary-button management-back-button management-icon-back"><ArrowLeftIcon size={16}/><span className="management-back-full">Back to Staff</span><span className="management-back-short">Back</span></Link></div></header>
 {error&&<div className="admin-error" role="alert">{error}</div>}
 {!draft||!loaded||!data?(!error&&<AdminLoadingSkeleton/>):<fieldset disabled={busy} className="staff-editor-fieldset"><section className="admin-post-panel staff-manage-profile staff-profile-compact"><div className="staff-profile-row"><div className="staff-manage-identity"><span className="staff-manage-avatar" aria-hidden="true">{identityLabel(loaded.member.display_name,id).split(/\s+/).slice(0,2).map(v=>v[0]?.toUpperCase()).join("")}</span><div className="staff-profile-name"><div className="staff-profile-name-line"><h2>{identityLabel(loaded.member.display_name,id)}</h2><span className="staff-status" data-active={draft.is_active}>{draft.is_active?"Active":"Inactive"}</span></div><p>Staff member</p></div></div><div className="staff-profile-role"><label className="staff-role-field">Staff role<Select value={draft.role} options={[{value:"main_admin",label:"Main Admin — Auth managed",disabled:true},...data.roles.map(role=>({value:role.value,label:role.label}))]} onChange={e=>{const role=e.target.value;if(role==="main_admin")return;setDraft({...draft,role,permissions:role==="custom"?draft.permissions:(data.roles.find(p=>p.value===role)?.permissions??[]).filter(v=>data.implemented_permissions.includes(v))});}}/></label></div><div className="staff-profile-access"><span className="staff-profile-label">Account access</span><label className="staff-active-option"><input type="checkbox" role="switch" className="staff-modern-switch" checked={draft.is_active} onChange={e=>{setDraft({...draft,is_active:e.target.checked});setAccount(null);}}/><span>{draft.is_active?"Enabled":"Disabled"}</span></label></div></div><p className="staff-access-note staff-profile-note"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7h.01"/></svg><span>Custom adds permissions. Auth admin access is unchanged.</span></p></section>
 <section className="admin-post-panel"><nav className="management-segmented-tabs" aria-label="Manage staff sections">{["Permissions","Categories","Overview"].map(t=><button key={t} type="button" aria-pressed={tab===t} onClick={()=>setTab(t)}>{t==="Permissions"?<ClipboardIcon size={16}/>:t==="Categories"?<FolderOpenIcon size={16}/>:<StocksIcon size={16}/>}<span>{t}</span></button>)}</nav><div className="staff-manage-inner">
 {tab==="Permissions"&&<><h3>Content management</h3><div className="staff-grant-grid">{["posts.create","posts.edit_own","posts.edit_others","posts.import","posts.delete_own_drafts","posts.submit","content_hub.access"].map(v=>grant(v))}</div><h3>Export permissions</h3><div className="staff-grant-grid">{grant("posts.export","Use Export Manager and download own posts and submissions.")}{grant("posts.export_others","Download individual active published posts in assigned categories. Also unlocks published scope in Export Manager when both permissions are enabled.")}</div><h3>Website management</h3><div className="staff-manage-grid">{FEATURES.map(([name,read,write,rd,wd])=><section className="staff-manage-feature" key={name}><h3>{name}</h3><div className="staff-grant-grid">{grant(read,rd)}{grant(write,wd)}</div><p className="staff-access-note">{accessText(read,write)}{draft.is_active&&draft.permissions.includes(write)&&name!=="Contact"?" · Assigned categories only":""}</p></section>)}</div><h3>Statistics and SEO</h3><section className="staff-manage-feature"><div className="staff-grant-grid"><label><input type="checkbox" role="switch" className="staff-modern-switch" checked={!!selectedLevel} disabled={!selectedLevel&&!allowedLevels.length} onChange={e=>setStatisticsLevel(e.target.checked?(allowedLevels[0]?.value??""):"")}/><span>View website statistics<small className="staff-manage-description">Website-wide analytics, separate from My Statistics.</small></span></label></div>{selectedLevel&&<label className="staff-role-field">Website statistics level<Select value={selectedLevel.value} options={STATISTICS_LEVELS.map(level=>({value:level.value,label:level.label,disabled:!allowedLevels.some(allowed=>allowed.value===level.value)}))} onChange={e=>setStatisticsLevel(e.target.value)}/><small className="staff-manage-description">{selectedLevel.description}</small></label>}{allowedLevels.length<3&&<p className="staff-access-note">Select Custom role to configure additional statistics levels.</p>}</section><div className="staff-grant-grid">{grant("posts.statistics","Access statistics for permitted individual posts.")}{grant("seo.correct")}</div>{draft.permissions.includes("posts.export")&&<p className="staff-access-note">Export Manager and published JSON access are separately controlled. Other contributors’ private drafts and unpublished administrator revisions remain excluded.</p>}{draft.permissions.some(v=>!data.implemented_permissions.includes(v))&&<p className="staff-grant-unavailable">Existing inactive legacy grants are preserved and do not provide access.</p>}</>}
 {tab==="Categories"&&<><h3>Allowed categories ({draft.categories.length})</h3><div className="staff-grant-grid">{data.categories.map(v=><label key={v}><input type="checkbox" role="switch" className="staff-modern-switch" checked={draft.categories.includes(v)} onChange={()=>setDraft({...draft,categories:toggleValue(draft.categories,v)})}/>{label(v)}</label>)}</div><p className="staff-access-note">Empty categories grant no content categories.</p></>}
 {tab==="Overview"&&<><h3>Configured website access</h3><div className="staff-manage-summary"><strong>Website Statistics</strong><span>{!draft.is_active?"Inactive — no access":selectedLevel?.label??"No access"}</span></div>{FEATURES.map(([name,read,write])=><div className="staff-manage-summary" key={name}><strong>{name}</strong><span>{accessText(read,write)}</span></div>)}<p className="staff-access-note">Actual access also depends on Auth account eligibility and assigned categories.</p></>}
 </div></section><section className="admin-post-panel staff-manage-inner"><AccountPicker target={id} page={directoryPage} revision={0} enabled={draft.is_active} selected={account} onSelect={setAccount} onPage={next=>{setDirectoryPage(next);setAccount(null);}}/><p className="staff-access-note">Approval, publishing, permanent deletion and staff management remain administrator-only.</p><p className="staff-access-note" role="status">{!hasChanges?"No unsaved changes.":draft.is_active&&account?.auth_user_id!==id?"Select the verified account before saving.":"Unsaved changes ready to save."}</p><div className="admin-top-actions"><Link href="/admin/staff" className="admin-secondary-button">Cancel</Link><button type="button" className="admin-primary-button" disabled={!canSave} onClick={()=>void save()}><CheckIcon size={16}/>{busy?"Saving…":"Save permissions"}</button></div></section></fieldset>}
 </div></main>;
}
