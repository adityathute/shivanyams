"use client";

import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { statisticsLabel } from "../../lib/statistics-labels";
import { StatisticsDetailDialog } from "./StatisticsDetailDialog";
import { StatisticsSkeleton } from "./StatisticsSkeleton";
import { ResponsiveNumber } from "./ResponsiveNumber";
import { useEffect, useState } from "react";
import Link from "next/link";
import { API_URL } from "../portal/category/CategoryGrid";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import { PERIOD_OPTIONS, type ExplorerSource } from "../../app/admin/statistics/statistics-navigation";
import "./AnalyticsExplorer.css";

type Source = ExplorerSource;
type Dimension = "page" | "device" | "browser" | "os" | "language" | "category" | "post" | "view_type" | "visitor_type" | "network" | "provider" | "utm_source" | "utm_medium" | "utm_campaign" | "utm_content" | "event_scope" | "traffic_kind" | "agent" | "verification" | "country" | "region" | "city" | "cohorts" | "sessions" | "entry" | "exit" | "retention" | "daily" | "engagement" | "interaction" | "usage_kind" | "tool" | "destination" | "workflow_action" | "contributor" | "submission";
type Step = { dimension: Dimension; value: string; label: string };
type Result = { key: string | number; views: number | null; label?: string; unit?: string };
type Report = { results: Result[]; total_groups: number; next_offset: number | null; end: string; start: string | null; small_groups_suppressed: boolean; geo_available?: boolean | null; definition?: string };
const labels: Record<Dimension, string> = { page: "Pages", device: "Devices", browser: "Browsers", os: "Operating systems", language: "Languages", category: "Categories", post: "Posts", view_type: "View types", visitor_type: "Visitor types", network: "Masked networks", provider: "Referrer providers", utm_source: "UTM sources", utm_medium: "UTM media", utm_campaign: "Campaigns", utm_content: "Campaign content", event_scope: "Event scopes", traffic_kind: "Traffic classification", agent: "Crawler agents", verification: "Verification", country: "Countries", region: "States / regions", city: "Cities", cohorts: "New and returning", sessions: "Estimated sessions", entry: "Entry pages", exit: "Exit pages", retention: "Retention", daily: "Daily active visitors", engagement: "Measured engagement", interaction: "Post interactions", usage_kind: "Usage types", tool: "Tools", destination: "Destination domains", workflow_action: "Workflow actions", contributor: "Submission authors", submission: "Submissions" };
const dimensions: Record<Source, Dimension[]> = { website: ["category", "page", "device", "browser", "os", "language"], post: ["category", "post", "device", "language", "view_type"], visitors: ["visitor_type"], network: ["network", "page", "device", "browser", "os", "language"], sources: ["provider", "utm_source", "utm_medium", "utm_campaign", "utm_content", "page", "device", "language"], classified: ["event_scope", "traffic_kind", "agent", "verification", "page"], audience: ["device", "os", "browser", "country", "region", "city", "language", "page"], behaviour: ["cohorts", "sessions", "entry", "exit", "retention", "daily", "engagement"], post_engagement: ["interaction", "category", "post"], usage: ["usage_kind", "page", "tool", "destination"], workspace: ["workflow_action", "contributor", "category", "submission"] };
const sourceLabels: Record<Source, string> = { website: "Website views", post: "Post views", visitors: "Unique visitors", network: "Network analytics", sources: "Traffic sources", classified: "Bots & internal traffic", audience: "Audience & geography", behaviour: "Visitor behaviour", post_engagement: "Post engagement", usage: "Search, tools & usage", workspace: "Workspace activity" };
const calendarPeriods = [["today","Today"],["week","This week"],["month","This month"],["year","This year"],["all","All time"]];
const periods = PERIOD_OPTIONS.map(({value,label}) => [value,label]);

