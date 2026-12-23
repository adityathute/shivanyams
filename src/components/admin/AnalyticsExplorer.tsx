"use client";

import { StatisticsDetailDialog } from "./StatisticsDetailDialog";
import { ResponsiveNumber } from "./ResponsiveNumber";
import { useEffect, useState } from "react";
import Link from "next/link";
import { API_URL } from "../portal/category/CategoryGrid";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import "./AnalyticsExplorer.css";

type Source = "website" | "post" | "visitors" | "network" | "sources" | "classified" | "audience" | "behaviour" | "post_engagement" | "usage" | "workspace";
type Dimension = "page" | "device" | "browser" | "os" | "language" | "category" | "post" | "view_type" | "visitor_type" | "network" | "provider" | "utm_source" | "utm_medium" | "utm_campaign" | "utm_content" | "event_scope" | "traffic_kind" | "agent" | "verification" | "country" | "region" | "city" | "cohorts" | "sessions" | "entry" | "exit" | "retention" | "daily" | "engagement" | "interaction" | "usage_kind" | "tool" | "destination" | "workflow_action" | "contributor" | "submission";
type Step = { dimension: Dimension; value: string; label: string };
type Result = { key: string | number; views: number | null; label?: string; unit?: string };
type Report = { results: Result[]; total_groups: number; next_offset: number | null; end: string; start: string | null; small_groups_suppressed: boolean; geo_available?: boolean | null; definition?: string };
const labels: Record<Dimension, string> = { page: "Pages", device: "Devices", browser: "Browsers", os: "Operating systems", language: "Languages", category: "Categories", post: "Posts", view_type: "View types", visitor_type: "Visitor types", network: "Masked networks", provider: "Referrer providers", utm_source: "UTM sources", utm_medium: "UTM media", utm_campaign: "Campaigns", utm_content: "Campaign content", event_scope: "Event scopes", traffic_kind: "Traffic classification", agent: "Crawler agents", verification: "Verification", country: "Countries", region: "States / regions", city: "Cities", cohorts: "New and returning", sessions: "Estimated sessions", entry: "Entry pages", exit: "Exit pages", retention: "Retention", daily: "Daily active visitors", engagement: "Measured engagement", interaction: "Post interactions", usage_kind: "Usage types", tool: "Tools", destination: "Destination domains", workflow_action: "Workflow actions", contributor: "Submission authors", submission: "Submissions" };
const dimensions: Record<Source, Dimension[]> = { website: ["category", "page", "device", "browser", "os", "language"], post: ["category", "post", "device", "language", "view_type"], visitors: ["visitor_type"], network: ["network", "page", "device", "browser", "os", "language"], sources: ["provider", "utm_source", "utm_medium", "utm_campaign", "utm_content", "page", "device", "language"], classified: ["event_scope", "traffic_kind", "agent", "verification", "page"], audience: ["device", "os", "browser", "country", "region", "city", "language", "page"], behaviour: ["cohorts", "sessions", "entry", "exit", "retention", "daily", "engagement"], post_engagement: ["interaction", "category", "post"], usage: ["usage_kind", "page", "tool", "destination"], workspace: ["workflow_action", "contributor", "category", "submission"] };
const sourceLabels: Record<Source, string> = { website: "Website views", post: "Post views", visitors: "Unique visitors", network: "Network analytics", sources: "Traffic sources", classified: "Bots & internal traffic", audience: "Audience & geography", behaviour: "Visitor behaviour", post_engagement: "Post engagement", usage: "Search, tools & usage", workspace: "Workspace activity" };
const calendarPeriods = [["today","Today"],["week","This week"],["month","This month"],["year","This year"],["all","All time"]];
const periods = [["24h","Last 24 hours"],["7","Last 7 days"],["30","Last 30 days"],["180","Last 6 months"],["365","Last year"],["all","All time"]];

