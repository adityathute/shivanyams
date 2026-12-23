"use client";

import { ResponsiveNumber } from "../../../components/admin/ResponsiveNumber";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { RefreshIcon, Select } from "shivanya-ui";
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
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.filter(item => typeof item === "string").join(", ") || "—";
  return "—";
}

function RowDetails({ row, metric, period, cutoff, nested, visitorScope }: {
  row: StatisticsRow; metric: RecordKey; period: StatisticsPeriod; cutoff?: string;
  nested: NestedRecordScope; visitorScope?: VisitorScope;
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
  if (metric === "website_views" && typeof row.path === "string" && cutoff) links.push({label:"All views of this path", href:recordHref("website_views",period,cutoff,visitorScope === "active" ? "active" : undefined,{path:row.path})});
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
  const fields = [
    ["id","Record ID"],["visitor_id","Visitor identity"],["auth_user_id","Auth account ID"],["user_auth_id","Account ID"],["owner_auth_id","Owner account ID"],["reporter_auth_id","Reporter account ID"],["user_email","Account email"],["reporter_email","Reporter email"],["ip_address","IP address"],["referrer_url","Referrer"],["post__slug","Post slug"],["comment__post__slug","Post slug"],["slug","Slug"],["comment_id","Comment ID"],["comment__content","Target comment"],["parent_id","Parent comment ID"],["details","Report details"],["answer_visibility","Answer visibility"],["is_admin_reply","Admin reply"],["edited","Edited comment"],["is_active","Active"],["published_at","Published"],["updated_at","Updated"],
  ];
  return <div className="statistics-row-detail">
    <dl className="statistics-modal-summary">{columns.map(column=><div key={column.label}><dt>{column.label}</dt><dd>{cell(row,column)}</dd></div>)}</dl>
    <h3>Additional information</h3>
    <dl>{fields.filter(([key]) => row[key] != null && row[key] !== "").map(([key,label]) => <div key={key}><dt>{label}</dt><dd>{cell(row,{label,keys:[key],format:key.endsWith("_at")?"date":undefined})}</dd></div>)}</dl>
    {links.length > 0 && <div className="statistics-related-links" aria-label="Related records">{links.map(link => <Link key={link.label} href={link.href}>{link.label} →</Link>)}</div>}
    {!links.length && !fields.some(([key]) => row[key] != null && row[key] !== "") && <p>No additional fields recorded.</p>}
  </div>;
}

function RecordModal({ row, metric, period, cutoff, nested, visitorScope, onDismiss }: {
  row: StatisticsRow; metric: RecordKey; period: StatisticsPeriod; cutoff?: string;
  nested: NestedRecordScope; visitorScope?: VisitorScope; onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const previousFocus = document.activeElement;
    node.showModal();
    return () => {
      node.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, []);
  return <dialog ref={dialog} className="statistics-record-modal" aria-labelledby="statistics-record-modal-title"
    onCancel={event=>{event.preventDefault();onDismiss();}}
    onClick={event=>{if(event.target===event.currentTarget) onDismiss();}}>
    <section className="statistics-modal-inner">
      <header className="statistics-modal-header"><div><span>DETAILED RECORD</span><h2 id="statistics-record-modal-title">{recordTitle(metric)}</h2></div>
      <button type="button" aria-label="Close record details" className="statistics-modal-close" onClick={onDismiss}>×</button></header>
      <div className="statistics-modal-body"><RowDetails row={row} metric={metric} period={period} cutoff={cutoff} nested={nested} visitorScope={visitorScope}/></div>
    </section>
  </dialog>;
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
  const filterControls = RECORD_FILTERS[metric].filter(filter => !(filter.key === "visitor_type" && visitorScope === "anonymous"));
  const setValue = (key: string,value: string) => setDraft(current=>({...current,[key]:value}));
  const activeFilterCount = Object.keys(request.filters).filter(key=>key!=="sort" && request.filters[key]).length;
  return <div className="statistics-stack">
    <div className="statistics-record-summary">
      <div><small>Matching records</small><strong>{total == null ? result && !loading ? "N/A" : "—" : <ResponsiveNumber value={total}/>}</strong></div>
      <div><small>Total in this scope</small><strong>{!loading && (detail?.scope_total ?? accounts?.scope_total) != null ? <ResponsiveNumber value={detail?.scope_total ?? accounts?.scope_total}/> : "—"}</strong></div>
      <p>{(auth && !registrations) || detail?.snapshot ? "Current snapshot · all time" : (visitorScope === "active" ? "Last 5 minutes at the cutoff" : periodLabel(period) + (visitorScope === "anonymous" ? " · anonymous visitors" : "")) + " · " + ((detail?.end ?? accounts?.end) ? "cutoff " + new Date((detail?.end ?? accounts?.end)!).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST" : "selected event window")}</p>
      <button type="button" className="admin-refresh-button statistics-refresh" aria-label="Refresh records" title="Refresh records" disabled={loading} onClick={refresh}><RefreshIcon size={16} /></button>
    </div>
    {Object.keys(nested).length > 0 && <div className="statistics-nested-scope"><span>Nested scope: {Object.entries(nested).map(([key,value])=>key.replaceAll("_"," ")+": "+value).join(" · ")}</span><Link href={recordHref(metric,period,request.asOf ?? detail?.end,visitorScope)}>Clear nested scope</Link></div>}
    {<form className="statistics-record-filters" onSubmit={apply}>
      <label className="statistics-search-field"><span>Search records</span><input type="search" maxLength={200} value={draft.q ?? ""} onChange={event=>setValue("q",event.target.value)} placeholder={VISITOR_METRICS.has(metric)?"Name, email, identity or path":metric==="tags"&&!nested.tag?"Search tags":"Search record text or account"} /></label>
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
              return <tr key={key}>{columns.map(column=><td key={column.label}>{cell(row,column)}</td>)}<td className="statistics-action-cell"><button type="button" className="statistics-row-toggle" aria-haspopup="dialog" onClick={()=>setSelectedRow(row)}>View details</button></td></tr>;
            })}
            {!rows.length && <tr><td colSpan={columns.length+1} className="statistics-empty">{loading ? "Loading records…" : error || accounts?.available === false ? "Records unavailable." : "No records match this scope or filter."}</td></tr>}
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
            <dl>{preview.slice(1).map(column=><div key={column.label}><dt>{column.label}</dt><dd>{cell(row,column)}</dd></div>)}</dl>
          </article>;
        })}
        {!rows.length && <p className="statistics-empty">{loading ? "Loading records…" : error || accounts?.available === false ? "Records unavailable." : "No records match this scope or filter."}</p>}
      </div>
      <div className="admin-table-footer statistics-pagination">
        <span>{loading ? "Loading page…" : auth ? total == null ? "Accounts unavailable" : total.toLocaleString("en-IN") + " total accounts" : total == null ? "—" : rows.length === 0 ? "0 records on this page · " + total.toLocaleString("en-IN") + " total" : "Showing " + (request.offset + 1).toLocaleString("en-IN") + "–" + (request.offset + rows.length).toLocaleString("en-IN") + " of " + total.toLocaleString("en-IN")}</span>
        <div className="admin-pagination">
          <select aria-label="Rows per page" value={request.limit} disabled={loading} onChange={event=>changeRequest({offset:0,page:1,limit:Number(event.target.value)})}>
            {(auth?[10,15,25,50,100]:[10,15,25,50,100,250,500]).map(value=><option key={value} value={value}>{value} rows</option>)}
          </select>
          <button type="button" disabled={loading || !previous} onClick={() => move(-1)}>Previous</button>
          <span>{"Page " + (auth?request.page:Math.floor(request.offset/request.limit)+1) + " of " + (total == null ? "—" : Math.max(1,Math.ceil(total/request.limit)))}</span>
          <button type="button" disabled={loading || !next} onClick={() => move(1)}>Next</button>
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
  const visitorScope = (metric === "website_visitors" && requestedScope === "anonymous") || (["website_visitors","website_views"].includes(metric) && requestedScope === "active") ? requestedScope : undefined;
  const nested = readNestedScope(metric, params);
  const title = nested.tag ? "Posts tagged “"+nested.tag+"”" : visitorScope === "anonymous" ? "Anonymous Visitors" : visitorScope === "active" ? (metric==="website_views"?"Recent visitor history":"Active Visitors — Last 5 Min") : recordTitle(metric);
  return <div className="statistics-dashboard">
    <div className="statistics-record-nav">
      <Link className="statistics-back management-back-button" href={statisticsHref("details", period)}><span aria-hidden="true">←</span><span className="management-back-full">Back to Statistics</span><span className="management-back-short">Back</span></Link>
      <Select size="sm" aria-label="Open another record page" value={metric} options={[...RECORD_METRICS.map(([value,label])=>({value,label})),{value:"auth-accounts",label:"Registered Auth accounts"},{value:"auth-registrations",label:"New registrations"}]} onChange={event=>{
        const next = event.target.value;
        if (isRecordKey(next)) router.push(recordHref(next,period,cutoff));
      }} />
    </div>
    <header className="admin-topbar statistics-header">
      <div><span className="admin-eyebrow">DETAILED RECORDS</span><h1>{title}</h1><p>Administrator-only statistics records.</p></div>
      {metric !== "auth-accounts" && <div className="statistics-controls"><Select size="sm" aria-label="Statistics period" value={period} options={PERIOD_OPTIONS} onChange={event => router.push(recordHref(metric, parsePeriod(event.target.value), undefined, visitorScope,nested))} /></div>}
    </header>
    <RecordTable key={accountId + ":" + metric + ":" + period + ":" + (cutoff ?? "") + ":" + (visitorScope ?? "")+":"+JSON.stringify(nested)} metric={metric} period={period} initialCutoff={cutoff} visitorScope={visitorScope} nested={nested} />
  </div>;
}

export function StatisticsRecordClient({ metric }: { metric: RecordKey }) {
  return <StatisticsAccess>{accountId => <RecordWorkspace metric={metric} accountId={accountId} />}</StatisticsAccess>;
}
