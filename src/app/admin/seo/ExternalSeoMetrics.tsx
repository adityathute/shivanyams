"use client";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { formatAdminCategoryLabel } from "@/lib/admin-category-label";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
import { ModalCloseButton } from "@/components/admin/ModalCloseButton";
import { ExternalMetricsSkeleton } from "./WebsiteSeoSkeleton";
import { readSeoMetricsCache, saveSeoMetricsCache, clearSeoMetricsCache } from "./seo-session-cache";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { AlertCircleIcon, ArrowLeftIcon, ArrowRightIcon, ChevronDownIcon, ChevronUpIcon, SearchIcon, Select } from "shivanya-ui";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { adminFetch } from "../admin-utils";
import "./index-coverage.css";
import "./page-rankings.css";
import "./external-seo-metrics.css";

type Service = "search-pages" | "search-console" | "inspection" | "crux" | "pagespeed" | "pagespeed-desktop";
type PageMetrics = {clicks:number;impressions:number;ctr:number;position:number};
type PageRow = {url:string;current:PageMetrics|null;previous:PageMetrics|null};
type Payload = {
  rows?: PageRow[]; previous_start?:string; previous_end?:string; limit_reached?:boolean; row_limit?:number;
  available: boolean; retrieved_at?: string; property?: string;
  start?: string; end?: string; origin?: string; url?: string;
  period?: {firstDate?: {year:number; month:number; day:number}; lastDate?: {year:number; month:number; day:number}};
  metrics?: Record<string, number | null>; scores?: Record<string, number | null>;
  result?: Record<string, string | null>;
};
type Measurement = {
  available: boolean; configured: boolean; due: boolean; reason: string;
  report: Payload | null; previous: Payload | null; attempted_at: string | null; next_refresh: string | null;
  last_attempt: {available:boolean;reason:string;no_field_data:boolean} | null;
};
const services: {id:Service;title:string;description:string}[] = [
  {id:"search-console",title:"Google Search Console",description:"Finalized 30-day web-search property totals."},
  {id:"inspection",title:"Homepage index inspection",description:"Google’s stored homepage index status, not sitewide coverage."},
  {id:"crux",title:"Chrome UX Report",description:"Mobile real-user measurements at the 75th percentile."},
  {id:"pagespeed",title:"PageSpeed Insights",description:"Mobile homepage Lighthouse lab test."},
  {id:"pagespeed-desktop",title:"PageSpeed Insights · Desktop",description:"Desktop homepage Lighthouse lab test."},
];
const display=(n:number|null|undefined,suffix="")=>typeof n==="number"&&Number.isFinite(n)?n.toLocaleString(undefined,{maximumFractionDigits:2})+suffix:"—";
const dateTime=(value?:string|null)=>value?new Date(value).toLocaleString():"Not yet retrieved";
const endpoint=(service:string)=>API_URL+"/admin/seo/metrics/"+service+"/";
function Delta({value,previous,suffix=""}:{value?:number|null;previous?:number|null;suffix?:string}){
  if(value==null||previous==null)return null;
  const delta=value-previous;
  return <small className="seo-metric-delta">{delta>0?"+":""}{display(delta,suffix)} vs previous</small>;
}
function Metric({label,value,previous,suffix=""}:{label:string;value?:number|null;previous?:number|null;suffix?:string}){
  return <div className="seo-metric-tile"><small>{label}</small><strong>{display(value,suffix)}</strong><Delta value={value} previous={previous} suffix={suffix}/></div>;
}
function Score({label,value,previous}:{label:string;value?:number|null;previous?:number|null}){
  const tone=value==null?"neutral":value>=90?"good":value>=50?"warning":"poor";
  return <div className="seo-lighthouse-score"><svg viewBox="0 0 80 80" role="img" aria-label={label+" "+display(value)+" out of 100"} data-tone={tone}><circle cx="40" cy="40" r="33" fill="none" stroke="currentColor" strokeWidth="5" opacity=".15"/><circle cx="40" cy="40" r="33" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" pathLength="100" strokeDasharray={(value??0)+" 100"} transform="rotate(-90 40 40)"/><text x="40" y="47" fontSize="23" fontWeight="700" textAnchor="middle" fill="currentColor">{display(value)}</text></svg><strong>{label}</strong><Delta value={value} previous={previous}/></div>;
}
function Report({service,value,previous}:{service:Service;value:Payload;previous:Payload|null}){
  const m=value.metrics,p=previous?.metrics;
  if(service==="search-console")return <><small>{value.start} – {value.end} · Pacific time</small><div className="seo-metric-tiles"><Metric label="Clicks" value={m?.clicks} previous={p?.clicks}/><Metric label="Impressions" value={m?.impressions} previous={p?.impressions}/><Metric label="CTR" value={m?.ctr==null?null:m.ctr*100} previous={p?.ctr==null?null:p.ctr*100} suffix="%"/><Metric label="Average position" value={m?.position} previous={p?.position}/></div></>;
  if(service==="inspection"){const result=value.result??{};return <><strong className="seo-index-verdict" data-pass={result.verdict==="PASS"}>{result.coverageState||"Index status unavailable"}</strong><dl><div><dt>Indexing</dt><dd>{result.indexingState==="INDEXING_ALLOWED"?"Allowed":result.indexingState||"Unknown"}</dd></div><div><dt>Robots.txt</dt><dd>{result.robotsTxtState||"Unknown"}</dd></div><div><dt>Canonical</dt><dd>{result.googleCanonical&&result.userCanonical?result.googleCanonical===result.userCanonical?"Matching":"Different":"Unknown"}</dd></div><div><dt>Last crawl</dt><dd>{dateTime(result.lastCrawlTime)}</dd></div></dl><details className="seo-audit-disclosure"><summary><span>Technical details</span><span className="seo-disclosure-icons" aria-hidden="true"><ChevronDownIcon size={14} className="seo-disclosure-down"/><ChevronUpIcon size={14} className="seo-disclosure-up"/></span></summary><dl>{Object.entries(result).map(([key,val])=><div key={key}><dt>{key}</dt><dd>{val||"Not available"}</dd></div>)}</dl></details></>;}
  if(service==="crux")return <><div className="seo-metric-tiles"><Metric label="LCP" value={m?.lcp_ms} previous={p?.lcp_ms} suffix=" ms"/><Metric label="INP" value={m?.inp_ms} previous={p?.inp_ms} suffix=" ms"/><Metric label="CLS" value={m?.cls} previous={p?.cls}/><Metric label="TTFB" value={m?.ttfb_ms} previous={p?.ttfb_ms} suffix=" ms"/></div></>;
  return <><div className="seo-lighthouse-scores">{(["performance","accessibility","seo"] as const).map(key=><Score key={key} label={key==="seo"?"SEO":key[0].toUpperCase()+key.slice(1)} value={value.scores?.[key]} previous={previous?.scores?.[key]}/>)}</div><div className="seo-metric-tiles"><Metric label="Lab LCP" value={m?.lcp_ms==null?null:m.lcp_ms/1000} previous={p?.lcp_ms==null?null:p.lcp_ms/1000} suffix=" s"/><Metric label="Lab CLS" value={m?.cls} previous={p?.cls}/><Metric label="Total blocking time" value={m?.tbt_ms} previous={p?.tbt_ms} suffix=" ms"/><Metric label="Speed index" value={m?.speed_index_ms==null?null:m.speed_index_ms/1000} previous={p?.speed_index_ms==null?null:p.speed_index_ms/1000} suffix=" s"/></div></>;
}
function SearchPageReport({state,busy,error,refresh,disabled=false}:{state?:Measurement;busy:boolean;error?:string;refresh:()=>void;disabled?:boolean}){
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("all");
  const [sort,setSort]=useState<keyof PageMetrics>("clicks");
  const [ascending,setAscending]=useState(false);
  const [pageSize,setPageSize]=useState(15);
  const [page,setPage]=useState(0);
  const report=state?.report;
  const allRows=report?.rows??[];
  const totals=allRows.reduce((acc,row)=>{if(row.current){acc.count++;acc.clicks+=row.current.clicks;acc.impressions+=row.current.impressions;acc.weighted+=row.current.position*row.current.impressions;if(row.current.clicks>0)acc.clicked++;}return acc;},{count:0,clicks:0,impressions:0,weighted:0,clicked:0});
  const columns: {key:keyof PageMetrics;label:string}[]=[{key:"clicks",label:"Clicks"},{key:"impressions",label:"Impressions"},{key:"ctr",label:"CTR"},{key:"position",label:"Avg. position"}];
  const pagePath=(url:string)=>{try{const parsed=new URL(url);return parsed.pathname+parsed.search;}catch{return url;}};
  const categoryOf=(url:string)=>{const part=pagePath(url).split("/").filter(Boolean)[0]?.split("?")[0]??"";return ["jobs","schemes","guides","exams","admit-cards","results","tools","videos"].includes(part)?part:"other";};
  const rows=allRows.filter(row=>(category==="all"||categoryOf(row.url)===category)&&row.url.toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>{
    const x=a.current?.[sort],y=b.current?.[sort];
    if(x==null)return y==null?a.url.localeCompare(b.url):1;
    if(y==null)return -1;
    return (ascending?x-y:y-x)||a.url.localeCompare(b.url);
  });
  const totalPages=Math.max(1,Math.ceil(rows.length/pageSize));
  const currentPage=Math.min(page,totalPages-1);
  return <article className="admin-post-panel seo-website-panel seo-page-rankings">
    <div className="admin-panel-heading seo-flow-heading"><button type="button" className="admin-secondary-button seo-heading-action seo-ranking-refresh" aria-label="Refresh rankings" title="Refresh rankings" aria-busy={busy} disabled={disabled||busy||!state?.configured} onClick={refresh}><RefreshGlyph size={15} spinning={busy}/><span>Refresh</span></button><h2>Google page rankings</h2><p>Finalized web-search metrics by canonical URL · manual refresh</p></div>
    {error&&<p role="alert" className="admin-error">{error} {report?"Saved report retained.":""}</p>}
    {state?.reason&&<p className="seo-metric-unavailable">{state.reason}</p>}
    {!report&&<div className="seo-report-empty" role="status"><AlertCircleIcon size={18} decorative/><div><strong>{busy?"Collecting page rankings…":"No saved page ranking report yet"}</strong><small>{!state?"Waiting for saved reports.":state.configured?"Refresh rankings to retrieve a report.":"Configure Search Console to retrieve rankings."}</small></div></div>}
    {report&&<>
      <div className="seo-ranking-summary"><Metric label="Returned URLs (both periods)" value={allRows.length}/><Metric label="Current clicks" value={totals.count?totals.clicks:null}/><Metric label="Current impressions" value={totals.count?totals.impressions:null}/><Metric label="Current CTR" value={totals.impressions?100*totals.clicks/totals.impressions:null} suffix="%"/><Metric label="Current avg. position" value={totals.impressions?totals.weighted/totals.impressions:null}/><Metric label="URLs with current clicks" value={totals.clicked}/></div>
      <div className="seo-ranking-dates"><div><small>Current period · Pacific time</small><strong>{report.start} – {report.end}</strong></div><div><small>Previous period · Pacific time</small><strong>{report.previous_start} – {report.previous_end}</strong></div><div><small>Last retrieved</small><strong>{dateTime(report.retrieved_at)}</strong></div></div>
      <div className="seo-ranking-filters">
        <ManagementSearch className="seo-ranking-search" aria-label="Search page URLs" placeholder="Search post URL or slug" value={query} onValueChange={value=>{setQuery(value);setPage(0);}}/>
        <div className="seo-ranking-sort"><Select size="sm" fullWidth aria-label="Page category" value={category} options={[{value:"all",label:"All categories"},...["jobs","schemes","guides","exams","admit-cards","results","tools","videos","other"].map(value=>({value,label:formatAdminCategoryLabel(value)}))]} onChange={event=>{setCategory(event.target.value);setPage(0);}}/></div>
        <div className="seo-ranking-sort"><Select size="sm" fullWidth aria-label="Sort page rankings" value={sort+":"+(ascending?"asc":"desc")} options={[{value:"clicks:desc",label:"Most clicks"},{value:"clicks:asc",label:"Fewest clicks"},{value:"impressions:desc",label:"Most impressions"},{value:"impressions:asc",label:"Fewest impressions"},{value:"ctr:desc",label:"Highest CTR"},{value:"ctr:asc",label:"Lowest CTR"},{value:"position:asc",label:"Best average position"},{value:"position:desc",label:"Worst average position"}]} onChange={event=>{const [key,direction]=event.target.value.split(":");setSort(key as keyof PageMetrics);setAscending(direction==="asc");setPage(0);}}/></div>
      </div>
      <div className="statistics-table-scroll" role="region" aria-label="Google page rankings" tabIndex={0}><table className="statistics-table seo-ranking-table"><thead><tr><th scope="col">Page URL</th>{columns.map(col=><th key={col.key} scope="col" aria-sort={sort===col.key?(ascending?"ascending":"descending"):"none"}><button type="button" className="seo-ranking-column" onClick={()=>{setAscending(sort===col.key?!ascending:col.key==="position");setSort(col.key);setPage(0);}}>{col.label}<span aria-hidden="true">{sort===col.key?(ascending?"↑":"↓"):"↕"}</span></button></th>)}<th scope="col">Position change</th></tr></thead><tbody>
      {rows.slice(currentPage*pageSize,(currentPage+1)*pageSize).map(row=>{
        const delta=row.current&&row.previous?row.previous.position-row.current.position:null;
        return <tr key={row.url}><td style={{overflowWrap:"anywhere"}}>{/^https:\/\//i.test(row.url)?<a className="seo-ranking-url" href={row.url} target="_blank" rel="noopener noreferrer" title={row.url}>{pagePath(row.url)}</a>:row.url}</td><td>{display(row.current?.clicks)}</td><td>{display(row.current?.impressions)}</td><td>{display(row.current?row.current.ctr*100:null,"%")}</td><td>{display(row.current?.position)}</td><td data-trend={delta==null||delta===0?"neutral":delta>0?"good":"poor"}>{delta==null?<><span className="seo-ranking-missing-desktop">{row.current?"No previous data":row.previous?"No current data":"No data"}</span><span className="seo-ranking-missing-mobile" aria-label={row.current?"No previous data":row.previous?"No current data":"No data"} title={row.current?"No previous data":row.previous?"No current data":"No data"}>—</span></>:delta>0?"↑ "+display(delta)+" better":delta<0?"↓ "+display(-delta)+" worse":"Unchanged"}</td></tr>;
      })}
      {!rows.length&&<tr><td colSpan={6}>No returned page rows match this filter.</td></tr>}
      </tbody></table></div>
      <nav className="seo-ranking-pagination" aria-label="Google page ranking pagination"><small className="seo-ranking-page-count" aria-live="polite">Showing {rows.length?currentPage*pageSize+1:0}–{Math.min((currentPage+1)*pageSize,rows.length)} of {rows.length} URLs</small><div className="seo-ranking-pagination-controls"><div className="seo-ranking-page-size"><Select size="sm" aria-label="Rows per page" value={String(pageSize)} options={[15,30,50].map(n=>({value:String(n),label:n+" rows"}))} onChange={event=>{setPageSize(Number(event.target.value));setPage(0);}}/></div><button type="button" className="admin-secondary-button" aria-label="Previous page" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}><ArrowLeftIcon size={14} decorative/></button><small>{currentPage+1} / {totalPages}</small><button type="button" className="admin-secondary-button" aria-label="Next page" disabled={currentPage+1>=totalPages} onClick={()=>setPage(currentPage+1)}><ArrowRightIcon size={14} decorative/></button></div></nav>
      <p className="seo-metric-limitations">Lower position is better; missing data is not rank zero. Google may omit rows (up to {report.row_limit??1000} requested per period).{report.limit_reached?" Row limit reached.":""} Summary uses all returned current rows; CTR and position are impression-weighted. Page totals may differ from property totals. Average position is not a live rank.</p>
    </>}
  </article>;
}
type Coverage = { source?: string; property: string; report_date: string; indexed: number; not_indexed: number; retrieved_at: string };
type CoverageState = { property: string | null; report: Coverage | null; previous?: Coverage | null; reason: string };