export function AnalyticsExplorer({ staffLevel, initialPeriod = "30", initialSource = "website", initialCutoff = "" }: { staffLevel?: number; initialPeriod?: string; initialSource?: Source; initialCutoff?: string }) {
  const [source, setSource] = useState<Source>(initialSource);
  const [period, setPeriod] = useState(initialPeriod);
  const [selectedAggregate, setSelectedAggregate] = useState<{ key: string; row: Result } | null>(null);
  const [exportError, setExportError] = useState("");
  const [trail, setTrail] = useState<Step[]>([]);
  const [group, setGroup] = useState<Dimension>(initialSource === "workspace" ? "workflow_action" : initialSource === "usage" ? "usage_kind" : initialSource === "post_engagement" ? "interaction" : initialSource === "behaviour" ? "cohorts" : initialSource === "audience" ? "device" : initialSource === "classified" ? "event_scope" : initialSource === "sources" ? "provider" : initialSource === "network" ? "network" : initialSource === "visitors" ? "visitor_type" : "category");
  const [offset, setOffset] = useState(0);
  const [cutoff, setCutoff] = useState(initialCutoff);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ key: string; report?: Report; error?: string } | null>(null);
  const publicKind = source === "classified" && trail.some(step => step.dimension === "traffic_kind" && step.value === "public");
  const classifiedScope = trail.find(step => step.dimension === "event_scope")?.value;
  const usageKind = trail.find(step => step.dimension === "usage_kind")?.value;
  const available = dimensions[source].filter(d => !(staffLevel !== undefined && d === "contributor") && !(source === "usage" && (usageKind ? (d === "tool" && usageKind !== "tools") || (d === "destination" && (usageKind !== "outbound" || staffLevel !== undefined)) || (d === "page" && usageKind === "search_history") : d !== "usage_kind")) && !(source === "behaviour" && staffLevel !== undefined && d !== "cohorts" && d !== "engagement") && !(staffLevel === 1 && d === "page") && !(staffLevel !== undefined && (d.startsWith("utm_") || d === "city")) && !(source === "classified" && ((staffLevel !== undefined && (d === "agent" || d === "page")) || (publicKind && (d === "agent" || d === "verification")) || (classifiedScope !== "website" && d === "page"))));
  const remaining = available.filter(d => !trail.some(step => step.dimension === d) && (source !== "post_engagement" || trail.length > 0 || d === "interaction") && (source !== "network" || trail.length > 0 || d === "network") && (source !== "classified" || (trail.length === 0 ? d === "event_scope" : !trail.some(step => step.dimension === "traffic_kind") ? d === "traffic_kind" : true)));
  const params = new URLSearchParams({ source, period, group, offset: String(offset), limit: "25" });
  if (cutoff) params.set("as_of", cutoff);
  for (const step of trail) params.set(step.dimension, step.value);
  const query = params.toString();
  const key = query + ":" + revision;
  const endpoint = staffLevel === undefined ? "/admin/statistics/explorer/" : "/staff/website-statistics/explorer/";
  const current = state?.key === key ? state : null;
  const report = current?.report;
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await authenticatedFetch(API_URL + endpoint + "?" + query, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error(response.status === 403 ? "You do not have permission for this report." : "Unable to load analytics.");
        const data: Report = await response.json();
        if (!Array.isArray(data.results) || !Number.isFinite(data.total_groups) || !Number.isFinite(Date.parse(data.end))) throw new Error("Invalid analytics response.");
        if (!controller.signal.aborted) setState({ key, report: data });
      } catch (error) {
        if (!controller.signal.aborted) setState({ key, error: error instanceof Error ? error.message : "Unable to load analytics." });
      }
    }
    void load();
    return () => controller.abort();
  }, [endpoint, query, key]);

  function reset(nextSource: Source = source) {
    setSource(nextSource);
    setTrail([]);
    setGroup(nextSource === "workspace" ? "workflow_action" : nextSource === "usage" ? "usage_kind" : nextSource === "post_engagement" ? "interaction" : nextSource === "behaviour" ? "cohorts" : nextSource === "audience" ? "device" : nextSource === "classified" ? "event_scope" : nextSource === "sources" ? "provider" : nextSource === "network" ? "network" : nextSource === "visitors" ? "visitor_type" : "category");
    setOffset(0);
    setCutoff("");
  }
  function downloadReport(format: "json" | "csv") {
    if (!report) return;
    setExportError("");
    try {
      const context = { source, group, period, filters: trail, start: report.start, end: report.end, offset, total_groups: report.total_groups, scope: "current_page", definition: report.definition, small_groups_suppressed: report.small_groups_suppressed };
      const csvCell = (value: unknown) => { const raw = String(value ?? ""); const safe = /^\s*[=+@-]|^[\t\r\n]/.test(raw) ? "'" + raw : raw; return '"' + safe.replaceAll('"', '""') + '"'; };
      const csvRows = [["Source","Group","Period","Start","End","Filters","Offset","Total groups","Definition","Key","Label","Value","Unit"], ...report.results.map(row => [source,group,period,report.start,report.end,JSON.stringify(trail),offset,report.total_groups,report.definition,row.key,row.label??row.key,row.views,row.unit??"count"])];
      const content = format === "json" ? JSON.stringify({...context, results: report.results}, null, 2) : "\ufeff" + csvRows.map(row=>row.map(csvCell).join(",")).join("\r\n");
      const url = URL.createObjectURL(new Blob([content], {type: format === "json" ? "application/json" : "text/csv;charset=utf-8"}));
      const link = document.createElement("a");
      link.href = url;
      link.download = `shivanyams-${source}-${group}-${offset}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url), 1000);
    } catch { setExportError("Unable to export this report."); }
  }
  function pinWindow() { if (!cutoff && report) setCutoff(report.end); }
  function navigate(index: number) {
    pinWindow();
    const next = trail.slice(0, index);
    const nextGroup = trail[index]?.dimension ?? group;
    setTrail(next);
    setGroup(nextGroup);
    setOffset(0);
  }
  function canDrill(row: Result) {
    if (source === "behaviour" || row.key === "") return false;
    if (source === "usage") return group === "usage_kind" && row.key !== "search_history";
    if (source === "post_engagement" && group === "interaction") return true;
    if (source === "classified") {
      if (group === "event_scope") return true;
      if (group === "traffic_kind") return row.key !== "public" || (staffLevel === undefined && classifiedScope === "website");
    }
    return remaining.length >= 2 || group === "network";
  }
  function drill(row: Result) {
    if (!canDrill(row)) return;
    const next = [...trail, { dimension: group, value: String(row.key), label: row.label || String(row.key) }];
    const nextGroup = source === "usage" ? row.key === "tools" ? "tool" : "page" : source === "classified" && group === "traffic_kind" && row.key === "public" ? "page" : available.find(d => !next.some(step => step.dimension === d));
    if (!nextGroup) return;
    pinWindow();
    setTrail(next);
    setGroup(nextGroup);
    setOffset(0);
  }
  // Existing detail records accept exact page/post scopes, not arbitrary
  // explorer dimensions. Never silently discard additional filters.
  const detailStep = trail.find(step => step.dimension === (source === "website" ? "page" : "post"));
  const detailParams = new URLSearchParams({ period });
  if (report) detailParams.set("as_of", report.end);
  if (detailStep) detailParams.set(source === "website" ? "path" : "post_id", detailStep.value);
  const canOpenRecords = staffLevel === undefined && source !== "visitors" && source !== "network" && source !== "sources" && source !== "classified" && source !== "audience" && source !== "behaviour" && source !== "post_engagement" && source !== "usage" && source !== "workspace" && !!report && (
    trail.length === 0 || (!!detailStep && trail.every(step => step === detailStep || step.dimension === "category"))
  );
  const visibleSources = (Object.keys(sourceLabels) as Source[]).filter(value=>((value!=="behaviour"&&value!=="usage")||staffLevel===undefined||staffLevel>=3)&&(value!=="network"||staffLevel===undefined)&&((value!=="sources"&&value!=="classified"&&value!=="audience"&&value!=="post_engagement")||staffLevel===undefined||staffLevel>=2));
  const max = Math.max(1, ...(report?.results.map(row => row.views ?? 0) ?? []));
  return <section className="analytics-explorer" aria-label="Analytics Explorer">
    <header className="analytics-explorer-header">
      <div><h2>Analytics Explorer</h2><p>Explore recorded traffic by selecting a branch.</p></div>
      <div className="analytics-explorer-controls">
        <select aria-label="Explorer reporting period" value={period} onChange={e => {setPeriod(e.target.value); reset();}}>{(staffLevel === undefined ? periods : calendarPeriods).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select>
        <button type="button" onClick={() => {setCutoff("");setOffset(0);setRevision(v => v+1);}}>Refresh</button>
      </div>
    </header>
    <div className="analytics-explorer-layout">
      <nav className="analytics-explorer-sources" aria-label="Analytics sections">
        <span className="analytics-explorer-nav-label">Reports</span>
        {visibleSources.map(value => <button type="button" key={value} aria-pressed={source===value} onClick={()=>reset(value)}>{sourceLabels[value]}<span aria-hidden="true">›</span></button>)}
      </nav>
      <div className="analytics-explorer-main">
        <label className="analytics-explorer-mobile-source"><span>Report</span><select value={source} onChange={e=>reset(e.target.value as Source)}>{visibleSources.map(value=><option key={value} value={value}>{sourceLabels[value]}</option>)}</select></label>
        <div className="analytics-explorer-section-title"><h3>{sourceLabels[source]}</h3><span>{report ? report.total_groups.toLocaleString("en-IN")+" groups" : "Report"}</span></div>
    <nav className="analytics-explorer-trail" aria-label="Explorer breadcrumbs">
      <button type="button" onClick={()=>navigate(0)}>Overview</button>
      {trail.map((step,i)=><span key={step.dimension}> <span aria-hidden="true">›</span> <button type="button" onClick={()=>navigate(i+1)}>{labels[step.dimension]}: {step.label}</button></span>)}
    </nav>
    <div className="analytics-explorer-toolbar"><h3>{labels[group]}</h3><select aria-label="Group by" value={group} onChange={e=>{pinWindow();setGroup(e.target.value as Dimension);setOffset(0);}}>{remaining.map(d=><option key={d} value={d}>{labels[d]}</option>)}</select></div>
    <div aria-busy={!current} className="analytics-explorer-results">
      {!current?<div className="analytics-explorer-status" role="status"><span className="analytics-explorer-spinner" aria-hidden="true"/>Loading analytics…</div>:current.error?<p className="analytics-explorer-status" role="alert">{current.error} <button type="button" onClick={()=>setRevision(v=>v+1)}>Retry</button></p>:report?.results.length?report.results.map(row=><div className="analytics-explorer-result-item" key={String(row.key)}>
      {source==="visitors" && staffLevel===undefined ? <Link className="analytics-explorer-row analytics-explorer-record-link" href={"/admin/statistics/records/" + (row.key==="registered"?"users":"website_visitors") + "?" + new URLSearchParams({period,as_of:report.end,...(row.key==="anonymous"?{visitor_scope:"anonymous"}:{})}).toString()}><span className="analytics-explorer-row-label">{row.label}</span><strong>{row.views === null ? "N/A" : <ResponsiveNumber value={row.views}/>}</strong><span aria-hidden="true">›</span></Link>:<button type="button" className="analytics-explorer-row" disabled={!canDrill(row)} onClick={()=>drill(row)}><span className="analytics-explorer-row-label">{row.label || String(row.key) || "Unknown"}<span className="analytics-explorer-bar" aria-hidden="true" hidden={source==="behaviour"}><span style={{width:(100*(row.views ?? 0)/max)+"%"}}/></span></span><strong>{row.views === null ? "N/A" : row.unit==="percent" || row.unit==="seconds" ? row.views.toLocaleString("en-IN")+(row.unit==="percent"?"%":" s") : <ResponsiveNumber value={row.views}/>}</strong>{canDrill(row)&&<span aria-hidden="true">›</span>}</button>}
      <button type="button" className="analytics-explorer-detail-action" aria-haspopup="dialog" onClick={()=>setSelectedAggregate({key,row})}>Details</button>
      </div>):<p className="analytics-explorer-status">No recorded groups for this selection.</p>}
    </div>
    {selectedAggregate?.key===key && report && <StatisticsDetailDialog title={selectedAggregate.row.label || String(selectedAggregate.row.key) || "Unknown"} subtitle={sourceLabels[source]+" · Aggregate report"} metrics={[{label:selectedAggregate.row.unit==="percent"?"Rate":selectedAggregate.row.unit==="seconds"?"Duration (seconds)":"Recorded count",value:selectedAggregate.row.views===null?"N/A":selectedAggregate.row.unit==="percent"?selectedAggregate.row.views+"%":selectedAggregate.row.unit==="seconds"?selectedAggregate.row.views+" s":<ResponsiveNumber value={selectedAggregate.row.views}/>}]} sections={[{label:"Overview",fields:[{label:"Grouped by",value:labels[group]},{label:"Report",value:sourceLabels[source]},{label:"Period",value:period},{label:"Start",value:report.start?new Date(report.start).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"}):"All history"},{label:"Cutoff",value:new Date(report.end).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})},{label:"Small groups suppressed",value:report.small_groups_suppressed?"Yes":"No"}],extra:canDrill(selectedAggregate.row)?<button type="button" className="admin-secondary-button" onClick={()=>{drill(selectedAggregate.row);setSelectedAggregate(null);}}>Explore this group →</button>:undefined},{label:"Scope",fields:trail.map(step=>({label:labels[step.dimension],value:step.label})),extra:<p className="admin-statistics-note">{report.definition || "Recorded aggregate analytics."}{staffLevel!==undefined?" Individual visitor information is not available in Staff reports.":""}</p>}]} onDismiss={()=>setSelectedAggregate(null)}/>}
    {canOpenRecords && <Link className="analytics-explorer-record-link" href={"/admin/statistics/records/" + (source === "website" ? "website_views" : "post_views") + "?" + detailParams.toString()}>View individual records →</Link>}
    <div className="analytics-explorer-export"><span>Download displayed page</span><button type="button" disabled={!report} onClick={()=>downloadReport("json")}>Export page JSON</button><button type="button" disabled={!report} onClick={()=>downloadReport("csv")}>Export page CSV</button></div>
    {exportError&&<p role="alert">{exportError}</p>}
    <div className="analytics-explorer-footer">
      {trail.length>0&&<button type="button" onClick={()=>navigate(trail.length-1)}>← Back</button>}
      <span>{report ? (report.total_groups ? (offset+1)+"–"+Math.min(offset+25,report.total_groups)+" of "+report.total_groups : "0 groups") : ""}</span>
      <button type="button" disabled={!report||offset===0} onClick={()=>{pinWindow();setOffset(Math.max(0,offset-25));}}>Previous</button>
      <button type="button" disabled={report?.next_offset==null} onClick={()=>{if(report?.next_offset!=null){pinWindow();setOffset(report.next_offset);}}}>Next</button>
    </div>
    <p className="analytics-explorer-note">{source==="workspace"?(report?.definition??"Recorded staff submission workflow actions."):source==="usage"?(report?.definition??"Recorded usage samples."):source==="post_engagement"?(report?.definition??"Post interaction rankings."):source==="behaviour"?(report?.definition??"Recorded behaviour summaries."):source==="audience"?"Approximate local GeoIP geography; at most 2,000 frequent IPs are looked up. Remaining views are Unknown. "+(report?.geo_available===false?"GeoIP database unavailable.":""):source==="classified"?"Recorded tracking events, not all HTTP requests. Website and post counts overlap; range_match indicates an official crawler IP range match.":source==="sources"?"Recorded referrers and campaign tags, not GA4 sessions. No referrer does not prove direct traffic.":source==="network"?"Masked IPv4 /24 and IPv6 /48 networks. Counts represent website views, not unique people.":source==="visitors"?"Resolved browser/account identities, not unique people or total registered accounts.":"Website and post views are separate recorded events, not unique people."} {report?.small_groups_suppressed?"Small staff groups are suppressed.":""}{report?" Cutoff: "+new Date(report.end).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})+" IST.":""}</p>
      </div>
    </div>
  </section>;
}
