import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { ArrowLeftIcon, DownloadIcon, Select, TagIcon } from "shivanya-ui";
import "./seo-correction-queue.css";
import "./AdsenseReadiness.css";
import { SeoReviewQueueSkeleton } from "./SeoReviewQueueLayout";
import "../../styles/legacy/app/admin/tags/tags.css";
import { ContentHubSkeleton } from "./ContentHubSkeleton";
import { TagsRowsSkeleton, TagsFiltersSkeleton, TagsPaginationSkeleton } from "./TagsLoadingSkeleton";
import { RefreshGlyph } from "./RefreshGlyph";
import { StaffListSkeleton, StaffReportSkeleton, StaffLoadingFooter } from "./AdminLoadingSkeleton";
import { PostTableSkeleton } from "./PostManagementTable";
import { StatisticsCardGrid } from "../../app/admin/statistics/StatisticsCardGrid";
import { RECORD_METRICS, STATISTICS_SECTIONS } from "../../app/admin/statistics/statistics-navigation";
import type { CSSProperties } from "react";

const pages = {
  tags:{eyebrow:"SHIVANYAMS CONTENT MANAGEMENT",title:"Manage Tags",description:"Rename or delete tags used across jobs, schemes, articles and other content.",panel:"All tags",note:"Changes apply to every post using the tag.",metrics:["Total tags"],filters:2,columns:["Tag","Posts","Actions"]},
  contact:{eyebrow:"SHIVANYAMS COMMUNITY",title:"Contact & Feedback",description:"Read website enquiries and feedback, then reply directly to the sender by email.",panel:"Inbox",note:"All submissions are stored in the portal database.",metrics:["Total messages","New","Replied"],filters:3,columns:["Type","Sender","User","Content","Subject","Category","Status","Received","Action"]},
  comments:{eyebrow:"SHIVANYAMS COMMUNITY",title:"Comments & Replies",description:"Review community discussions and reply to community members.",panel:"Community Discussions",note:"Monitor community conversations and manage member comments and replies.",metrics:["Total comments","Total replies"],filters:3,columns:["Type","Content","Author","Post","Status","Date","Reactions","Actions"]},
  questions:{eyebrow:"SHIVANYAMS COMMUNITY",title:"Questions",description:"Review questions submitted by visitors and publish official answers in the post FAQ.",panel:"Post Questions",note:"Review and answer submitted questions.",metrics:["Total questions","Awaiting answer","Answered"],filters:2,columns:["Question","Post","Asked by","Language","Helpful","Status","Date","Action"]},
  reports:{eyebrow:"SHIVANYAMS COMMUNITY",title:"Reports",description:"Review and manage reports submitted against posts, comments, and replies.",panel:"Report activity",note:"Review report reasons, related discussions, and take action on open reports.",metrics:["Total reports","Posts reported","Comments reported","Replies reported"],filters:3,columns:["ID","Reason","Reported item","Reported content","User","Status","Date","Actions"]},
  hub:{eyebrow:"SHIVANYAMS CONTENT AUTOMATION",title:"Content Hub",description:"Review unverified official notice candidates. Reviewing does not import or publish a post.",panel:"Notification inbox",note:"",metrics:[],filters:2,columns:["Notice","Possible categories","Source","Status","Last seen","Actions"]},
  staff:{eyebrow:"SHIVANYAMS TEAM MANAGEMENT",title:"Staff",description:"Manage staff permissions, post ownership and activity.",panel:"Staff members",note:"Manage existing accounts. Deactivation never deletes posts.",metrics:["Total staff","Configured active","Inactive staff","Staff posts","Under review","Published submissions"],filters:0,columns:["Staff member","Role","Configuration","Permissions","Categories","Created posts","Actions"]},
  staffReview:{eyebrow:"SHIVANYAMS",title:"Staff Review Queue",description:"Review the exact proposal before approving and publishing.",panel:"Review submissions",note:"",metrics:[],filters:5,columns:["Post","Staff","Category","Status","Version","Updated","Actions"]},
  mySubmissions:{eyebrow:"SHIVANYAMS",title:"My Submissions",description:"Private drafts and review feedback. Nothing publishes without admin approval.",panel:"My submissions",note:"",metrics:[],filters:1,columns:["Post","Category","Status","Version","Updated","Actions"]},
  staffStatistics:{eyebrow:"SHIVANYAMS STAFF REPORTS",title:"Staff Statistics",description:"All registered and historical staff contributions",panel:"",note:"",metrics:[],filters:0,columns:[]},
  statistics:{eyebrow:"SHIVANYAMS CONTENT MANAGEMENT",title:"Statistics",description:"Website performance, audience and content activity.",panel:"",note:"",metrics:[],filters:0,columns:[]},
  adsense:{eyebrow:"SHIVANYAMS SEO MANAGEMENT",title:"AdSense Readiness Audit",description:"Publisher policy readiness and editorial evidence.",panel:"Readiness overview",note:"Saved content findings, not a Google approval score. No automatic audit.",metrics:["Total posts","High priority","Review required","Stale evidence","Not checked","Manual review"],filters:3,columns:[]},
  seoReview:{eyebrow:"SHIVANYAMS SEO MANAGEMENT",title:"SEO Review Queue",description:"Review SEO-only corrections without changing post content versions.",panel:"SEO Review Queue",note:"Separate metadata changes, preserving the content version.",metrics:[],filters:1,columns:[]},
};
type Kind=keyof typeof pages;
export function ManagementBone({width="100%",height="10px"}:{width?:string;height?:string}={}){
  return <span className="admin-post-skeleton management-bone-wrap" aria-hidden="true"><span className="admin-post-placeholder management-bone" style={{width,height}}/></span>;
}
export function ManagementFilterSkeleton({count,search=false}:{count:number;search?:boolean}){
  return <div className="management-skeleton-filters" aria-hidden="true">{Array.from({length:count},(_,i)=>i===0&&search?<ManagementSearch key={i} disabled aria-label="Search" placeholder="Search..."/>:<ManagementBone key={i} height="34px"/>)}</div>;
}
function Metrics({labels}:{labels:string[]}){
  return <div className="management-skeleton-metrics" style={{"--management-columns":Math.min(labels.length,6)} as CSSProperties}>{labels.map(label=><div className="management-skeleton-metric" key={label}><ManagementBone width="48px" height="20px"/><small>{label}</small></div>)}</div>;
}
export function ReadinessMetricsSkeleton(){
  return <div className="audit-summary admin-post-skeleton" role="status" aria-label="Loading readiness overview">{pages.adsense.metrics.map(label=><div className="audit-stat" key={label}><small>{label}</small><ManagementBone width="48px" height="24px"/></div>)}</div>;
}
export function ManagementRowsSkeleton({kind}:{kind:Kind}){
  const page=pages[kind];
  if(page.columns.length)return <div className="management-table-skeleton"><StaffListSkeleton headings={page.columns} count={6}/></div>;
  return <div className="management-card-skeleton" role="status" aria-label="Loading records">{kind==="adsense"&&<><div className="management-skeleton-tabs"><span>Post findings</span><span>Website checks</span><span>Policy references</span></div><ManagementFilterSkeleton count={3} search/></>}{Array.from({length:4},(_,i)=><div className="management-skeleton-record" key={i}><div><ManagementBone width="70%" height="13px"/><ManagementBone width="32%"/></div><ManagementBone width="52px" height="20px"/></div>)}{kind==="adsense"&&<StaffLoadingFooter/>}</div>;
}
const mainStatistics = [
 ["Total Website Views","website"],["Unique Visitors","website"],["Total Registered Users","users"],["Registered Visitors","users"],["Anonymous Visitors","users"],["New Registrations","users"],["Newsletter Subscribers","content"],["Active Visitors — Last 5 Min","website"],
] as const;
const additionalStatistics = RECORD_METRICS.filter(([key])=>!["website_views","website_visitors","users","subscribers"].includes(key)).map(([,label,type])=>[label,type] as const);
function StatisticsLoadingGrid({label,items}:{label:string;items:readonly (readonly [string,string])[]}){
  return <StatisticsCardGrid className="statistics-metric-grid admin-post-skeleton" label={label}>{items.map(([name,type])=><article key={name} className={"statistics-metric statistics-metric-"+type}><div className="statistics-metric-body"><span className="statistics-card-label">{name}</span><strong className="statistics-card-value"><ManagementBone width="65px" height="24px"/></strong><ManagementBone width="90%"/><ManagementBone width="55%"/></div></article>)}</StatisticsCardGrid>;
}
export function ManagementPageSkeleton({kind,staff=false}:{kind:Kind;staff?:boolean}){
  if(kind==="hub")return <ContentHubSkeleton staff={staff}/>;
  const page=staff&&kind==="staffStatistics"?{...pages[kind],title:"My Statistics",description:"Your submissions in currently permitted categories"}:staff&&kind==="seoReview"?{...pages[kind],title:"My SEO Corrections",panel:"My SEO Corrections",description:"Track your SEO-only submissions and review their status."}:pages[kind];
  const hasMetrics=page.metrics.length>0;
  return <main className={(kind==="tags"?"admin-page":"admin-page management-matched-loading")+(kind==="statistics"||kind==="seoReview"&&!staff?" statistics-workspace":kind==="staffStatistics"?" staff-statistics":kind==="adsense"?" adsense-readiness content-audit":kind==="tags"?" admin-tags-page":"")} data-kind={kind} aria-label={"Loading "+page.title} aria-busy="true"><div className="admin-shell">
    <header className={"admin-topbar management-compact-header"+(kind==="adsense"?" readiness-page-header":"")}><div><span className="admin-eyebrow">{page.eyebrow}</span><h1>{page.title}</h1><p>{page.description}</p></div><div className={"admin-top-actions"+(kind==="tags"?" admin-tags-header-actions":kind==="seoReview"&&!staff?" seo-review-header-actions":"")} aria-hidden="true"><span className={"admin-secondary-button management-icon-back"+(kind==="tags"||kind==="adsense"||kind==="seoReview"&&!staff?" management-back-button":"")}><ArrowLeftIcon size={16}/>{kind==="tags"?<><span className="management-back-full">{staff?"Manage Site":"Back to dashboard"}</span><span className="management-back-short">Back</span></>:(kind==="seoReview"&&!staff||kind==="adsense")?<><span className="management-back-full">{staff?"Back to Manage Site":"Back to Dashboard"}</span><span className="management-back-short">Back</span></>:<span>{staff?"Back to Manage Site":"Back to dashboard"}</span>}</span>{kind!=="seoReview"&&kind!=="tags"&&kind!=="adsense"&&<span className="admin-secondary-button management-icon-refresh"><RefreshGlyph size={16}/><span>Refresh</span></span>}</div></header>
    
    {kind==="staff"&&<><Metrics labels={page.metrics}/><div className="management-skeleton-tabs"><span>Staff</span><span>Post creators</span><span>Activity</span></div></>}
    {kind==="staffStatistics"?<><ManagementFilterSkeleton count={2}/><StaffReportSkeleton/></>:kind==="statistics"?<div className="statistics-dashboard"><div className="statistics-nav" aria-hidden="true">{STATISTICS_SECTIONS.map(section=><span key={section.value}>{section.label}</span>)}</div><ManagementBone width="60%"/><h2>Main Statistics</h2><StatisticsLoadingGrid label="Main statistics" items={mainStatistics}/><h2>Additional Statistics</h2><StatisticsLoadingGrid label="Additional statistics" items={additionalStatistics}/></div>:<>
      <section className={kind==="tags"?"admin-post-panel admin-tags-panel":kind==="seoReview"&&!staff?"admin-post-panel seo-website-panel seo-admin-review-queue":"admin-post-panel management-loading-panel"}>{kind==="tags"?<div className="admin-panel-heading admin-tags-panel-heading"><div className="admin-tags-heading-copy"><h2><TagIcon size={18}/> All tags</h2><p>{staff?"Changes apply only to permitted published posts.":page.note}</p></div><div className="admin-tags-total" aria-hidden="true"><strong><ManagementBone width="5ch" height="18px"/></strong><span className="admin-tags-label-desktop">Total tags</span><span className="admin-tags-label-mobile">Total</span></div><span className="admin-secondary-button admin-tags-refresh" aria-hidden="true"><RefreshGlyph size={16}/></span></div>:kind==="seoReview"&&!staff?<div className="admin-panel-heading seo-queue-heading"><div><h2>{page.panel}</h2><p>{page.note}</p></div><div className="seo-queue-filter"><Select size="sm" fullWidth disabled aria-label="SEO review status" value="pending_review" options={[{value:"pending_review",label:"Under review"}]}/><button type="button" className="admin-secondary-button seo-queue-refresh" disabled aria-label="Refresh SEO review queue"><RefreshGlyph size={16}/></button></div></div>:kind==="adsense"?<div className="admin-panel-heading readiness-overview-heading"><div><h2>{page.panel}</h2><p>{page.note}</p></div><div className="readiness-overview-actions"><button type="button" className="admin-secondary-button" disabled aria-label="Download full JSON report"><DownloadIcon size={16} decorative/><span>Full report JSON</span></button><button type="button" className="admin-secondary-button" disabled aria-label="Refresh report"><RefreshGlyph size={16} spinning/><span>Refresh report</span></button></div></div>:<div className="admin-panel-heading management-loading-heading"><div><h2>{page.panel}</h2>{page.note&&<p>{page.note}</p>}</div>{hasMetrics&&kind!=="staff"&&kind!=="adsense"&&<Metrics labels={page.metrics}/>}</div>}
        {kind==="tags"?<><TagsFiltersSkeleton/><TagsRowsSkeleton readOnly={staff}/><TagsPaginationSkeleton/></>:kind==="adsense"?<ReadinessMetricsSkeleton/>:<>{page.filters>0&&!(kind==="seoReview"&&!staff)&&<ManagementFilterSkeleton count={page.filters} search={["contact","comments","questions","reports","staffReview"].includes(kind)}/>}{kind==="mySubmissions"||kind==="staffReview"?<PostTableSkeleton variant="submissions" staff={kind==="mySubmissions"} actions={kind==="mySubmissions"?3:2}/>:kind==="seoReview"&&!staff?<SeoReviewQueueSkeleton showCount/>:<ManagementRowsSkeleton kind={kind}/>}{page.columns.length>0&&<StaffLoadingFooter/>}</>}
      </section>
      {kind==="adsense"&&<section className="admin-post-panel"><ManagementRowsSkeleton kind="adsense"/></section>}
    </>}
  </div>{kind==="tags"&&<footer className="admin-footer">SHIVANYAMS · Content Administration</footer>}</main>;
}
