"use client";
import { ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
import { ManagementBone } from "@/components/admin/ManagementPageSkeleton";
import { StatisticsRecordPageSkeleton, RecordMobileSkeleton } from "./StatisticsRecordPageSkeleton";

import { VisitorActivityProfile } from "./VisitorActivityProfile";
import { statisticsLabel } from "../../../lib/statistics-labels";
import { StatisticsDetailDialog, type DetailField, type DetailSection } from "../../../components/admin/StatisticsDetailDialog";
import { ResponsiveNumber } from "../../../components/admin/ResponsiveNumber";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftIcon, Select } from "shivanya-ui";
import { StatisticsAccess } from "./StatisticsAccess";
import { fetchAuthAccountRecords, fetchStatisticRecords, isTimestamp, type AuthAccountRecords, type StatisticsRecords, type StatisticsPeriod, type StatisticsRow } from "./statistics-api";
import { PERIOD_OPTIONS, parsePeriod, periodLabel, recordHref, recordTitle, statisticsHref, type RecordKey, type VisitorScope, type NestedRecordScope, RECORD_METRICS, isRecordKey } from "./statistics-navigation";

import { RECORD_COLUMNS, RECORD_FILTERS, POST_COLUMNS, VISITOR_METRICS, sortOptions, readNestedScope, rowPostId, type Column } from "./statistics-record-config";

function cell(row: StatisticsRow, column: Column): string {
  const value = column.keys.map(key => row[key]).find(value => value !== undefined && value !== null && value !== "");
  if (value === undefined) return "—";
  if (column.format === "date" && isTimestamp(value)) return new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return value.toLocaleString("en-IN");
  if (typeof value === "string") return statisticsLabel(value, ({Language:"language",Device:"device",Category:"category",Type:"visitor_type","View type":"view_type",Status:"status",Country:"country"} as Record<string,string>)[column.label] ?? "raw");
  if (Array.isArray(value)) return value.filter(item => typeof item === "string").join(", ") || "—";
  return "—";
}

function displayCell(row: StatisticsRow,column: Column) {
  // IDs, dates and arbitrary numerical fields retain their exact representation.
  const value=column.keys.map(key=>row[key]).find(value=>value!==undefined&&value!==null&&value!=="");
  return typeof value==="number"&&["Views","Pages / posts","Posts using tag","Count","Total views","Total pages"].includes(column.label)
    ? <ResponsiveNumber value={value}/> : cell(row,column);
}

