"use client";

import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { ArrowLeftIcon, MailIcon, StocksIcon, ClipboardIcon, EyeIcon, FileTextIcon, CheckIcon, Select } from "shivanya-ui";
import { RefreshGlyph } from "./RefreshGlyph";
import "../../styles/legacy/app/admin/notifications/notifications.css";
import "./ManagementSegmentedTabs.css";

export const REVIEW_STATUS_OPTIONS = [
  {value:"all",label:"All statuses"},{value:"pending",label:"Pending review"},{value:"reviewed",label:"Reviewed"},{value:"dismissed",label:"Dismissed"},
];
export const NOTICE_TYPE_OPTIONS = [
  {value:"all",label:"All notice types"},{value:"amendment",label:"Possible amendments"},{value:"changed",label:"Changed titles"},
];
export function HubFilterIcon({kind}:{kind:"review"|"notice"}){
  return kind==="review"?<svg className="notification-filter-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="m9 12 2 2 4-4M9 17h6"/></svg>:<svg className="notification-filter-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6"/></svg>;
}
export const NOTIFICATION_TABS = [
  { id: "inbox", label: "Notification Inbox" },
  { id: "sources", label: "Source Monitoring" },
  { id: "results", label: "Collection Results" },
] as const;
export function HubTabLabel({id,label}:{id:string;label:string}){return <>{id==="inbox"?<MailIcon size={15}/>:id==="sources"?<StocksIcon size={15}/>:<ClipboardIcon size={15}/>}<span className="segment-label-full">{label}</span><span className="segment-label-short">{id==="inbox"?"Inbox":id==="sources"?"Sources":"Results"}</span></>;}
export type NotificationTab = (typeof NOTIFICATION_TABS)[number]["id"];
export const TABLE_PAGE_SIZE = 15;
const metricLabels = ["New candidates","Existing sightings","Rejected","Failed / partial sources","Other inconclusive"];
export const INBOX_COLUMNS = ["Notice","Possible categories","Source","Status","Last seen","Actions"];
const columns = {inbox:INBOX_COLUMNS,sources:["Source","Interval","Last outcome","Last successful check","Next due","Failures"],results:["Source","Outcome","Pages","New","Existing sightings","Rejected","Diagnostic"]};

