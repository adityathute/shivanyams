"use client";
import { ManagementLocalTable, ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { ManagementPageSkeleton } from "./ManagementPageSkeleton";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";

import { ResponsiveNumber } from "./ResponsiveNumber";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, Select, ChevronLeftIcon, ChevronRightIcon, StocksIcon, UsersIcon, HistoryIcon } from "shivanya-ui";
import { API_URL, categoryConfig, normalizeCategorySlug } from "../portal/category/CategoryGrid";
import { StaffReportSkeleton } from "./AdminLoadingSkeleton";
import { StaffContributionTimeline, type ContributionTimeline } from "./StaffContributionTimeline";
import { formatAdminCategoryLabel } from "@/lib/admin-category-label";
import { adminFetch } from "../../app/admin/admin-utils";
import "../../styles/legacy/app/admin/admin.css";
import "../../styles/legacy/app/staff/staff-statistics.css";

type Counts = Record<string, number>;
type Page<T> = { page: number; page_size: number; total: number; rows: T[] };
type Category = { category_slug: string; total: number; new: number; revisions: number; published: number };
type Contributor = { author_auth_id: string; display_name: string; configuration: string; total: number; created: number; published: number };
type Event = { id: number; submission_id: number; submission__title: string; submission__category_slug: string; submission__author_auth_id?: string; action: string; revision: number; created_at: string; actor_auth_id?: string };
type Report = {
  period: string; timezone: string; start: string | null; end: string; identity?: string | null; display_name?: string;
  totals: Counts; current_status: Counts; cohort_status: Counts; movements: Counts;
  review: { reviewed: number; approved: number; returned: number; rejected: number; average_hours: number | null; approval_rate: number | null };
  categories: Category[]; timeline: ContributionTimeline;
  activity: Page<Event>; contributors?: Page<Contributor>;
};
const PERIODS = [{ value: "today", label: "Today" }, { value: "yesterday", label: "Yesterday" }, { value: "24h", label: "Last 24 Hours" }, { value: "week", label: "This week" }, { value: "month", label: "This month" }, { value: "year", label: "This year" }, { value: "all", label: "All time" }];
const STATUS = [["draft", "Drafts"], ["pending_review", "Under review"], ["approved", "Approved"], ["changes_requested", "Changes requested"], ["rejected", "Rejected / discarded"], ["published", "Published"]];
const name = (value: string) => value.replaceAll("_", " ").replaceAll("-", " ");
const format = (value: string) => new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
const total = (values: Counts) => Object.values(values).reduce((sum, value) => sum + value, 0);

function CategoryLabel({slug}:{slug:string}) {
  const config=categoryConfig[normalizeCategorySlug(slug)];
  return <span className="staff-stat-category" data-color={config?.color}><span aria-hidden="true">{config?.icon}</span>{formatAdminCategoryLabel(slug)}</span>;
}
function Pagination<T>({ data, onPage, onSize }: { data: Page<T>; onPage: (page: number) => void; onSize: (size:number)=>void }) {
  const last = Math.max(1, Math.ceil(data.total / data.page_size));
  return <div className="admin-table-footer"><span>{data.total?(data.page-1)*data.page_size+1:0}–{Math.min(data.page*data.page_size,data.total)} of {data.total} results</span><div className="admin-pagination"><ManagementPageSize value={data.page_size} options={[10,15,25,30,50,100]} onChange={onSize}/>
    <ManagementPaginationNav page={data.page} pages={last} onPage={onPage}/>
  </div></div>;
}
function Metrics({ values }: { values: { title: string; value: number | string; tone: string }[] }) {
  return <div className="staff-stat-metrics">{values.map(item => <div key={item.title}><span>{item.title}</span><strong data-color={item.tone}>{typeof item.value === "number" ? <ResponsiveNumber value={item.value}/> : item.value}</strong></div>)}</div>;
}
export default function StaffStatisticsPanel({ admin = false, identity }: { admin?: boolean; identity?: string }) {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <ManagementPageSkeleton kind="staffStatistics" staff={!admin}/>;
  if (!user || !isAuthenticated || (admin && !user.roles?.includes("admin"))) return <main className="admin-page"><div className="admin-shell">Access unavailable. <Link href="/">Back to website</Link></div></main>;
  return <Workspace key={String(user.id) + ":" + (identity ?? "") + ":" + admin} admin={admin} identity={identity} />;
}