function RecordModal({ row, metric, period, cutoff, nested, visitorScope, onDismiss }: {
  row: StatisticsRow; metric: RecordKey; period: StatisticsPeriod; cutoff?: string;
  nested: NestedRecordScope; visitorScope?: VisitorScope; onDismiss: () => void;
}) {
  const links: {label: string; href: string}[] = [];
  const visitor = typeof row.visitor_id === "string" && (VISITOR_METRICS.has(metric) || metric === "website_views" || metric === "post_views") ? row.visitor_id : undefined;
  const postId = rowPostId(metric, row, nested);
  const postTraffic = metric === "post_visitors" || metric === "post_views";
  if (visitor && cutoff) {
    const scope = visitorScope === "active" && !postTraffic ? "active" : undefined;
    links.push({label: "View visitor history", href: recordHref(postTraffic ? "post_views" : "website_views", period, cutoff, scope, {
      visitor_id: visitor, ...(postTraffic && nested.post_id ? {post_id:nested.post_id} : {}), ...(!postTraffic && nested.path ? {path:nested.path} : {}),
    })});
  }
  if (metric === "website_views" && typeof row.path === "string" && cutoff) links.push({label:"All views of this path", href:recordHref("website_views",period,cutoff,visitorScope,{path:row.path})});
  if (postId && cutoff) {
    for (const [key,label] of [["post_views","Post views"],["post_visitors","Post visitors"],["questions","Questions"],["comments","Comments"],["likes","Likes"],["dislikes","Dislikes"],["shares","Shares"],["saved","Saved posts"],["reports","Reports"]] as const) {
      if (metric !== key || !nested.post_id) links.push({label,href:recordHref(key,period,cutoff,undefined,{post_id:postId})});
    }
  }
  if ((metric === "comments" || metric === "replies") && row.id && cutoff) {
    for (const [key,label] of [["replies","Direct replies"],["likes","Comment likes"],["dislikes","Comment dislikes"],["reports","Comment reports"]] as const) links.push({label,href:recordHref(key,period,cutoff,undefined,{comment_id:String(row.id),...(postId?{post_id:postId}:{})})});
  }
  if (metric === "tags" && !nested.tag && typeof row.name === "string" && cutoff) links.push({label:"Posts using this tag",href:recordHref("tags",period,cutoff,undefined,{tag:row.name})});
  const columns = metric === "tags" && nested.tag ? POST_COLUMNS : RECORD_COLUMNS[metric];
  // Explicit presentation allowlist, limited to fields already returned by the administrator API.
  const groups: {label:string; keys:string[]; columns:Column[]}[] = [
    {label:"Activity",keys:["Views","Pages / posts","First visit","Last visit","Viewed","Created","Updated","Published","Registered","Answered","Post","Content","Question","Answer","Status","Target","Reaction","Channel","Reason","View type"],columns:[
      {label:"Published",keys:["published_at"],format:"date"},{label:"Updated",keys:["updated_at"],format:"date"},{label:"Answer visibility",keys:["answer_visibility"]},{label:"Admin reply",keys:["is_admin_reply"]},{label:"Edited comment",keys:["edited"]},{label:"Report details",keys:["details"]},{label:"Target comment",keys:["comment__content"]}
    ]},
    {label:"Devices",keys:["Device","Browser","Language"],columns:[{label:"Operating system",keys:["operating_system"]},{label:"Browser version",keys:["browser_version"]}]},
    {label:"Traffic",keys:["Path"],columns:[{label:"Referrer",keys:["referrer_url"]},{label:"Country",keys:["country"]},{label:"Region",keys:["region"]},{label:"City",keys:["city"]},{label:"Source",keys:["utm_source"]},{label:"Medium",keys:["utm_medium"]},{label:"Campaign",keys:["utm_campaign"]}]},
    {label:"Technical",keys:[],columns:[
      {label:"Record ID",keys:["id"]},{label:"Visitor identity",keys:["visitor_id"]},{label:"Auth account ID",keys:["auth_user_id","user_auth_id"]},{label:"Owner account ID",keys:["owner_auth_id"]},{label:"Reporter account ID",keys:["reporter_auth_id"]},{label:"Account email",keys:["user_email","reporter_email"]},{label:"IP address",keys:["ip_address"]},{label:"Post slug",keys:["post__slug","comment__post__slug","slug"]},{label:"Comment ID",keys:["comment_id"]},{label:"Parent comment ID",keys:["parent_id"]},{label:"Post ID",keys:["post_id","comment__post_id"]}
    ]},
  ];
  const present = (column: Column) => column.keys.some(key=>row[key] != null && row[key] !== "");
  const field = (column: Column): DetailField => ({label:column.label,value:cell(row,column)==="—"?"Not available":cell(row,column)});
  const primary = columns.find(column=>column.label==="Account / visitor" || column.label==="Post" || column.label==="Email" || column.label==="Tag") ?? columns[0];
  const names = [row.first_name,row.last_name].filter(value=>typeof value==="string"&&value.trim()).join(" ");
  const displayName = names || (primary ? cell(row,primary) : "—");
  const title = displayName === "—" ? recordTitle(metric) : displayName;
  const metrics = columns.filter(column=>["Views","Pages / posts","Posts using tag"].includes(column.label)&&present(column)).map(column=>({label:column.label,value:<ResponsiveNumber value={Number(column.keys.map(key=>row[key]).find(value=>typeof value==="number"))}/>}));
  const sections: DetailSection[] = [{label:"Overview",fields:columns.map(field)}];
  for (const group of groups) {
    const seen = new Set<string>();
    const fields = [...columns.filter(column=>group.keys.includes(column.label)),...group.columns].filter(column=>{
      if(!present(column)||seen.has(column.label))return false;
      seen.add(column.label);return true;
    }).map(field);
    if(fields.length || (group.label==="Activity"&&links.length)) sections.push({label:group.label,fields,
      ...(group.label==="Activity"&&links.length?{extra:<div className="statistics-related-links" aria-label="Related records">{links.map(link=><Link key={link.label} href={link.href}>{link.label} →</Link>)}</div>}: {})});
  }
  if (visitor && cutoff) sections.splice(1,0,{label:"Activity history",fields:[],extra:<VisitorActivityProfile visitor={visitor} period={period} cutoff={cutoff}/>});
  return <StatisticsDetailDialog title={title} subtitle={recordTitle(metric)} initials={title.split(/\s+/).slice(0,2).map(word=>word[0]).join("").toUpperCase()} metrics={metrics} sections={sections} onDismiss={onDismiss}/>;
}