const interactionLabels: Record<string,string> = {views:"Post views",likes:"Post likes",dislikes:"Post dislikes",comments:"Approved comments",replies:"Approved replies",shares:"Shares",saved:"Saved posts",questions:"Active questions",reports:"Post reports"};
const usageLabels: Record<string,string> = {tools:"Successful tool runs",guides:"Measured guide visits",guide_scroll:"Guide visits reaching 90% scroll",guide_complete:"Guide completion confirmations",videos:"Native video samples",youtube:"YouTube playback samples",scheme_click:"Scheme external link activations",search_views:"Search page views",search_history:"Retained account search entries",outbound:"Outbound link clicks"};
function groupLabel(dimension: Dimension, value: string | number, label?: string) {
  return statisticsLabel(label || String(value),dimension);
}
function metricLabel(source: Source, group: Dimension, row: Result, trail: Step[]) {
  if(source==="behaviour") return row.label || String(row.key);
  if(source==="visitors") return "Resolved visitor identities";
  if(source==="post") return "Post views";
  if(source==="website" || source==="sources" || source==="audience" || source==="network") return "Website views";
  if(source==="workspace") return "Workflow actions";
  if(source==="classified") return (trail.find(step=>step.dimension==="event_scope")?.value ?? (group==="event_scope"?String(row.key):""))==="post"?"Recorded post events":(trail.find(step=>step.dimension==="event_scope")?.value ?? String(row.key))==="website"?"Recorded website events":"Classified events";
  const dimension=source==="usage"?"usage_kind":"interaction";
  const key=trail.find(step=>step.dimension===dimension)?.value ?? String(row.key);
  return (source==="usage"?usageLabels:interactionLabels)[key] ?? (source==="usage"?"Recorded usage events":"Post interactions");
}
function metricValue(row: Result) {
  return row.views===null?"N/A":row.unit==="percent"||row.unit==="seconds"?row.views.toLocaleString("en-IN")+(row.unit==="percent"?"%":" s"):<ResponsiveNumber value={row.views}/>;
}
function AggregateBreakdown({ endpoint, source, period, cutoff, trail, group, row, options }: {
  endpoint:string;source:Source;period:string;cutoff:string;trail:Step[];group:Dimension;row:Result;options:Dimension[];
}) {
  const [dimension,setDimension]=useState(options[0]);
  const [offset,setOffset]=useState(0);
  const [pageSize,setPageSize]=useState(15);
  const [state,setState]=useState<{query:string;report?:Report;error?:string}|null>(null);
  const params=new URLSearchParams({source,period,as_of:cutoff,group:dimension??group,offset:String(offset),limit:String(pageSize)});
  for(const step of trail)params.set(step.dimension,step.value);
  params.set(group,String(row.key));
  const query=params.toString();
  useEffect(()=>{
    if(!dimension)return;
    const controller=new AbortController();
    authenticatedFetch(API_URL+endpoint+"?"+query,{signal:controller.signal,cache:"no-store"}).then(async response=>{
      if(!response.ok)throw Error("This breakdown is unavailable for the selected scope.");
      const data:Report=await response.json();
      if(!Array.isArray(data.results))throw Error("Invalid breakdown response.");
      if(!controller.signal.aborted)setState({query,report:data});
    }).catch(error=>{if(!controller.signal.aborted)setState({query,error:error instanceof Error?error.message:"Unable to load breakdown."});});
    return()=>controller.abort();
  },[endpoint,query,dimension]);
  const current=state?.query===query?state:null;
  if(!options.length)return <p className="admin-statistics-note">No further authorized breakdown is available for this group.</p>;
  const share = ["website","post","sources","audience"].includes(source) && typeof row.views==="number" && row.views>0;
  return <div className="statistics-breakdown">
    <div className="statistics-breakdown-header"><h3>Supporting breakdown</h3><label>Group by <select value={dimension} onChange={event=>{setDimension(event.target.value as Dimension);setOffset(0);}}>{options.map(option=><option key={option} value={option}>{labels[option]}</option>)}</select></label></div>
    <div className="statistics-table-scroll" tabIndex={0} role="region" aria-label="Supporting breakdown table" aria-busy={!current}><table className="statistics-table statistics-breakdown-table"><thead><tr><th scope="col">{labels[dimension]}</th><th scope="col">{metricLabel(source,group,row,trail)}</th>{share&&<th scope="col">Share of selection</th>}</tr></thead><tbody>
      {current?.report?.results.map(item=><tr key={String(item.key)}><td>{groupLabel(dimension,item.key,item.label)}</td><td>{metricValue(item)}</td>{share&&<td>{item.views==null?"—":(100*item.views/row.views!).toFixed(1)+"%"}</td>}</tr>)}
      {!current?<tr><td colSpan={share?3:2}><StatisticsSkeleton kind="rows" count={5}/></td></tr>:!current.report?.results.length&&<tr><td colSpan={share?3:2}>{current.error??"No reportable groups."}</td></tr>}
    </tbody></table></div>
    {current?.report&&<div className="admin-table-footer"><span>{current.report.results.length?offset+1:0}–{current.report.results.length?offset+current.report.results.length:0}{current.report.total_groups==null?"":" of "+current.report.total_groups} results</span><div className="admin-pagination"><ManagementPageSize value={pageSize} options={[10,15,25,30,50,100]} onChange={size=>{setPageSize(size);setOffset(0);}}/><ManagementPaginationNav page={Math.floor(offset/pageSize)+1} pages={Math.max(1,Math.ceil(current.report.total_groups/pageSize))} canNext={current.report.next_offset!=null} onPage={page=>setOffset((page-1)*pageSize)} onNext={()=>setOffset(current.report!.next_offset??offset)}/></div></div>}
    <p className="admin-statistics-note">Same reporting cutoff and selected filters. Suppressed groups and overlapping metrics may prevent the visible rows from adding up to the selected value.</p>
  </div>;
}