function Workspace({ admin, identity }: { admin: boolean; identity?: string }) {
  const [period, setPeriod] = useState("month");
  const [page, setPage] = useState(1);
  const [pageSize,setPageSize]=useState(15);
  const [contributorsSize,setContributorsSize]=useState(15);
  const [contributorsPage, setContributorsPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ key: string; data: Report | null; error: string } | null>(null);
  const params = new URLSearchParams({ period, page: String(page), page_size:String(pageSize) });
  if (admin && identity !== undefined) params.set("auth_user_id", identity);
  if (admin && identity === undefined) {params.set("contributors_page", String(contributorsPage));params.set("contributors_page_size",String(contributorsSize));}
  const url = API_URL + (admin ? "/admin/staff-statistics/?" : "/staff/statistics/?") + params.toString();
  const key = url + "#" + revision;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await adminFetch(url, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error(response.status === 401 || response.status === 403 ? "Statistics access unavailable." : "Unable to load statistics (" + response.status + ").");
        const data: Report = await response.json();
        if (!controller.signal.aborted) setResult({ key, data, error: "" });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ key, data: null, error: error instanceof Error ? error.message : "Unable to load statistics." });
      }
    }
    void load();
    return () => controller.abort();
  }, [url, key]);


  const current = result?.key === key ? result : null;
  const data = current?.data;
  const t = data?.totals;
  const review = data?.review;
  return <main className="admin-page staff-statistics"><div className="admin-shell">
    <header className="admin-topbar management-compact-header"><div><span className="admin-eyebrow">SHIVANYAMS STAFF REPORTS</span><h1>{admin ? "Staff Statistics" : "My Statistics"}</h1><p>{admin ? identity !== undefined ? data?.display_name || "Account " + identity : "All registered and historical staff contributions" : "Your submissions in currently permitted categories"}</p></div><div className="admin-top-actions staff-stat-actions"><Link aria-label="Go back" title="Go back" className="admin-secondary-button management-back-button management-icon-back" href={admin ? "/admin/staff" : "/staff"}><ArrowLeftIcon size={16}/><span className="management-back-full">{admin?"Back to Staff":"Back to Manage Site"}</span><span className="management-back-short">Back</span></Link>{admin && identity !== undefined && <Link className="admin-secondary-button" href="/admin/staff/statistics"><UsersIcon size={16}/><span>All staff</span></Link>}</div></header>
    <div className="staff-stat-period"><div className="staff-stat-period-copy"><label htmlFor="staff-reporting-period">Reporting period</label>{data && <small>{data.start ? format(data.start) + " – " : "All history through "}{format(data.end)} IST</small>}</div><div className="staff-stat-period-control"><Select id="staff-reporting-period" fullWidth value={period} options={PERIODS} onChange={event=>{setPeriod(event.target.value);setPage(1);setContributorsPage(1);}}/></div><button aria-label="Refresh" title="Refresh" className="admin-secondary-button workspace-panel-refresh" type="button" disabled={result?.key !== key} onClick={() => setRevision(value => value + 1)}><RefreshGlyph size={16} spinning={result?.key !== key}/></button></div>
    {!current ? <StaffReportSkeleton admin={admin} showContributors={admin && identity === undefined} pageSize={pageSize} contributorsSize={contributorsSize}/> : current.error ? <div className="admin-error" role="alert">{current.error}</div> : data && t && review && <>
      <section className="admin-post-panel"><div className="admin-panel-heading"><div><h2><StocksIcon size={18}/><span>Contributions in selected period</span></h2><p>Creation counts refer to proposals; publications refer to completed actions in this period.</p></div></div>
        <Metrics values={[
          { title: "Drafts created", value: t.created, tone: "blue" }, { title: "New post proposals", value: t.new, tone: "cyan" }, { title: "Revision proposals", value: t.revisions, tone: "purple" },
          { title: "Unique submissions sent", value: t.unique_submitted, tone: "indigo" }, { title: "New posts published", value: t.published_new, tone: "green" }, { title: "Revisions published", value: t.published_revisions, tone: "green" },
          { title: "Manual / JSON editor", value: t.manual, tone: "blue" }, { title: "JSON imports", value: t.json, tone: "purple" }, { title: "ZIP imports", value: t.zip, tone: "orange" }, { title: "Unknown source", value: t.unknown, tone: "gray" },
        ]}/>
        <p className="staff-stat-note">Older submissions have unknown source because it was not recorded before this update.</p>
      </section>
      <StaffContributionTimeline data={data.timeline}/>
      <section className="admin-post-panel staff-review-performance"><div className="admin-panel-heading"><div><h2><StocksIcon size={18}/><span>Review performance</span></h2><p>Completed review rounds decided during the period. Resubmissions are separate review rounds.</p></div></div>
        <Metrics values={[
          { title: "Submission rounds sent", value: data.movements.submit, tone: "blue" }, { title: "Completed review rounds", value: review.reviewed, tone: "cyan" }, { title: "Approved rounds", value: review.approved, tone: "green" },
          { title: "Returned rounds", value: review.returned, tone: "orange" }, { title: "Rejected rounds", value: review.rejected, tone: "red" },
          { title: "Approval rate", value: review.approval_rate === null ? "—" : review.approval_rate.toFixed(1) + "%", tone: "green" },
          { title: "Average review time", value: review.average_hours === null ? "—" : review.average_hours.toFixed(2) + " h", tone: "purple" },
        ]}/>
        <p className="staff-stat-note">Approval rate = approved rounds ÷ completed rounds. Review time runs from submission to the first decision, including rounds submitted before the selected period.</p>
      </section>
      <section className="admin-post-panel"><div className="admin-panel-heading"><div><h2><HistoryIcon size={18}/><span>Current submission status</span></h2><p>Current state, not a historical snapshot. All-time and selected creation period are separate.</p></div></div>
        <ManagementLocalTable rows={STATUS} pinnedRows={1}>{visible=><div className="admin-table-wrap" role="region" aria-label="Staff statistics table" tabIndex={0}><table className="admin-post-table"><thead><tr><th>Status</th><th>All time</th><th>Created in period</th></tr></thead><tbody>
          <tr><td><strong>Total</strong></td><td className="staff-stat-count" data-color="blue">{total(data.current_status)}</td><td className="staff-stat-count" data-color="blue">{total(data.cohort_status)}</td></tr>
          {visible.map(([key, label]) => <tr key={key}><td><span className="staff-stat-status" data-status={key}>{label}</span></td><td className="staff-stat-count" data-status={key}>{data.current_status[key] ?? 0}</td><td className="staff-stat-count" data-status={key}>{data.cohort_status[key] ?? 0}</td></tr>)}
        </tbody></table></div>}</ManagementLocalTable>
      </section>
      <section className="admin-post-panel"><div className="admin-panel-heading"><div><h2><StocksIcon size={18}/><span>Category contributions</span></h2><p>Proposals created in the selected period.</p></div></div>
        {data.categories.length ? <ManagementLocalTable rows={data.categories}>{visible=><div className="admin-table-wrap" role="region" aria-label="Staff statistics table" tabIndex={0}><table className="admin-post-table"><thead><tr><th>Category</th><th>Total</th><th>New</th><th>Revisions</th><th>Now published</th></tr></thead><tbody>{visible.map(row => <tr key={row.category_slug}><td><CategoryLabel slug={row.category_slug}/></td><td className="staff-stat-count" data-color="blue">{row.total}</td><td className="staff-stat-count" data-color="cyan">{row.new}</td><td className="staff-stat-count" data-color="purple">{row.revisions}</td><td className="staff-stat-count" data-color="green">{row.published}</td></tr>)}</tbody></table></div>}</ManagementLocalTable> : <div className="admin-empty">No proposals created in this period.</div>}
      </section>
      {data.contributors && <section className="admin-post-panel"><div className="admin-panel-heading"><div><h2><UsersIcon size={18}/><span>Individual staff reports</span></h2><p>Contributors with recorded submissions, including inactive or removed accounts. Staff with no submissions can be opened from Staff Management.</p></div></div>
        {data.contributors.rows.length ? <div className="admin-table-wrap" role="region" aria-label="Staff statistics table" tabIndex={0}><table className="admin-post-table"><thead><tr><th>Staff member</th><th>Configuration</th><th>All-time proposals</th><th>Created in period</th><th>Now published from period</th><th>Report</th></tr></thead><tbody>{data.contributors.rows.map(row => <tr key={row.author_auth_id}><td><strong>{row.display_name || "Account " + row.author_auth_id}</strong></td><td><span data-color={row.configuration==="configured_active"?"green":row.configuration==="inactive"?"gray":"orange"}>{name(row.configuration)}</span></td><td className="staff-stat-count" data-color="blue">{row.total}</td><td className="staff-stat-count" data-color="cyan">{row.created}</td><td className="staff-stat-count" data-color="green">{row.published}</td><td><Link className="admin-secondary-button staff-view-report-button" href={"/admin/staff/statistics?auth_user_id=" + encodeURIComponent(row.author_auth_id)}><StocksIcon size={14}/><span>View report</span></Link></td></tr>)}</tbody></table></div> : <div className="admin-empty">No recorded staff contributions.</div>}
        <Pagination data={data.contributors} onPage={setContributorsPage} onSize={size=>{setContributorsSize(size);setContributorsPage(1);}}/>
      </section>}
      <section className="admin-post-panel"><div className="admin-panel-heading"><div><h2><HistoryIcon size={18}/><span>Contribution activity</span></h2><p>Recorded workflow transitions in the selected period.</p></div></div>
        {data.activity.rows.length ? <div className="admin-table-wrap" role="region" aria-label="Staff statistics table" tabIndex={0}><table className="admin-post-table"><thead><tr><th>Post</th><th>Action</th><th>Revision</th>{admin && <th>Actor ID</th>}<th>Date (IST)</th></tr></thead><tbody>{data.activity.rows.map(row => <tr key={row.id}><td><strong>{row.submission__title}</strong><small>{name(row.submission__category_slug)} · #{row.submission_id}</small>{admin && <small>Creator: {row.submission__author_auth_id}</small>}</td><td><span data-color={row.action==="publish"||row.action==="approve"?"green":row.action==="reject"?"red":row.action==="return"?"orange":row.action==="submit"?"purple":"blue"}>{name(row.action)}</span></td><td className="staff-stat-count" data-color="purple">{row.revision}</td>{admin && <td>{row.actor_auth_id}</td>}<td>{format(row.created_at)}</td></tr>)}</tbody></table></div> : <div className="admin-empty">No recorded activity in this period.</div>}
        <Pagination data={data.activity} onPage={setPage} onSize={size=>{setPageSize(size);setPage(1);}}/>
      </section>
    </>}
  </div></main>;
}