function RecordTable({ metric, period, initialCutoff, visitorScope, nested }: {
  metric: RecordKey; period: StatisticsPeriod; initialCutoff?: string; visitorScope?: VisitorScope; nested: NestedRecordScope;
}) {
  const registrations = metric === "auth-registrations";
  const auth = metric === "auth-accounts" || registrations;
  const nestedKey = JSON.stringify(nested);
  const sorting = sortOptions(metric,nested.tag);
  const defaultFilters = () => ({sort:sorting[0].value});
  const [draft, setDraft] = useState<Record<string,string>>(defaultFilters);
  const [request, setRequest] = useState({ offset: 0, limit: 50, page: 1, asOf: initialCutoff, retry: 0, filters: defaultFilters() as Record<string,string> });
  const [result, setResult] = useState<StatisticsRecords | AuthAccountRecords | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedRow,setSelectedRow] = useState<StatisticsRow | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) { setLoading(true); setError(""); } });
    const pending = auth ? fetchAuthAccountRecords(request.page, controller.signal, period, request.asOf, registrations, request.filters, request.limit)
      : fetchStatisticRecords(metric, period, request.asOf, request.offset, request.limit, controller.signal, visitorScope, {...JSON.parse(nestedKey),...request.filters});
    pending.then(payload => {
      if (!controller.signal.aborted) setResult(payload);
    }).catch(error => {
      if (!controller.signal.aborted) { setResult(null); setError(error instanceof Error ? error.message : "Unable to load records."); }
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [auth, registrations, metric, period, request, visitorScope, nestedKey]);
  const detail = result && "next_offset" in result ? result : null;
  const accounts = result && "available" in result ? result : null;
  const rows = loading ? [] : result?.results ?? [];
  const total = loading ? undefined : result?.total;
  const next = auth ? accounts?.has_next === true : detail?.next_offset != null;
  const previous = auth ? request.page > 1 : request.offset > 0;
  const columns = metric === "tags" && nested.tag ? POST_COLUMNS : RECORD_COLUMNS[metric];
  const changeRequest = (changes: Partial<typeof request>) => {
    setLoading(true);
    setSelectedRow(null);
    setRequest(current => ({ ...current, asOf: current.asOf ?? detail?.end ?? accounts?.end, ...changes }));
  };
  const move = (direction: -1 | 1) => changeRequest({page: auth ? Math.max(1, request.page + direction) : request.page, offset:auth ? request.offset : Math.max(0,request.offset + direction*request.limit)});
  const refresh = () => changeRequest({retry:request.retry+1});
  const apply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const filters = Object.fromEntries(Object.entries(draft).map(([key,value])=>[key,value.trim()]).filter(([,value])=>value));
    changeRequest({offset:0,page:1,filters});
  };
  const reset = () => {
    const filters = defaultFilters();
    setDraft(filters);
    changeRequest({offset:0,page:1,filters});
  };
  const filterControls = RECORD_FILTERS[metric].filter(filter => !(filter.key === "visitor_type" && visitorScope === "anonymous") && !Object.hasOwn(nested,filter.key));
  const setValue = (key: string,value: string) => setDraft(current=>({...current,[key]:value}));
  const activeFilterCount = Object.keys(request.filters).filter(key=>key!=="sort" && request.filters[key]).length;
  return <div className="statistics-stack">
    <div className="statistics-record-summary">
      <div><small>Matching records</small><strong>{loading ? <ManagementBone width="3ch" height="24px"/> : total == null ? result ? "N/A" : "—" : <ResponsiveNumber value={total}/>}</strong></div>
      <div><small>Total in this scope</small><strong>{loading ? <ManagementBone width="3ch" height="24px"/> : (detail?.scope_total ?? accounts?.scope_total) != null ? <ResponsiveNumber value={detail?.scope_total ?? accounts?.scope_total}/> : "—"}</strong></div>
      <p>{(auth && !registrations) || detail?.snapshot ? "Current snapshot · all time" : (visitorScope === "active" ? "Last 5 minutes at the cutoff" : periodLabel(period) + (visitorScope === "anonymous" ? (metric==="website_views"?" · anonymous views":" · anonymous visitors") : visitorScope === "registered" ? " · registered views" : "")) + " · " + ((detail?.end ?? accounts?.end) ? "cutoff " + new Date((detail?.end ?? accounts?.end)!).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST" : "selected event window")}</p>
      <button type="button" className="admin-refresh-button statistics-refresh" aria-label="Refresh records" title="Refresh records" disabled={loading} onClick={refresh}><RefreshGlyph size={16} spinning={loading}/></button>
    </div>
    {Object.keys(nested).length > 0 && <div className="statistics-nested-scope"><span>Selected scope: {Object.entries(nested).map(([key,value])=>key.replaceAll("_"," ")+": "+statisticsLabel(value,key)).join(" · ")}</span><Link href={recordHref(metric,period,request.asOf ?? detail?.end,visitorScope)}>Clear nested scope</Link></div>}
    {<form className="statistics-record-filters" onSubmit={apply}>
      <ManagementSearch className="statistics-search-field" label="Search records" type="search" maxLength={200} value={draft.q ?? ""} onValueChange={value=>setValue("q",value)} placeholder={VISITOR_METRICS.has(metric)?"Name, email, identity or path":metric==="tags"&&!nested.tag?"Search tags":"Search record text or account"} />
      {filterControls.map(filter=>filter.options ? <Select key={filter.key} size="sm" label={filter.label} value={draft[filter.key]??""} options={[{value:"",label:"All"},...filter.options]} onChange={event=>setValue(filter.key,event.target.value)} /> : <label key={filter.key}><span>{filter.label}</span><input type="text" maxLength={100} value={draft[filter.key]??""} onChange={event=>setValue(filter.key,event.target.value)} placeholder="All channels"/></label>)}
      <Select size="sm" label="Sort by" value={draft.sort??sorting[0].value} options={sorting} onChange={event=>setValue("sort",event.target.value)} />
      <div className="statistics-filter-actions"><button type="submit" className="admin-primary-button" disabled={loading}>Apply</button><button type="button" className="admin-secondary-button" disabled={loading} onClick={reset}>Reset</button></div>
      {activeFilterCount>0 && <small className="statistics-filter-status">{activeFilterCount} search/filter selections applied</small>}
    </form>}
    {auth && <p className="admin-statistics-note">Authoritative Auth account records. Deleted accounts are not included in registration history.</p>}
    {error && <div className="statistics-error" role="alert">{error}<button type="button" className="admin-secondary-button" onClick={refresh}>Retry</button></div>}
    {accounts && !accounts.available && <p className="statistics-error" role="status">{accounts.reason ?? "Authoritative Auth account data is unavailable."}</p>}
    <section className="statistics-record-panel" aria-label={recordTitle(metric)} aria-busy={loading}>
      <div className="statistics-table-scroll" tabIndex={0} role="region" aria-label="Scrollable records table">
        <table className="statistics-table statistics-detail-table">
          <thead><tr>{columns.map(column => <th scope="col" key={column.label}>{column.label}</th>)}<th scope="col" className="statistics-action-cell">Details</th></tr></thead>
          <tbody>
            {rows.map((row,index)=>{
              const key=String(row.source??"")+":"+String(row.id??row.visitor_id??row.name??index);
              return <tr key={key}>{columns.map(column=><td key={column.label}>{displayCell(row,column)}</td>)}<td className="statistics-action-cell"><button type="button" className="statistics-row-toggle" aria-haspopup="dialog" onClick={()=>setSelectedRow(row)}>View details →</button></td></tr>;
            })}
            {loading && Array.from({length:Math.min(request.limit,10)},(_,index)=><tr key={"loading-"+index} className="statistics-record-skeleton" aria-hidden="true">{columns.map((column,i)=><td key={column.label}><span className="statistics-record-placeholder" style={{width:i===0?"85%":"60%"}}/></td>)}<td><span className="statistics-record-placeholder"/></td></tr>)}
            {!rows.length && !loading && <tr><td colSpan={columns.length+1} className="statistics-empty">{error || accounts?.available === false ? "Records unavailable." : "No records match this scope or filter."}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="statistics-mobile-records">
        {rows.map((row,index)=>{
          const key=String(row.source??"")+":"+String(row.id??row.visitor_id??row.name??index);
          const preview=columns.filter((_,i)=>i<3 || (i===columns.length-1 && i>=3));
          return <article className="statistics-mobile-record" key={key}>
            <div className="statistics-mobile-record-head"><div><small>{columns[0].label}</small><strong>{cell(row,columns[0])}</strong></div>
              <button type="button" className="statistics-row-toggle" aria-haspopup="dialog" onClick={()=>setSelectedRow(row)}>View details</button></div>
            <dl>{preview.slice(1).map(column=><div key={column.label}><dt>{column.label}</dt><dd>{displayCell(row,column)}</dd></div>)}</dl>
          </article>;
        })}
        {loading ? <RecordMobileSkeleton columns={columns} count={Math.min(request.limit,6)}/> : !rows.length && <p className="statistics-empty">{error || accounts?.available === false ? "Records unavailable." : "No records match this scope or filter."}</p>}
      </div>
      <div className="admin-table-footer statistics-pagination">
        <span>{loading ? "Loading page…" : auth ? total == null ? "Accounts unavailable" : total.toLocaleString("en-IN") + " total accounts" : total == null ? "—" : rows.length === 0 ? "0 records on this page · " + total.toLocaleString("en-IN") + " total" : "Showing " + (request.offset + 1).toLocaleString("en-IN") + "–" + (request.offset + rows.length).toLocaleString("en-IN") + " of " + total.toLocaleString("en-IN")}</span>
        <div className="admin-pagination">
          <select aria-label="Rows per page" value={request.limit} disabled={loading} onChange={event=>changeRequest({offset:0,page:1,limit:Number(event.target.value)})}>
            {(auth?[10,15,25,50,100]:[10,15,25,50,100,250,500]).map(value=><option key={value} value={value}>{value} rows</option>)}
          </select>
          <ManagementPaginationNav page={auth?request.page:Math.floor(request.offset/request.limit)+1} pages={total==null?undefined:Math.max(1,Math.ceil(total/request.limit))} disabled={loading} canPrevious={previous} canNext={next} onPage={page=>changeRequest({page:auth?page:request.page,offset:auth?request.offset:(page-1)*request.limit})} onPrevious={()=>move(-1)} onNext={()=>move(1)}/>
        </div>
      </div>
    </section>
    {selectedRow && <RecordModal row={selectedRow} metric={metric} period={period} cutoff={request.asOf??detail?.end} nested={nested} visitorScope={visitorScope} onDismiss={()=>setSelectedRow(null)}/>}
    <p className="admin-statistics-note">Filters apply to all records. Snapshot counts may change between requests.</p>
  </div>;
}

function RecordWorkspace({ metric, accountId }: { metric: RecordKey; accountId: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const period = parsePeriod(params.get("period"));
  const raw = params.get("as_of");
  const cutoff = isTimestamp(raw) ? raw : undefined;
  const requestedScope = params.get("visitor_scope");
  const visitorScope = (metric === "website_visitors" && (requestedScope === "anonymous" || requestedScope === "active")) || (metric === "website_views" && (requestedScope === "active" || requestedScope === "anonymous" || requestedScope === "registered")) ? requestedScope : undefined;
  const nested = readNestedScope(metric, params);
  const title = nested.answered ? (nested.answered==="yes"?"Answered Questions":"Unanswered Questions") : nested.tag ? "Posts tagged “"+nested.tag+"”" : visitorScope === "registered" ? "Registered Website Views" : visitorScope === "anonymous" ? (metric === "website_views" ? "Anonymous Website Views" : "Anonymous Visitors") : visitorScope === "active" ? (metric==="website_views"?"Recent visitor history":"Active Visitors — Last 5 Min") : recordTitle(metric);
  return <div className="statistics-dashboard statistics-record-workspace">
    <header className="admin-topbar statistics-header management-compact-header">
      <div><span className="admin-eyebrow">DETAILED RECORDS</span><h1>{title}</h1><p>Administrator-only statistics records.</p></div>
      <div className="statistics-controls statistics-record-controls">
      <Link className="admin-secondary-button management-back-button management-icon-back" aria-label="Back to Statistics" title="Back to Statistics" href={statisticsHref(params.get("from")==="engagement"?"engagement":params.get("from")==="traffic"?"traffic":"details", period)}><ArrowLeftIcon size={16} aria-hidden="true"/><span>Back to Statistics</span></Link>
      <Select size="sm" aria-label="Open another record page" value={metric} options={[...RECORD_METRICS.map(([value,label])=>({value,label})),{value:"auth-accounts",label:"Registered Auth accounts"},{value:"auth-registrations",label:"New registrations"}]} onChange={event=>{
        const next = event.target.value;
        if (isRecordKey(next)) router.push(recordHref(next,period,cutoff));
      }} />
      {metric !== "auth-accounts" && <Select size="sm" aria-label="Statistics period" value={period} options={PERIOD_OPTIONS} onChange={event => router.push(recordHref(metric, parsePeriod(event.target.value), undefined, visitorScope,nested))} />}
      </div>
    </header>
    <RecordTable key={accountId + ":" + metric + ":" + period + ":" + (cutoff ?? "") + ":" + (visitorScope ?? "")+":"+JSON.stringify(nested)} metric={metric} period={period} initialCutoff={cutoff} visitorScope={visitorScope} nested={nested} />
  </div>;
}

export function StatisticsRecordClient({ metric }: { metric: RecordKey }) {
  return <StatisticsAccess loadingFallback={<StatisticsRecordPageSkeleton metric={metric}/>}>{accountId => <RecordWorkspace metric={metric} accountId={accountId} />}</StatisticsAccess>;
}