function CoverageDistribution({indexed,notIndexed}:{indexed:number|null;notIndexed:number|null}){
  const total=(indexed??0)+(notIndexed??0), percent=total&&indexed!==null?100*indexed/total:null;
  return <div className="seo-coverage-distribution"><div><span>Indexed {display(percent,"%")}</span><span>Not indexed {display(percent===null?null:100-percent,"%")}</span></div><div className="seo-coverage-bar" role="img" aria-label={"Indexed "+display(percent,"%")}>{percent!==null&&<><span style={{width:percent+"%"}}/><span style={{width:(100-percent)+"%"}}/></>}</div></div>;
}
function IndexCoverage({state,onSaved,disabled=false}:{state?:CoverageState;onSaved:(state:CoverageState)=>void;disabled?:boolean}){
  const [reportDate,setReportDate]=useState("");
  const [indexed,setIndexed]=useState("");
  const [notIndexed,setNotIndexed]=useState("");
  const [saving,setSaving]=useState(false);
  const [message,setMessage]=useState("");
  const [failed,setFailed]=useState(false);
  const report=state?.report;
  const previous=state?.previous;
  const total=report?report.indexed+report.not_indexed:0;
  const percent=total&&report?100*report.indexed/total:null;
  const [method,setMethod]=useState<"import"|"manual"|null>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{if(!method)return;const node=dialog.current;if(!node)return;const previousFocus=document.activeElement;node.showModal();return()=>{node.close();if(previousFocus instanceof HTMLElement&&previousFocus.isConnected)previousFocus.focus();};},[method]);
  const [file,setFile]=useState<File|null>(null);
  const [preview,setPreview]=useState<Pick<Coverage,"property"|"report_date"|"indexed"|"not_indexed">|null>(null);
  const [confirmed,setConfirmed]=useState(false);
  const [previewing,setPreviewing]=useState(false);
  const fileInput=useRef<HTMLInputElement>(null);
  const resetFile=()=>{setFile(null);setPreview(null);setConfirmed(false);if(fileInput.current)fileInput.current.value="";};
  const openEditor=(next:"import"|"manual")=>{resetFile();setMessage("");setFailed(false);setReportDate(report?.report_date??"");setIndexed(report?String(report.indexed):"");setNotIndexed(report?String(report.not_indexed):"");setMethod(next);};
  const closeEditor=()=>{if(!saving&&!previewing){resetFile();setMessage("");setMethod(null);}};
  const validCounts=/^\d+$/.test(indexed)&&/^\d+$/.test(notIndexed)&&Number(indexed)<=2147483647&&Number(notIndexed)<=2147483647;
  const draftTotal=validCounts?Number(indexed)+Number(notIndexed):null;
  const draftPercent=draftTotal?100*Number(indexed)/draftTotal:null;
  const saveIcon=<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2Z"/><path d="M7 3v6h10V3M7 21v-8h10v8"/></svg>;
  async function uploadReport(commit:boolean, selected:File|null=file){
    if(!state?.property||!selected||saving||previewing||commit&&(!confirmed||preview?.property!==state.property))return;
    if(selected.size>20*1024*1024){setFailed(true);setMessage("Report exceeds 20 MB.");return;}
    if(commit)setSaving(true);else{setPreviewing(true);setPreview(null);setConfirmed(false);}
    setFailed(false);setMessage("");
    try{
      const body=new FormData();body.append("report",selected);
      if(commit){body.append("confirmed","true");body.append("property",state.property);}
      const response=await adminFetch(endpoint(commit?"index-coverage-import":"index-coverage-preview"),{method:"POST",body,cache:"no-store"});
      const result=await response.json();
      if(!response.ok)throw new Error(typeof result.detail==="string"?result.detail:Array.isArray(result)?result.join(" "):"Unable to read the indexing report.");
      if(commit){onSaved(result as CoverageState);resetFile();setMethod(null);setMessage("Report saved. Command Center updates after its cached summary refreshes.");}
      else setPreview(result);
    }catch(error){setFailed(true);setMessage(error instanceof Error?error.message:"Report unavailable.");}
    finally{setSaving(false);setPreviewing(false);}
  }
  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!state?.property||saving)return;
    if(!reportDate||!/^\d+$/.test(indexed)||!/^\d+$/.test(notIndexed)){
      setFailed(true);setMessage("Enter the report date and both exact counts.");return;
    }
    setSaving(true);setMessage("");setFailed(false);
    try{
      const response=await adminFetch(endpoint("index-coverage"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({property:state.property,report_date:reportDate,indexed:Number(indexed),not_indexed:Number(notIndexed)}),cache:"no-store"});
      const result=await response.json();
      if(!response.ok)throw new Error(typeof result.detail==="string"?result.detail:Array.isArray(result)?result.join(" "):"Unable to save the indexing report.");
      onSaved(result as CoverageState);
      setMethod(null);
      setMessage("Report saved. Command Center updates after its cached summary refreshes.");
      setReportDate("");setIndexed("");setNotIndexed("");
    }catch(error){setFailed(true);setMessage(error instanceof Error?error.message:"Unable to save the indexing report.");}
    finally{setSaving(false);}
  }
  return <article id="google-page-indexing" className="seo-external-card" style={{scrollMarginTop:"6rem"}}>
    <div className="seo-metric-card-heading seo-flow-heading seo-coverage-heading"><div className="seo-coverage-header-actions"><button type="button" className="admin-secondary-button" title="Import report" aria-label="Import report" disabled={disabled||!state?.property||saving||previewing} onClick={()=>openEditor("import")}><svg width="15" height="15" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/></svg><span>Import report</span></button><button type="button" className="admin-secondary-button" title="Manual entry" aria-label="Manual entry" disabled={disabled||!state?.property||saving||previewing} onClick={()=>openEditor("manual")}><svg width="15" height="15" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m14 5 5 5M4 20l4-1 12-12-4-4L4 15z"/></svg><span>Manual entry</span></button><a className="admin-secondary-button seo-open-report" href={state?.property?"https://search.google.com/search-console/index?resource_id="+encodeURIComponent(state.property):"https://search.google.com/search-console"} target="_blank" rel="noopener noreferrer" aria-label="Open report" title="Open report"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 5h6v6m0-6-9 9M19 13v6H5V5h6"/></svg><span>Open report</span></a></div><h3>Google page indexing</h3><p>All known pages · {state?.property??"Property not configured"}</p></div>
    {report?<><div className="seo-metric-tiles seo-coverage-summary"><Metric label="Total known pages" value={total} previous={previous?previous.indexed+previous.not_indexed:null}/><Metric label="Indexed" value={report.indexed} previous={previous?.indexed}/><Metric label="Not indexed" value={report.not_indexed} previous={previous?.not_indexed}/></div><div className="seo-coverage-distribution"><div><span>Indexed {display(percent,"%")}</span><span>Not indexed {display(percent===null?null:100-percent,"%")}</span></div><div className="seo-coverage-bar" role="img" aria-label={"Indexed "+display(percent,"%")} >{percent!==null&&<><span style={{width:percent+"%"}}/><span style={{width:(100-percent)+"%"}}/></>}</div></div><div className="seo-ranking-dates"><div><small>Report date</small><strong>{report.report_date}</strong></div><div><small>Source · saved {dateTime(report.retrieved_at)}</small><strong>{report.source==="import-gsc"?"Google report import":"Manual entry"}</strong></div><div><small>Previous comparison</small><strong>{previous?.report_date??"No previous report"}</strong></div></div></>:<div className="seo-report-empty" role="status"><AlertCircleIcon size={18} decorative/><div><strong>No saved indexing report</strong><small>Import a Google report or enter exact counts manually.</small></div></div>}
    <p>Use the exact totals from the same Search Console property and report date. Do not use sitemap-only or issue-detail totals. Not indexed includes legitimate exclusions.</p>
    {state?.reason&&<p className="seo-metric-unavailable">{state.reason}</p>}
    {!method&&message&&<p role={failed?"alert":"status"} className={failed?"admin-error":undefined}>{message}</p>}
    {method&&<dialog ref={dialog} className="seo-coverage-dialog" aria-labelledby="seo-coverage-dialog-title" onCancel={event=>{event.preventDefault();closeEditor();}}>
      <section className="seo-coverage-modal">
        <header className="seo-coverage-modal-header"><div><small>SHIVANYAMS SEO MANAGEMENT</small><h2 id="seo-coverage-dialog-title">{method==="import"?"Import Indexing Report":"Manual Indexing Report"}</h2><p>{state?.property}</p></div><ModalCloseButton onClick={closeEditor} disabled={saving||previewing}/></header>
        <div className="seo-coverage-modal-body">
          {method==="import"?<>
            <section className="seo-coverage-modal-card">
              <strong>Google Search Console report</strong>
              <p>Export All known pages from the configured property.</p>
              <input className="seo-coverage-file-input" ref={fileInput} type="file" accept=".zip,.csv,.xlsx" disabled={saving||previewing} onChange={event=>{const selected=event.target.files?.[0]??null;setFile(selected);setPreview(null);setConfirmed(false);if(selected)void uploadReport(false,selected);}}/>
              <div className="seo-coverage-dropzone" onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();if(saving||previewing)return;const selected=event.dataTransfer.files[0];if(selected){setFile(selected);setPreview(null);setConfirmed(false);void uploadReport(false,selected);}}}>
                <svg width="32" height="32" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/></svg>
                <strong>{file?file.name:"Drag and drop your report here"}</strong>
                <small>English ZIP, CSV or Excel (.xlsx) · Maximum 20 MB</small>
                <button type="button" className="admin-secondary-button" disabled={saving||previewing} onClick={()=>fileInput.current?.click()}>Choose file</button>
                {file&&<button type="button" className="admin-secondary-button" disabled={saving||previewing} onClick={resetFile}>Remove file</button>}
              </div>
              {previewing&&<p role="status"><RefreshGlyph spinning size={15}/> Reading report…</p>}
            </section>
            {preview&&<section className="seo-coverage-modal-card"><strong>Report preview · {preview.report_date}</strong><div className="seo-metric-tiles seo-coverage-summary"><Metric label="Total pages" value={preview.indexed+preview.not_indexed}/><Metric label="Indexed" value={preview.indexed}/><Metric label="Not indexed" value={preview.not_indexed}/></div><CoverageDistribution indexed={preview.indexed} notIndexed={preview.not_indexed}/><label className="seo-coverage-confirm"><input type="checkbox" checked={confirmed} disabled={saving} onChange={event=>setConfirmed(event.target.checked)}/>I confirm this export is from {preview.property} and All known pages (the chart alone cannot prove this).</label>{report&&preview.report_date<report.report_date&&<small role="alert">An existing report has a newer date.</small>}</section>}
          </>:<>
            <form id="seo-coverage-manual-form" className="seo-coverage-modal-card seo-coverage-manual" onSubmit={save}>
              <strong>Report information</strong>
              <label>Report date<input type="date" required min={report?.report_date} value={reportDate} onChange={event=>setReportDate(event.target.value)} disabled={saving}/></label>
              <div className="seo-coverage-count-inputs"><label>Indexed pages<input type="number" min="0" max="2147483647" step="1" required value={indexed} onChange={event=>setIndexed(event.target.value)} disabled={saving}/></label><label>Not indexed pages<input type="number" min="0" max="2147483647" step="1" required value={notIndexed} onChange={event=>setNotIndexed(event.target.value)} disabled={saving}/></label></div>
            </form>
            <section className="seo-coverage-modal-card"><strong>Report summary</strong><div className="seo-metric-tiles seo-coverage-summary"><Metric label="Total pages" value={draftTotal}/><Metric label="Indexed" value={validCounts?Number(indexed):null}/><Metric label="Not indexed" value={validCounts?Number(notIndexed):null}/></div><CoverageDistribution indexed={draftPercent===null?null:Number(indexed)} notIndexed={draftPercent===null?null:Number(notIndexed)}/></section>
          </>}
          <p>Use exact counts from the original report. Not indexed includes legitimate exclusions.</p>
          {message&&<p role={failed?"alert":"status"} className={failed?"admin-error":undefined}>{message}</p>}
        </div>
        <footer className="seo-coverage-modal-footer">{method==="import"?<button type="button" className="admin-primary-button" aria-busy={saving} disabled={saving||previewing||!preview||!confirmed||preview.property!==state?.property||!!(report&&preview.report_date<report.report_date)} onClick={()=>void uploadReport(true)}>{saving?<RefreshGlyph spinning size={15}/>:saveIcon} Save report</button>:<button type="submit" form="seo-coverage-manual-form" className="admin-primary-button" aria-busy={saving} disabled={saving||!validCounts||!reportDate||!!(report&&reportDate<report.report_date)}>{saving?<RefreshGlyph spinning size={15}/>:saveIcon} Save report</button>}</footer>
      </section>
    </dialog>}
  </article>;
}

