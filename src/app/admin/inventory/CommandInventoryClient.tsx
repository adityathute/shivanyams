"use client";
import { ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "shivanya-ui";
import { getPortalApiUrl } from "@/components/portal/category/CategoryGrid";
import { adminFetch } from "../admin-utils";
import { StatisticsAccess } from "../statistics/StatisticsAccess";
import { COMMAND_INVENTORY_METRICS, commandInventoryHref, type CommandInventoryMetric } from "../statistics/statistics-navigation";

const labels = { drafts: "Drafts", pending: "Pending review", edited: "Edited published posts", published: "Published posts" };
const definitions = {
  drafts: "Admin post drafts and changes requested, plus Staff new-post drafts and changes requested. Discarded submissions excluded.",
  pending: "Admin posts and Staff submissions awaiting review. Discarded submissions excluded.",
  edited: "Active published posts with open Admin edit versions or Staff revision proposals. One row per published post.",
  published: "Active published posts with a publication date, using the Command Center definition.",
};
type Row = { row_id: number; row_title: string; row_category: string; row_slug: string; row_status: string; row_updated: string; row_source: "post" | "staff" };
type Report = { metric: CommandInventoryMetric; checked_at: string; total: number; offset: number; limit: number; next_offset: number | null; results: Row[] };
const PAGE_SIZE = 15;
const date = (stamp: string) => Number.isFinite(Date.parse(stamp)) ? new Date(stamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST" : "—";

function Inventory({ metric }: { metric: CommandInventoryMetric }) {
  const [offset, setOffset] = useState(0);
  const [revision, refresh] = useState(0);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true); setError(""); setReport(null);
      try {
        const query = new URLSearchParams({ metric, offset: String(offset), limit: String(PAGE_SIZE) });
        const response = await adminFetch(getPortalApiUrl("admin/command-inventory/") + "?" + query.toString(), { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Inventory unavailable (" + response.status + ").");
        const data = await response.json() as Report;
        if (data.metric !== metric || data.offset !== offset || !Number.isSafeInteger(data.total) || data.total < 0 || !Array.isArray(data.results)) throw new Error("Invalid inventory response.");
        if (!controller.signal.aborted) setReport(data);
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Inventory unavailable.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [metric, offset, revision]);
  const shown = report?.offset === offset ? report : null;
  return <div className="statistics-dashboard">
    <header className="admin-topbar statistics-header">
      <div><span className="admin-eyebrow">SHIVANYAMS CONTENT MANAGEMENT</span><h1>{labels[metric]}</h1><p>{definitions[metric]}</p></div>
      <div className="statistics-controls"><Link href="/admin" className="admin-secondary-button management-back-button"><ArrowLeftIcon size={16}/> Dashboard</Link><Link href="/admin/posts" className="admin-secondary-button">Manage posts</Link><button className="admin-secondary-button" type="button" disabled={loading} onClick={()=>refresh(value=>value+1)}><RefreshGlyph size={16} spinning={loading}/> Refresh</button></div>
    </header>
    <nav className="statistics-nav" aria-label="Inventory sections">{COMMAND_INVENTORY_METRICS.map(key=><Link key={key} href={commandInventoryHref(key)} prefetch={false} aria-current={key===metric?"page":undefined}>{labels[key]}</Link>)}</nav>
    <p className="admin-statistics-note">Current snapshot · dashboard totals may be older by the cache interval. Pending and Edited can overlap.{shown?" Updated "+date(shown.checked_at)+".":""}</p>
    {error&&<p className="admin-error" role="alert">{error}</p>}
    <section className="statistics-record-panel" aria-busy={loading}>
      <div className="admin-panel-heading"><h2>{shown?shown.total.toLocaleString("en-IN")+" records":loading?"Loading records…":"Records unavailable"}</h2></div>
      <div className="statistics-table-scroll" tabIndex={0} role="region" aria-label={labels[metric]}><table className="statistics-table"><thead><tr><th scope="col">Post / submission</th><th scope="col">Source</th><th scope="col">Category</th><th scope="col">Status</th><th scope="col">Updated</th><th scope="col">Actions</th></tr></thead><tbody>
        {shown?.results.map(row=><tr key={row.row_source+":"+row.row_id}><td>{row.row_title}<small> #{row.row_id}</small></td><td>{row.row_source==="staff"?"Staff submission":"Portal post"}</td><td>{row.row_category}</td><td>{row.row_status.replaceAll("_"," ")}</td><td>{date(row.row_updated)}</td><td><Link href={row.row_source==="staff"?"/admin/preview/submission/"+row.row_id:"/admin/preview/"+encodeURIComponent(row.row_category)+"/"+encodeURIComponent(row.row_slug)} prefetch={false}>Preview →</Link></td></tr>)}
        {!shown?.results.length&&<tr><td colSpan={6}>{loading?"Loading…":error?"Records unavailable.":"No records in this page."}</td></tr>}
      </tbody></table></div>
      <div className="admin-table-footer statistics-pagination"><span>{shown?(shown.results.length?shown.offset+1:0)+"–"+(shown.results.length?shown.offset+shown.results.length:0)+" of "+shown.total+" results":"—"}</span><div className="admin-pagination"><span className="management-fixed-page-size">Rows per page: {PAGE_SIZE}</span><ManagementPaginationNav page={Math.floor(offset/PAGE_SIZE)+1} pages={shown?Math.max(1,Math.ceil(shown.total/PAGE_SIZE)):undefined} disabled={loading} canNext={shown?.next_offset!=null} onPage={page=>setOffset((page-1)*PAGE_SIZE)} onNext={()=>{if(shown?.next_offset!=null)setOffset(shown.next_offset);}}/></div></div>
    </section>
  </div>;
}
export function CommandInventoryClient({ metric }: { metric: CommandInventoryMetric }) {
  return <StatisticsAccess>{accountId=><Inventory key={accountId+":"+metric} metric={metric}/>}</StatisticsAccess>;
}
