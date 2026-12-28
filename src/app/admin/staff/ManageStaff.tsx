"use client";

import { StaffCategoryBadge } from "@/components/staff/StaffPostBadges";
import { ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, ClipboardIcon, StocksIcon, ShieldCheckIcon, QuestionMarkCircleIcon, GovernmentJobIcon, GovernmentSchemeIcon, ExaminationIcon, AdmitCardIcon, ResultIcon, GuideIcon, VideoIcon, ToolsIcon, FileTextIcon, DownloadIcon, TagIcon, MailIcon, MessagesIcon,  ReportIcon, ChevronLeftIcon, ChevronRightIcon, CheckIcon, Select } from "shivanya-ui";
import { ManageStaffSkeleton, StaffAccountRowsSkeleton } from "./ManageStaffSkeleton";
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
  return error ? <div className="admin-error" role="alert">{error}</div> : loading ? <StaffAccountRowsSkeleton/> : null;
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
    <div className="staff-account-picker-heading"><h3><ClipboardIcon size={16}/>{target ? "Verify existing account" : "Choose an existing Auth account"}</h3><p>Active, email-verified non-admin accounts only.</p></div>
    <LoadingState loading={state.loading} error={state.error} />
    {data && !data.available && <div className="admin-error" role="alert">{data.reason || "Auth directory unavailable."}</div>}
    {data?.available && <>
      {rows.length === 0 && <p>No matching eligible accounts on this directory page.</p>}
      {rows.map(row => <label className="staff-account-option" key={row.auth_user_id}>
        <input type="radio" name="staff-auth-account" checked={selected?.auth_user_id === row.auth_user_id} onChange={() => onSelect(row)} />
        <span className="staff-account-avatar" aria-hidden="true">{identityLabel(row.display_name,row.auth_user_id).split(/\s+/).slice(0,2).map(v=>v[0]?.toUpperCase()).join("")}</span><span><strong>{identityLabel(row.display_name, row.auth_user_id)}</strong><small>{row.email}</small></span>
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
const CONTENT_GRANTS=["posts.create","posts.edit_own","posts.edit_others","posts.import","posts.delete_own_drafts","posts.submit","content_hub.access"];
const EXPORT_GRANTS=["posts.export","posts.export_others"];
const FEATURE_ICONS=[TagIcon,MailIcon,MessagesIcon,QuestionMarkCircleIcon,ReportIcon];
const CATEGORY_ICONS:Record<string,typeof TagIcon>={jobs:GovernmentJobIcon,schemes:GovernmentSchemeIcon,exams:ExaminationIcon,"admit-cards":AdmitCardIcon,results:ResultIcon,guides:GuideIcon,videos:VideoIcon,tools:ToolsIcon};
function StaffCategoryLabel({category}:{category:string}){
 const Icon=CATEGORY_ICONS[category]??TagIcon;
 return <span className="staff-category-label" data-category={category}><Icon size={15}/><StaffCategoryBadge category={category}/></span>;
}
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
 if(loading)return <ManageStaffSkeleton/>;if(!isAdmin)return null;
 if((!draft||!loaded)&&!error)return <ManageStaffSkeleton/>;
 const data=loaded?.registry;
 const selectedLevel=STATISTICS_LEVELS.find(level=>draft?.permissions.includes(level.value));
 const allowedLevels=STATISTICS_LEVELS.filter(level=>data?.implemented_permissions.includes(level.value)&&(draft?.role==="custom"||data?.roles.find(role=>role.value===draft?.role)?.permissions.includes(level.value)));
 function setStatisticsLevel(value:string){
   if(value&&!allowedLevels.some(level=>level.value===value))return;
   setDraft(old=>old?{...old,permissions:[...old.permissions.filter(permission=>!isStatisticsLevel(permission)),...(value?[value]:[])]}:old);
 }

 const visibleGrant=(value:string)=>!!data?.implemented_permissions.includes(value)||EXPORT_GRANTS.includes(value);
 const permissionSlots=[...CONTENT_GRANTS,...EXPORT_GRANTS,...FEATURES.flatMap(([,read,write])=>[read,write]),"posts.statistics","seo.correct"].filter(visibleGrant);
 const hasStatistics=!!selectedLevel||STATISTICS_LEVELS.some(level=>data?.implemented_permissions.includes(level.value));
 const totalPermissions=permissionSlots.length+Number(hasStatistics);
 const enabledPermissions=permissionSlots.filter(value=>draft?.permissions.includes(value)&&data?.implemented_permissions.includes(value)).length+Number(hasStatistics&&!!selectedLevel&&!!data?.implemented_permissions.includes(selectedLevel.value));
 function grant(value:string,description?:string,compact=false){
   if(!draft||!data||!visibleGrant(value))return null;
   const supported=data.implemented_permissions.includes(value);
   const role=data.roles.find(role=>role.value===draft.role);
   const name=PERMISSION_LABELS[value]||value;
   return <div key={value} className={"staff-permission-control"+(compact?" staff-permission-switch-only":"")}>
     {!compact&&<span className="staff-permission-label">{name}</span>}
     
     {!supported&&<small className="staff-permission-unavailable">Backend update required</small>}
     <input type="checkbox" role="switch" aria-label={name} title={description} className="staff-modern-switch" checked={draft.permissions.includes(value)} disabled={!supported||(draft.role!=="custom"&&!(role?.allowed_permissions??role?.permissions??[]).includes(value)&&!draft.permissions.includes(value))} onChange={()=>setDraft(old=>old?{...old,permissions:toggleGrant(old.permissions,value)}:old)}/>
   </div>;
 }
 function accessText(read:string,write:string){return !draft?.is_active?"Inactive — no access":draft.permissions.includes(write)?"View and manage":draft.permissions.includes(read)?"Read-only access":"No access";}
 return <main className="admin-page staff-admin"><div className="admin-shell staff-manage-page"><header className="admin-topbar management-compact-header"><div><span className="admin-eyebrow">SHIVANYAMS STAFF MANAGEMENT</span><h1>Manage Staff</h1><p>Configure role, permissions and assigned categories.</p></div><div className="admin-top-actions"><Link href="/admin/staff" aria-label="Back to Staff" title="Back to Staff" className="admin-secondary-button management-back-button management-icon-back"><ArrowLeftIcon size={16}/><span className="management-back-full">Back to Staff</span><span className="management-back-short">Back</span></Link></div></header>
 {error&&<div className="admin-error" role="alert">{error}</div>}
 {!draft||!loaded||!data?null:<fieldset disabled={busy} className="staff-editor-fieldset"><section className="admin-post-panel staff-manage-profile staff-profile-compact"><div className="staff-profile-row"><div className="staff-manage-identity"><span className="staff-manage-avatar" aria-hidden="true">{identityLabel(loaded.member.display_name,id).split(/\s+/).slice(0,2).map(v=>v[0]?.toUpperCase()).join("")}</span><div className="staff-profile-name"><div className="staff-profile-name-line"><h2>{identityLabel(loaded.member.display_name,id)}</h2><span className="staff-status" data-active={draft.is_active}>{draft.is_active?"Active":"Inactive"}</span></div><p>Staff member</p></div></div><div className="staff-profile-role"><label className="staff-role-field">Staff role<Select value={draft.role} options={[{value:"main_admin",label:"Main Admin — Auth managed",disabled:true},...data.roles.map(role=>({value:role.value,label:role.label}))]} onChange={e=>{const role=e.target.value;if(role==="main_admin")return;setDraft({...draft,role,permissions:role==="custom"?draft.permissions:(data.roles.find(p=>p.value===role)?.permissions??[]).filter(v=>data.implemented_permissions.includes(v))});}}/></label></div><div className="staff-profile-access"><span className="staff-profile-label">Account access</span><label className="staff-active-option"><input type="checkbox" role="switch" className="staff-modern-switch" checked={draft.is_active} onChange={e=>{setDraft({...draft,is_active:e.target.checked});setAccount(null);}}/><span>{draft.is_active?"Enabled":"Disabled"}</span></label></div></div><p className="staff-access-note staff-profile-note"><span>Custom adds permissions. Auth admin access is unchanged.</span></p></section>
 <section className="admin-post-panel staff-permissions-panel"><div className="staff-permissions-toolbar"><nav className="management-segmented-tabs" aria-label="Manage staff sections">{["Permissions","Categories","Overview"].map(t=><button key={t} type="button" aria-pressed={tab===t} onClick={()=>setTab(t)}>{t==="Permissions"?<ShieldCheckIcon size={16}/>:t==="Categories"?<TagIcon size={16}/>:<StocksIcon size={16}/>}<span>{t}</span></button>)}</nav>{tab==="Permissions"&&<div className="staff-permission-counts" aria-label="Configured permission controls"><span>Total <strong>{totalPermissions}</strong></span><span>Enabled <strong>{enabledPermissions}</strong></span><span>Disabled <strong>{totalPermissions-enabledPermissions}</strong></span></div>}</div><div className="staff-manage-inner staff-permissions-body">
 {tab==="Permissions"&&<>
 <section className="staff-permission-section">
 <h3><FileTextIcon size={16}/> Content management <small>{CONTENT_GRANTS.filter(v=>data.implemented_permissions.includes(v)&&draft.permissions.includes(v)).length}/{CONTENT_GRANTS.filter(visibleGrant).length} enabled</small></h3>
 <div className="staff-permission-grid">{CONTENT_GRANTS.map(v=>grant(v))}</div>
 </section>
 <section className="staff-permission-section">
 <h3><DownloadIcon size={16}/> Export permissions <small>{EXPORT_GRANTS.filter(v=>data.implemented_permissions.includes(v)&&draft.permissions.includes(v)).length}/{EXPORT_GRANTS.length} enabled</small></h3>
 <div className="staff-permission-grid staff-permission-two">{grant("posts.export","Use Export Manager and download own posts and submissions.")}{grant("posts.export_others","Download individual active published posts in assigned categories. Also unlocks published scope in Export Manager when both permissions are enabled.")}</div>
 </section>
 <section className="staff-permission-section">
 <h3><StocksIcon size={16}/> Website management</h3>
 <div className="staff-permission-matrix">
 <div className="staff-permission-matrix-header"><span>Module</span><span>View</span><span>Manage</span><span>Effective access</span><span>Scope</span></div>
 {FEATURES.map(([name,read,write,rd,wd],i)=>{const Icon=FEATURE_ICONS[i];const access=accessText(read,write);return <div className="staff-permission-matrix-row" key={name}><div className="staff-permission-module"><Icon size={16}/><span>{name}</span><small className="staff-permission-mobile-access" data-access={access}>{access}</small></div><div className="staff-permission-matrix-control">{grant(read,rd,true)}</div><div className="staff-permission-matrix-control">{grant(write,wd,true)}</div><span className="staff-permission-effective" data-access={access}>{access}</span><small className="staff-permission-scope">{name==="Contact"?"Contact messages":"Assigned categories"}</small></div>;})}
 </div>
 </section>
 <section className="staff-permission-section">
 <h3><StocksIcon size={16}/> Statistics and SEO</h3>
 <div className="staff-stat-grant"><div className="staff-permission-control"><span className="staff-permission-label">View website statistics</span><input type="checkbox" role="switch" aria-label="View website statistics" title="Website-wide analytics, separate from My Statistics." className="staff-modern-switch" checked={!!selectedLevel} disabled={!selectedLevel&&!allowedLevels.length} onChange={e=>setStatisticsLevel(e.target.checked?(allowedLevels[0]?.value??""):"")}/></div>{selectedLevel&&<div className="staff-stat-grant-level"><Select aria-label="Website statistics level" value={selectedLevel.value} options={STATISTICS_LEVELS.map(level=>({value:level.value,label:level.label,disabled:!allowedLevels.some(allowed=>allowed.value===level.value)}))} onChange={e=>setStatisticsLevel(e.target.value)}/></div>}</div>
 {allowedLevels.length<3&&<p className="staff-access-note">Select Custom role to configure additional statistics levels.</p>}
 <div className="staff-permission-grid staff-permission-two">{grant("posts.statistics","Access statistics for permitted individual posts.")}{grant("seo.correct")}</div>
 </section>
 {draft.permissions.includes("posts.export")&&<p className="staff-access-note staff-permission-note">Export access is separate. Other contributors’ private drafts and unpublished admin revisions remain excluded.</p>}
 {draft.permissions.some(v=>!data.implemented_permissions.includes(v))&&<p className="staff-grant-unavailable">Existing inactive legacy grants are preserved and do not provide access.</p>}</>}
 {tab==="Categories"&&<><h3 className="staff-category-heading">Allowed categories <small>{draft.categories.length}/{data.categories.length} enabled</small></h3><div className="staff-grant-grid staff-category-grid">{data.categories.map(v=><label key={v}><input type="checkbox" role="switch" className="staff-modern-switch" checked={draft.categories.includes(v)} onChange={()=>setDraft({...draft,categories:toggleValue(draft.categories,v)})}/><StaffCategoryLabel category={v}/></label>)}</div><p className="staff-access-note">Empty categories grant no content categories.</p></>}
 {tab==="Overview"&&<>
 <h3 className="staff-category-heading">Configured access overview <small>Draft configuration</small></h3>
 <div className="staff-overview-metrics">{[{name:"Permission controls",value:totalPermissions,tone:"total"},{name:"Enabled grants",value:enabledPermissions,tone:"enabled"},{name:"Disabled grants",value:totalPermissions-enabledPermissions,tone:"disabled"},{name:"Assigned categories",value:draft.categories.length+"/"+data.categories.length,tone:"total"}].map(item=><div className="staff-overview-metric" key={item.name}><span>{item.name}</span><strong data-tone={item.tone}>{item.value}</strong></div>)}</div>
 <div className="staff-overview-grid staff-overview-identity">{[{name:"Staff role",value:data.roles.find(r=>r.value===draft.role)?.label??label(draft.role)},{name:"Account access",value:draft.is_active?"Active":"Inactive"}].map(item=><div className="staff-overview-card" key={item.name}><span className="staff-overview-icon"><ClipboardIcon size={16}/></span><div className="staff-overview-copy"><strong>{item.name}</strong><span className="staff-overview-status" data-access={item.value}>{item.value}</span></div></div>)}</div>
 {([{name:"Content management",Icon:FileTextIcon,keys:CONTENT_GRANTS},{name:"Export permissions",Icon:DownloadIcon,keys:EXPORT_GRANTS},{name:"Post statistics and SEO",Icon:StocksIcon,keys:["posts.statistics","seo.correct"]}]).map(({name,Icon,keys})=><section className="staff-permission-section" key={name}><h3><Icon size={16}/>{name}</h3><div className="staff-overview-grants">{keys.filter(visibleGrant).map(key=>{const access=!draft.is_active?"Inactive — no access":!data.implemented_permissions.includes(key)?"Unavailable":draft.permissions.includes(key)?"Enabled":"Disabled";return <div className="staff-overview-grant" key={key}><span>{PERMISSION_LABELS[key]||key}</span><span data-access={access}>{access}</span></div>;})}</div></section>)}
 <section className="staff-permission-section"><h3><StocksIcon size={16}/>Website management and statistics</h3><div className="staff-overview-grid">{[{name:"Website Statistics",Icon:StocksIcon,access:!draft.is_active?"Inactive — no access":selectedLevel?(data.implemented_permissions.includes(selectedLevel.value)?selectedLevel.label:"Unavailable"):"No access"},...FEATURES.map(([name,read,write],i)=>({name,Icon:FEATURE_ICONS[i],access:accessText(read,write)}))].map(({name,Icon,access})=><div className="staff-overview-card" key={name}><span className="staff-overview-icon"><Icon size={16}/></span><div className="staff-overview-copy"><strong>{name}</strong><span className="staff-overview-status" data-access={access} data-level={access.startsWith("Level ")}>{access}</span></div></div>)}</div></section>
 <section className="staff-permission-section"><h3><TagIcon size={16}/>Assigned categories <small>{draft.categories.length}/{data.categories.length}</small></h3><div className="staff-overview-grants staff-category-overview">{data.categories.map(v=><div className="staff-overview-grant" key={v}><StaffCategoryLabel category={v}/><span data-access={!draft.is_active?"Inactive — no access":draft.categories.includes(v)?"Enabled":"Disabled"}>{!draft.is_active?"Inactive":draft.categories.includes(v)?"Allowed":"Not allowed"}</span></div>)}</div></section>
 {draft.permissions.some(v=>!data.implemented_permissions.includes(v))&&<p className="staff-grant-unavailable">Existing inactive legacy grants are preserved and do not provide access.</p>}<p className="staff-access-note">Access depends on Auth eligibility and assigned categories. Changes shown here are not saved until Save permissions is selected.</p></>}

 </div></section><section className="admin-post-panel staff-manage-inner staff-permission-save-panel" data-account-active={draft.is_active}><AccountPicker target={id} page={directoryPage} revision={0} enabled={draft.is_active} selected={account} onSelect={setAccount} onPage={next=>{setDirectoryPage(next);setAccount(null);}}/><div className="staff-permission-save-footer"><p className="staff-access-note" role="status" data-changed={hasChanges}>{!hasChanges?"No unsaved changes.":draft.is_active&&account?.auth_user_id!==id?"Select the verified account before saving.":"Unsaved changes ready to save."}</p><div className="admin-top-actions"><Link href="/admin/staff" className="admin-secondary-button">Cancel</Link><button type="button" className="admin-primary-button" disabled={!canSave} onClick={()=>void save()}><CheckIcon size={16}/>{busy?"Saving…":"Save permissions"}</button></div></div></section></fieldset>}
 </div></main>;
}