export function AnalyticsExplorer({ staffLevel, initialPeriod = "30", initialSource = "website", initialCutoff = "", onNavigate }: { staffLevel?: number; initialPeriod?: string; initialSource?: Source; initialCutoff?: string; onNavigate?: (source: Source, period: string, cutoff?: string) => void }) {
  const [source, setSource] = useState<Source>(initialSource);
  const [period, setPeriod] = useState(initialPeriod);
  const [selectedAggregate, setSelectedAggregate] = useState<{ key: string; row: Result } | null>(null);
  const [exportError, setExportError] = useState("");
  const [trail, setTrail] = useState<Step[]>([]);
  const [group, setGroup] = useState<Dimension>(initialSource === "workspace" ? "workflow_action" : initialSource === "usage" ? "usage_kind" : initialSource === "post_engagement" ? "interaction" : initialSource === "behaviour" ? "cohorts" : initialSource === "audience" ? "device" : initialSource === "classified" ? "event_scope" : initialSource === "sources" ? "provider" : initialSource === "network" ? "network" : initialSource === "visitors" ? "visitor_type" : "category");
  const [offset, setOffset] = useState(0);
  const [pageSize,setPageSize]=useState(25);
  const [cutoff, setCutoff] = useState(initialCutoff);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ key: string; report?: Report; error?: string } | null>(null);
  const publicKind = source === "classified" && trail.some(step => step.dimension === "traffic_kind" && step.value === "public");
  const classifiedScope = trail.find(step => step.dimension === "event_scope")?.value;
  const usageKind = trail.find(step => step.dimension === "usage_kind")?.value;
  const available = dimensions[source].filter(d => !(staffLevel !== undefined && d === "contributor") && !(source === "usage" && (usageKind ? (d === "tool" && usageKind !== "tools") || (d === "destination" && (usageKind !== "outbound" || staffLevel !== undefined)) || (d === "page" && usageKind === "search_history") : d !== "usage_kind")) && !(source === "behaviour" && staffLevel !== undefined && d !== "cohorts" && d !== "engagement") && !(staffLevel === 1 && d === "page") && !(staffLevel !== undefined && (d.startsWith("utm_") || d === "city")) && !(source === "classified" && ((staffLevel !== undefined && (d === "agent" || d === "page")) || (publicKind && (d === "agent" || d === "verification")) || (classifiedScope !== "website" && d === "page"))));
  const remaining = available.filter(d => !trail.some(step => step.dimension === d) && (source !== "post_engagement" || trail.length > 0 || d === "interaction") && (source !== "network" || trail.length > 0 || d === "network") && (source !== "classified" || (trail.length === 0 ? d === "event_scope" : !trail.some(step => step.dimension === "traffic_kind") ? d === "traffic_kind" : true)));
  const params = new URLSearchParams({ source, period, group, offset: String(offset), limit: String(pageSize) });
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

  function changeSource(nextSource: Source) {
    if (onNavigate && nextSource !== source) { onNavigate(nextSource, period, cutoff || report?.end); return; }
    reset(nextSource);
  }
  function changePeriod(nextPeriod: string) {
    if (onNavigate && nextPeriod !== period) { onNavigate(source, nextPeriod); return; }
    setPeriod(nextPeriod); reset();
  }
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
  // Only link scopes the records API can reproduce without dropping filters.
  function exactRecords(steps: Step[]): string | undefined {
    if (staffLevel !== undefined || !report || !["today","yesterday","24h","7","30","90","180","365","all"].includes(period)) return;
    if (source !== "website" && source !== "post") return;
    const params = new URLSearchParams({period, as_of:report.end});
    for (const step of steps) {
      if (source === "website" && step.dimension === "page" && step.value.startsWith("/")) params.set("path",step.value);
      else if (source === "post" && step.dimension === "post" && /^[1-9][0-9]*$/.test(step.value)) params.set("post_id",step.value);
      else if (["device","language"].includes(step.dimension) &&
        (step.dimension === "device" ? ["desktop","mobile","tablet","unknown"] : ["en","mr","hi"]).includes(step.value)) params.set(step.dimension,step.value);
      else if (source === "post" && step.dimension === "view_type" && ["page","quick_use"].includes(step.value)) params.set("view_type",step.value);
      else if (source === "post" && step.dimension === "category" && step.value && step.value.length <= 100) params.set("category",step.value);
      else return;
    }
    return "/admin/statistics/records/"+(source==="website"?"website_views":"post_views")+"?"+params.toString();
  }
  const recordsHref=exactRecords(trail);
  const visibleSources = (Object.keys(sourceLabels) as Source[]).filter(value=>((value!=="behaviour"&&value!=="usage")||staffLevel===undefined||staffLevel>=3)&&(value!=="network"||staffLevel===undefined)&&((value!=="sources"&&value!=="classified"&&value!=="audience"&&value!=="post_engagement")||staffLevel===undefined||staffLevel>=2));
  const max = Math.max(1, ...(report?.results.map(row => row.views ?? 0) ?? []));
  return <section className="analytics-explorer" aria-label="Analytics Explorer">
    <header className="analytics-explorer-header">
      <div><h2>Analytics Explorer</h2><p>Explore recorded traffic by selecting a branch.</p></div>
      <div className="analytics-explorer-controls">
        <select aria-label="Explorer reporting period" value={period} onChange={e => changePeriod(e.target.value)}>{(staffLevel === undefined ? periods : calendarPeriods).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select>
        <button type="button" onClick={() => {if (onNavigate && initialCutoff) { onNavigate(source,period); return; } setCutoff("");setOffset(0);setRevision(v => v+1);}}>Refresh</button>
      </div>
    </header>
    <div className="analytics-explorer-layout">
      <nav className="analytics-explorer-sources" aria-label="Analytics sections">
        <span className="analytics-explorer-nav-label">Reports</span>
        {visibleSources.map(value => <button type="button" key={value} aria-pressed={source===value} onClick={()=>changeSource(value)}>{sourceLabels[value]}<span aria-hidden="true">›</span></button>)}
      </nav>
      <div className="analytics-explorer-main">
        <label className="analytics-explorer-mobile-source"><span>Report</span><select value={source} onChange={e=>changeSource(e.target.value as Source)}>{visibleSources.map(value=><option key={value} value={value}>{sourceLabels[value]}</option>)}</select></label>
        <div className="analytics-explorer-section-title"><h3>{sourceLabels[source]}</h3><span>{report ? report.total_groups.toLocaleString("en-IN")+" groups" : "Report"}</span></div>
    <nav className="analytics-explorer-trail" aria-label="Explorer breadcrumbs">
      <button type="button" onClick={()=>navigate(0)}>Overview</button>
      {trail.map((step,i)=><span key={step.dimension}> <span aria-hidden="true">›</span> <button type="button" onClick={()=>navigate(i+1)}>{labels[step.dimension]}: {groupLabel(step.dimension,step.value,step.label)}</button></span>)}
    </nav>
    <div className="analytics-explorer-toolbar"><h3>{labels[group]}</h3><select aria-label="Group by" value={group} onChange={e=>{pinWindow();setGroup(e.target.value as Dimension);setOffset(0);}}>{remaining.map(d=><option key={d} value={d}>{labels[d]}</option>)}</select></div>
    <div aria-busy={!current} className="analytics-explorer-results">
      {!current?<StatisticsSkeleton kind="rows" count={6}/>:current.error?<p className="analytics-explorer-status" role="alert">{current.error} <button type="button" onClick={()=>setRevision(v=>v+1)}>Retry</button></p>:report?.results.length?report.results.map(row=><div className="analytics-explorer-result-item" key={String(row.key)}>
      {source==="visitors" && staffLevel===undefined ? <Link className="analytics-explorer-row analytics-explorer-record-link" href={"/admin/statistics/records/" + (row.key==="registered"?"users":"website_visitors") + "?" + new URLSearchParams({period,as_of:report.end,...(row.key==="anonymous"?{visitor_scope:"anonymous"}:{})}).toString()}><span className="analytics-explorer-row-label">{groupLabel(group,row.key,row.label)}</span><strong className="analytics-explorer-metric-value">{metricValue(row)}<small>{metricLabel(source,group,row,trail)}</small></strong><span aria-hidden="true">›</span></Link>:<button type="button" className="analytics-explorer-row" disabled={!canDrill(row)} onClick={()=>drill(row)}><span className="analytics-explorer-row-label">{groupLabel(group,row.key,row.label)}<span className="analytics-explorer-bar" aria-hidden="true" hidden={source==="behaviour"}><span style={{width:(100*(row.views ?? 0)/max)+"%"}}/></span></span><strong className="analytics-explorer-metric-value">{metricValue(row)}<small>{metricLabel(source,group,row,trail)}</small></strong>{canDrill(row)&&<span aria-hidden="true">›</span>}</button>}
      <button type="button" className="analytics-explorer-detail-action" aria-haspopup="dialog" onClick={()=>setSelectedAggregate({key,row})}>Details</button>
      </div>):<p className="analytics-explorer-status">No recorded groups for this selection.</p>}
    </div>
    {selectedAggregate?.key===key && report && (() => {
      const row=selectedAggregate.row;
      const metric=metricLabel(source,group,row,trail);
      const title=groupLabel(group,row.key,row.label);
      const rowRecords=exactRecords([...trail,{dimension:group,value:String(row.key),label:title}]);
      // Use only known supported dimensions. Complex classified/network/workspace
      // drills keep their existing navigation rather than guessing filter rules.
      const options:Dimension[]=!canDrill(row)?[]:source==="usage"?group==="usage_kind"?(row.key==="tools"?["tool","page"]:row.key==="outbound"&&staffLevel===undefined?["page","destination"]:["page"]):[]:
        ["website","post","sources","audience","post_engagement"].includes(source)?remaining.filter(d=>d!==group&&!(source==="post_engagement"&&d==="interaction")):[];
      const rolling=source==="behaviour"&&(group==="retention"||group==="daily");
      const periodText=rolling?"Metric-specific rolling window":([...periods,...calendarPeriods].find(([value])=>value===period)?.[1]??period);
      return <StatisticsDetailDialog title={title} subtitle={sourceLabels[source]+" · Aggregate report"} initials={title.slice(0,2).toUpperCase()}
        metrics={[{label:metric,value:metricValue(row)}]}
        sections={[
          {label:"Overview",fields:[{label:"Grouped by",value:labels[group]},{label:"Report",value:sourceLabels[source]},{label:"Reporting period",value:periodText},{label:"Start",value:report.start?new Date(report.start).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"}):"All history"},{label:"Cutoff (IST)",value:new Date(report.end).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})},{label:"Small-group protection",value:report.small_groups_suppressed?"Enabled":"Not applied"}],extra:<p className="admin-statistics-note">{report.definition || "Recorded aggregate analytics."}</p>},
          ...(options.length?[{label:"Breakdown",fields:[],extra:<AggregateBreakdown endpoint={endpoint} source={source} period={period} cutoff={report.end} trail={trail} group={group} row={row} options={options}/>}]:[]),
          {label:"Scope",fields:[...trail.map(step=>({label:labels[step.dimension],value:groupLabel(step.dimension,step.value,step.label)})),{label:labels[group],value:title}],extra:<>{staffLevel!==undefined&&<p className="admin-statistics-note">Staff reports contain authorized aggregates only.</p>}{rowRecords&&<Link className="analytics-explorer-record-link" href={rowRecords}>View matching records →</Link>}{canDrill(row)&&<button type="button" className="admin-secondary-button" onClick={()=>{drill(row);setSelectedAggregate(null);}}>Explore this group →</button>}</>}
        ]} onDismiss={()=>setSelectedAggregate(null)}/>;
    })()}
    {recordsHref && <Link className="analytics-explorer-record-link" href={recordsHref}>View individual records →</Link>}
    <div className="analytics-explorer-export"><span>Download displayed page</span><button type="button" disabled={!report} onClick={()=>downloadReport("json")}>Export page JSON</button><button type="button" disabled={!report} onClick={()=>downloadReport("csv")}>Export page CSV</button></div>
    {exportError&&<p role="alert">{exportError}</p>}
    {trail.length>0&&<button type="button" onClick={()=>navigate(trail.length-1)}>← Back</button>}
    {report&&<div className="admin-table-footer"><span>{report.results.length?offset+1:0}–{report.results.length?offset+report.results.length:0} of {report.total_groups} results</span><div className="admin-pagination"><ManagementPageSize value={pageSize} options={[10,15,25,30,50,100]} onChange={size=>{pinWindow();setPageSize(size);setOffset(0);}}/><ManagementPaginationNav page={Math.floor(offset/pageSize)+1} pages={Math.max(1,Math.ceil(report.total_groups/pageSize))} canNext={report.next_offset!=null} onPage={page=>{pinWindow();setOffset((page-1)*pageSize);}} onNext={()=>{if(report.next_offset!=null){pinWindow();setOffset(report.next_offset);}}}/></div></div>}
    <p className="analytics-explorer-note">{source==="workspace"?(report?.definition??"Recorded staff submission workflow actions."):source==="usage"?(report?.definition??"Recorded usage samples."):source==="post_engagement"?(report?.definition??"Post interaction rankings."):source==="behaviour"?(report?.definition??"Recorded behaviour summaries."):source==="audience"?"Approximate local GeoIP geography; at most 2,000 frequent IPs are looked up. Remaining views are Unknown. "+(report?.geo_available===false?"GeoIP database unavailable.":""):source==="classified"?"Recorded tracking events, not all HTTP requests. Website and post counts overlap; range_match indicates an official crawler IP range match.":source==="sources"?"Recorded referrers and campaign tags, not GA4 sessions. No referrer does not prove direct traffic.":source==="network"?"Masked IPv4 /24 and IPv6 /48 networks. Counts represent website views, not unique people.":source==="visitors"?"Resolved browser/account identities, not unique people or total registered accounts.":"Website and post views are separate recorded events, not unique people."} {report?.small_groups_suppressed?"Small staff groups are suppressed.":""}{report?" Cutoff: "+new Date(report.end).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})+" IST.":""}</p>
      </div>
    </div>
  </section>;
}