export type WebsiteExternalEvidence = {crux?:Payload|null;coverage?:Coverage|null};
type SavedMetrics = {data:Partial<Record<Service,Measurement>>;coverage?:CoverageState};
export function ExternalSeoMetrics({accountId,onEvidence}:{accountId:string;onEvidence?:(evidence:WebsiteExternalEvidence)=>void}){
  const scope=accountId+":"+API_URL;
  const [cached]=useState(()=>readSeoMetricsCache<SavedMetrics>(scope));
  const [data,setData]=useState<Partial<Record<Service,Measurement>>>(()=>cached?.data??{});
  const [coverage,setCoverage]=useState<CoverageState|undefined>(()=>cached?.coverage);
  const [busy,setBusy]=useState<Partial<Record<Service,boolean>>>({});
  const [errors,setErrors]=useState<Partial<Record<Service,string>>>({});
  const [summaryError,setSummaryError]=useState("");
  const [summaryLoading,setSummaryLoading]=useState(true);
  const [summaryReady,setSummaryReady]=useState(false);
  const [device,setDevice]=useState<"pagespeed"|"pagespeed-desktop">("pagespeed");
  const pending=useRef(new Map<Service,AbortController>());
  const load=useCallback(async(service:Service,manual:boolean)=>{
    if(pending.current.has(service))return;
    const controller=new AbortController();
    pending.current.set(service,controller);setBusy(value=>({...value,[service]:true}));setErrors(value=>({...value,[service]:""}));
    try{const response=await adminFetch(endpoint(service),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({manual}),signal:controller.signal,cache:"no-store"});
      if(!response.ok)throw new Error("Measurement request returned HTTP "+response.status);
      const result:Measurement=await response.json();
      if(!controller.signal.aborted)setData(value=>({...value,[service]:result}));
    }catch(err){if(!controller.signal.aborted)setErrors(value=>({...value,[service]:err instanceof Error?err.message:"Refresh unavailable."}));}
    finally{if(pending.current.get(service)===controller){pending.current.delete(service);if(!controller.signal.aborted)setBusy(value=>({...value,[service]:false}));}}
  },[]);
  useEffect(()=>{
    const controller=new AbortController(),requests=pending.current;
    async function initialize(){
      try{const response=await adminFetch(endpoint("summary"),{signal:controller.signal,cache:"no-store"});
        if(controller.signal.aborted)return;
        if(response.status===401||response.status===403){
          clearSeoMetricsCache();setData({});setCoverage(undefined);
        }
        if(!response.ok)throw new Error("Saved reports could not be loaded.");
        const result:Record<Service,Measurement>&{"index-coverage"?:CoverageState}=await response.json();
        if(controller.signal.aborted)return;
        setData(result);setCoverage(result["index-coverage"]);setSummaryError("");setSummaryReady(true);setSummaryLoading(false);
        // Sequential requests avoid running two Lighthouse tests concurrently on a small server.
        for(const service of services){if(controller.signal.aborted)break;if(result[service.id]?.due)await load(service.id,false);}
      }catch(err){if(!controller.signal.aborted){setSummaryError(err instanceof Error?err.message:"Reports unavailable.");setSummaryLoading(false);}}
    }
    void initialize();
    return()=>{controller.abort();requests.forEach(request=>request.abort());requests.clear();};
  },[load]);
  const [refreshingAll,setRefreshingAll]=useState(false);
  const refreshAllGuard=useRef(false);
  async function refreshAll(){
    if(refreshAllGuard.current||pending.current.size)return;
    refreshAllGuard.current=true;setRefreshingAll(true);
    try{for(const service of services){if(data[service.id]?.configured)await load(service.id,true);}}
    finally{refreshAllGuard.current=false;setRefreshingAll(false);}
  }
  const anyBusy=summaryLoading||refreshingAll||Object.values(busy).some(Boolean);
  useEffect(()=>{if(summaryReady)saveSeoMetricsCache(scope,{data,coverage});},[scope,summaryReady,data,coverage]);
  useEffect(()=>{onEvidence?.({crux:data.crux?.report,coverage:coverage?.report});},[onEvidence,data.crux?.report,coverage?.report]);
  if(summaryLoading&&!cached)return <ExternalMetricsSkeleton/>;
  function renderCard(service:typeof services[number]){
      const state=data[service.id],value=state?.report;
      return <article id={service.id==="search-console"?"google-search-performance":undefined} style={service.id==="search-console"?{scrollMarginTop:"6rem"}:undefined} className={"seo-external-card seo-measurement-card"+(service.id.startsWith("pagespeed")?" seo-device-card":"")} data-device={service.id.startsWith("pagespeed")?service.id:undefined} key={service.id}>
        <div className="seo-metric-card-heading seo-flow-heading seo-measurement-heading"><button type="button" className="admin-secondary-button seo-metric-load seo-heading-action" aria-label={"Refresh "+service.title} title={"Refresh "+service.title} aria-busy={!!busy[service.id]} disabled={anyBusy||!summaryReady||!state?.configured} onClick={()=>void load(service.id,true)}><RefreshGlyph size={15} spinning={!!busy[service.id]}/><span>Refresh</span></button><h3>{service.id==="pagespeed"?"Mobile":service.id==="pagespeed-desktop"?"Desktop":service.title}</h3><p>{service.description}</p></div>
        {value&&<Report service={service.id} value={value} previous={state.previous}/>}
        {errors[service.id]&&<p role="alert" className="seo-metric-unavailable">{errors[service.id]} {value?"Previous report retained.":""}</p>}
        {!state&&!errors[service.id]&&<p role="status">Saved report unavailable.</p>}
        {state?.last_attempt?.no_field_data&&!value?<div className="seo-metric-unavailable"><strong>API connected · No eligible field data</strong><p>Google has no eligible mobile field measurements for this origin yet.</p></div>:state?.reason&&<div className="seo-metric-unavailable" role="status"><div className="seo-metric-state"><AlertCircleIcon size={15} decorative/><strong>{value?"Saved report retained":"Measurement unavailable"}</strong></div><p>{state.reason}</p></div>}
        {state?.configured&&!value&&!state.reason&&<div className="seo-report-empty" role="status"><AlertCircleIcon size={16} decorative/><div><strong>{busy[service.id]?"Collecting measurement…":"No saved report yet"}</strong><small>Load a measurement to see the report.</small></div></div>}
        {state&&<footer className="seo-metric-footer"><div><small>{value?"Last retrieved":"Last attempt"}</small><strong>{dateTime(value?.retrieved_at??state.attempted_at)}</strong></div>{state.next_refresh&&<div><small>Next eligible refresh</small><strong>{dateTime(state.next_refresh)}</strong></div>}<span className="seo-report-policy">{value?"Saved report · ":""}{busy[service.id]?"Refreshing":state.due?"Refresh due":"Daily refresh"}</span></footer>}
      </article>;
  }
  return <section className="admin-post-panel seo-website-panel seo-external-panel">
    <div className="admin-panel-heading seo-metrics-heading seo-flow-heading"><button type="button" className="admin-secondary-button seo-heading-action seo-metric-load" aria-label="Refresh all" title="Refresh all" aria-busy={anyBusy} disabled={anyBusy||!summaryReady||!services.some(service=>data[service.id]?.configured)} onClick={()=>void refreshAll()}><RefreshGlyph size={15} spinning={anyBusy}/><span>Refresh all</span></button><h2>Search performance and real measurements</h2><p>Saved Google reports · daily refresh when opened</p></div>
    {summaryError&&<p role="alert" className="admin-error">{summaryError} {cached&&Object.keys(data).length>0?"Showing previously saved reports.":""}</p>}
    <div className="seo-external-grid seo-persistent-grid seo-overview-grid">{services.slice(0,3).map(renderCard)}</div>
    <section className="seo-external-card seo-pagespeed-panel" data-device={device}>
      <div className="seo-metric-card-heading seo-flow-heading"><button type="button" className="admin-secondary-button seo-metric-load seo-heading-action seo-mobile-device-refresh" aria-label="Refresh selected PageSpeed report" title="Refresh selected PageSpeed report" aria-busy={!!busy[device]} disabled={anyBusy||!summaryReady||!data[device]?.configured} onClick={()=>void load(device,true)}><RefreshGlyph size={15} spinning={!!busy[device]}/><span>Refresh</span></button><h3>PageSpeed Insights</h3></div>
      <div className="seo-audit-tabs seo-device-tabs" aria-label="PageSpeed device">{(["pagespeed","pagespeed-desktop"] as const).map(id=><button type="button" key={id} aria-pressed={device===id} onClick={()=>setDevice(id)}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{id==="pagespeed"?<><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></>:<><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-5 0h10"/></>}</svg>{id==="pagespeed"?"Mobile":"Desktop"}</button>)}</div>
      <div className="seo-pagespeed-grid">{services.slice(3).map(renderCard)}</div>
    </section>
    <SearchPageReport state={data["search-pages"]} busy={summaryLoading||!!busy["search-pages"]} error={errors["search-pages"]} disabled={!summaryReady} refresh={()=>void load("search-pages",true)}/>
    <IndexCoverage state={coverage} onSaved={setCoverage} disabled={!summaryReady}/>
    <div className="seo-metric-links"><a className="admin-secondary-button" href="https://search.google.com/search-console" target="_blank" rel="noopener noreferrer"><SearchIcon size={15} decorative/><span>Search Console</span><span aria-hidden="true">↗</span></a><a className="admin-secondary-button" href="https://pagespeed.web.dev/" target="_blank" rel="noopener noreferrer"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 18a9 9 0 1 1 16 0M12 13l4-4M7 18h10"/></svg><span>PageSpeed Insights</span><span aria-hidden="true">↗</span></a></div>
    <p className="seo-metric-limitations">External measurements are read-only; sitewide indexing totals are imported or entered manually. Lab scores are not real-user measurements or Google ranking scores. Backlinks and GA4 organic visitors require separate verified sources.</p>
  </section>;
}
