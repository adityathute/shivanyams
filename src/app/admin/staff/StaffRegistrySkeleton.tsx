"use client";

import { ArrowLeftIcon, ChartBarIcon, ClipboardIcon, FileTextIcon, FolderOpenIcon, HistoryIcon, SettingsIcon, Table, UserPlusIcon, UsersIcon } from "shivanya-ui";
import { ManagementAutoTable } from "@/components/admin/ManagementAutoTable";
import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import "../../../styles/legacy/app/admin/staff/staff.css";
import "@/components/admin/ManagementSegmentedTabs.css";

export const STAFF_REGISTRY_COLUMNS = {
  staff:["Staff Member","Role","Configuration","Permissions","Categories","Created Posts","Actions"],
  creators:["Creator","Registry","Created Posts","Action"],
  posts:["Post","Category","Status","Created","Action"],
} as const;
const labels=["Total Staff","Configured Active","Inactive Staff","Staff Posts","Under Review","Published Submissions"];
function Bone({long=false}:{long?:boolean}) {
  return <span className={"admin-post-placeholder staff-registry-bone"+(long?" is-long":"")} aria-hidden="true"/>;
}
export function StaffRegistryFooterSkeleton({size=15}:{size?:number}) {
  return <div className="admin-table-footer staff-pagination" aria-hidden="true"><span>— results</span><div className="admin-pagination"><ManagementPageSize value={size} options={[10,15,25,30,50,100]} disabled onChange={()=>{}}/><ManagementPaginationNav disabled/></div></div>;
}
export function StaffRegistryRowsSkeleton({kind,count=15}:{kind:keyof typeof STAFF_REGISTRY_COLUMNS|"activity";count?:number}) {
  if(kind==="activity")return <div className="staff-activity-list" aria-busy="true">{Array.from({length:count},(_,i)=><div className="staff-audit-summary" key={i}><span className="staff-audit-icon"><HistoryIcon size={16}/></span><span className="staff-audit-person"><Bone long/><Bone/></span><Bone/><Bone long/></div>)}</div>;
  const headings=STAFF_REGISTRY_COLUMNS[kind];
  return <ManagementAutoTable label="Loading staff records" loading><Table.Head><Table.Row>{headings.map(label=><Table.HeaderCell key={label}>{label}</Table.HeaderCell>)}</Table.Row></Table.Head><Table.Body>{Array.from({length:count},(_,i)=><Table.Row key={i}>{headings.map((label,j)=><Table.Cell key={label}>{label==="Actions"?<div className="staff-row-actions">{[SettingsIcon,FolderOpenIcon,HistoryIcon,ChartBarIcon].map((Icon,k)=><button key={k} type="button" className="admin-secondary-button" disabled><Icon size={16}/></button>)}</div>:<><Bone long={j===0||label==="Created"}/>{label==="Post"&&<Bone long/>}{label==="Permissions"&&<Bone/>}</>}</Table.Cell>)}</Table.Row>)}</Table.Body></ManagementAutoTable>;
}
export function StaffRegistrySkeleton() {
  return <main className="admin-page staff-admin staff-registry-page" aria-label="Loading staff management" aria-busy="true"><div className="admin-shell"><header className="admin-topbar management-compact-header"><div><span className="admin-eyebrow">SHIVANYAMS TEAM MANAGEMENT</span><h1>Staff</h1><p>Manage staff permissions, post ownership and activity.</p></div><div className="admin-top-actions staff-header-actions"><button type="button" disabled className="admin-secondary-button management-back-button management-icon-back"><ArrowLeftIcon size={16}/><span className="management-back-full">Back to dashboard</span><span className="management-back-short">Back</span></button><button disabled type="button" className="admin-secondary-button staff-header-review"><ClipboardIcon size={16}/><span>Review Queue</span></button><button disabled type="button" className="admin-secondary-button staff-header-statistics"><ChartBarIcon size={16}/><span>Statistics</span></button><button disabled type="button" className="admin-primary-button staff-header-add"><UserPlusIcon size={16}/><span>Add Staff</span></button></div></header><div className="staff-metrics">{labels.map(label=><div className="staff-metric" key={label}><span>{label}</span><strong><Bone/></strong></div>)}</div><p className="staff-access-note">Configured staff can prepare private submissions with their assigned grants. Approval and publishing remain administrator-only. Configured active does not confirm current Auth account availability.</p><section className="admin-post-panel staff-content-panel"><nav className="management-segmented-tabs" aria-label="Staff management sections">{["Staff","Post Creators","Activity"].map((item,i)=><button disabled type="button" key={item} aria-pressed={i===0}>{i===0?<UsersIcon size={16}/>:i===1?<FileTextIcon size={16}/>:<HistoryIcon size={16}/>}<span className="segment-label-full">{item}</span><span className="segment-label-short">{i===1?"Creators":item}</span></button>)}</nav><div className="admin-panel-heading"><div><h2 className="staff-panel-title"><UsersIcon size={18}/> Staff Members</h2><p>Manage existing accounts. Deactivation never deletes posts.</p></div><button disabled type="button" className="admin-secondary-button staff-welcome-preview-button"><UserPlusIcon size={16}/><span>Preview Welcome</span></button></div><StaffRegistryRowsSkeleton kind="staff"/><StaffRegistryFooterSkeleton/></section></div></main>;
}