function Bone({width="100%",height="12px"}:{width?:string;height?:string}={}){
  return <span aria-hidden="true" className="admin-post-placeholder notification-bone" style={{width,height}}/>;
}
export function HubCountSkeleton(){return <span className="notification-count-skeleton admin-post-skeleton" aria-hidden="true"><Bone width="22px" height="14px"/></span>;}
export function HubInboxSummarySkeleton(){return <p className="notification-inbox-summary admin-post-skeleton" aria-hidden="true"><Bone width="100%" height="12px"/></p>;}
export function HubCollectionSkeletonBody({staff=false}:{staff?:boolean}={}){
  return <div className="admin-post-skeleton" role="status" aria-label="Loading collection controls">
    {!staff&&<div className="notification-toolbar" aria-hidden="true"><div className="notification-switch-group"><span className="notification-switch"><span/></span><div className="notification-switch-copy"><strong>Automatic collection</strong><small><Bone width="180px" height="12px"/></small></div></div><button type="button" disabled className="admin-primary-button notification-fetch">Fetch All Data</button></div>}
    <div className="notification-summary"><div className="notification-summary-heading"><span className="notification-status"><Bone width="112px" height="14px"/></span><strong><Bone width="128px" height="16px"/></strong><span className="notification-finished"><Bone width="174px" height="14px"/></span></div>
    <div className="notification-metrics">{metricLabels.map(label=><div className="notification-metric" key={label}><span>{label}</span><strong><Bone width="32px" height="1em"/></strong></div>)}</div></div>
  </div>;
}
export function HubRowsSkeleton({tab="inbox",staff=false,count=TABLE_PAGE_SIZE}:{tab?:NotificationTab;staff?:boolean;count?:number}={}){
  return <div className={"admin-table-wrap "+(tab==="inbox"?"notification-inbox-scroll":"notification-source-scroll")} role="status" aria-label="Loading notification records" aria-busy="true"><table className={"admin-post-table admin-post-skeleton"+(tab==="inbox"?"":" notification-source-table")} aria-hidden="true"><thead><tr>{columns[tab].map(label=><th key={label}>{label}</th>)}</tr></thead><tbody>{Array.from({length:count},(_,i)=><tr key={i}>{columns[tab].map((label,j)=><td key={label}>{tab==="inbox"&&j===1?<div className="notification-category-list"><Bone width="66px" height="22px"/><Bone width="54px" height="22px"/></div>:tab==="inbox"&&j===5?<div className="notification-row-actions">{staff?<button type="button" disabled className="admin-secondary-button"><EyeIcon size={14}/><span>View notice</span></button>:<><button type="button" disabled className="admin-secondary-button"><FileTextIcon size={14}/><span>Review JSON</span></button><button type="button" disabled className="admin-secondary-button"><CheckIcon size={14}/><span>Mark reviewed</span></button><button type="button" disabled className="admin-secondary-button"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg><span>Dismiss</span></button></>}</div>:<Bone width={j===0?"90%":j===3?"52px":"70%"} height="12px"/>}</td>)}</tr>)}</tbody></table></div>;
}
export function HubPaginationSkeleton(){return <div className="admin-table-footer notification-pagination admin-post-skeleton" aria-hidden="true"><Bone width="180px"/><div className="admin-pagination"><ManagementPageSize value={TABLE_PAGE_SIZE} options={[10,15,25,30,50,100]} disabled onChange={()=>{}}/><ManagementPaginationNav disabled/></div></div>;}
export function ContentHubSkeleton({staff=false}:{staff?:boolean}={}){
 return <main className="admin-page notification-admin" aria-busy="true" aria-label="Loading Content Hub"><div className="admin-shell">
  <header className="admin-topbar management-compact-header"><div><span className="admin-eyebrow">SHIVANYAMS CONTENT AUTOMATION</span><h1>Content Hub</h1><p>Review unverified official notice candidates. Reviewing does not import or publish a post.</p></div><div className="admin-top-actions" aria-hidden="true"><span className="admin-secondary-button management-back-button management-icon-back"><ArrowLeftIcon size={16}/><span className="management-back-full">{staff?"Manage Site":"Back to dashboard"}</span><span className="management-back-short">Back</span></span>{staff&&<span className="admin-secondary-button management-icon-refresh"><RefreshGlyph size={16}/></span>}</div></header>
  <section className="admin-post-panel"><div className={"admin-panel-heading"+(!staff?" notification-collection-heading":"")}><div><h2>{staff?"Collection overview":"Collection controls"}</h2><p>Collect official notice candidates only. No posts are imported or published.</p></div>{!staff&&<span className="admin-secondary-button notification-collection-refresh" aria-hidden="true"><RefreshGlyph size={16}/></span>}</div><HubCollectionSkeletonBody staff={staff}/></section>
  <section className="admin-post-panel notification-tab-panel"><div className="notification-view-toolbar has-filters"><div className="notification-view-copy"><div className="notification-inbox-heading-copy"><h2>Notification inbox</h2><HubInboxSummarySkeleton/></div></div><div className="notification-tabs management-segmented-tabs" aria-hidden="true">{NOTIFICATION_TABS.map((item,i)=><button key={item.id} type="button" disabled aria-selected={i===0}><HubTabLabel id={item.id} label={item.label}/><HubCountSkeleton/></button>)}</div><div className="notification-inbox-filters"><div className="notification-filter-with-icon"><HubFilterIcon kind="review"/><Select size="sm" fullWidth disabled aria-label="Review status" value="pending" options={REVIEW_STATUS_OPTIONS}/></div><div className="notification-filter-with-icon"><HubFilterIcon kind="notice"/><Select size="sm" fullWidth disabled aria-label="Notice type" value="all" options={NOTICE_TYPE_OPTIONS}/></div></div></div>
   <HubRowsSkeleton staff={staff}/><HubPaginationSkeleton/>
  </section>
 </div></main>;
}
