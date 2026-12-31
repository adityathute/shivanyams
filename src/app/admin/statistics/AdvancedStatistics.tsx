"use client";

import { ManagementLocalTable } from "@/components/admin/ManagementPagination";
import { CardDetailButton, type CardScope } from "./StatisticsCardDetails";
import { statisticsLabel } from "../../../lib/statistics-labels";
import type { ReactNode } from "react";
import { ResponsiveNumber } from "../../../components/admin/ResponsiveNumber";
import { StatisticsCardGrid } from "./StatisticsCardGrid";
import { AdminBarChart } from "../../../components/admin/AdminBarChart";
import type { AdvancedStatistics } from "./statistics-api";

type Props = {data?: AdvancedStatistics};
type Card = {label:string;value:number|null|undefined;note:string;suffix?:string;card?:string};
const title = (value:string) => value.replaceAll("_"," ").replaceAll("-"," ").replace(/\b\w/g,char=>char.toUpperCase());
const number = (value:number|null|undefined,suffix="") => value === undefined ? "—" : value === null ? "N/A" : value.toLocaleString("en-IN",{maximumFractionDigits:2})+suffix;

function count(value:number|null|undefined) {
  return typeof value==="number"&&Number.isFinite(value)?<ResponsiveNumber value={value}/>:number(value);
}

function Cards({label,cards,scope}:{label:string;cards:Card[];scope?:CardScope}) {
  return <StatisticsCardGrid className="statistics-metric-grid" label={label}>
    {cards.map(card=><article className="statistics-metric statistics-metric-website" key={card.label}>
      <div className="statistics-metric-body"><CardDetailButton card={card.card} scope={scope} label={card.label}><span className="statistics-card-label">{card.label}</span>
      <strong className="statistics-card-value">{card.suffix?number(card.value,card.suffix):count(card.value)}</strong><small className="statistics-card-note">{card.note}</small></CardDetailButton></div>
    </article>)}
  </StatisticsCardGrid>;
}
function Chart({label,note,rows}:{label:string;note:string;rows:{id:string;label:string;value:number}[]}) {
  return <section className="admin-stat-card" aria-label={label}><div className="admin-panel-heading"><div><h2>{label}</h2><p>{note}</p></div></div>
    <div className="statistics-chart-body">{rows.length?<AdminBarChart data={rows} direction="horizontal" showValues animate={false} aria-label={label}/>:<p className="admin-statistics-note">No recorded data for this report.</p>}</div>
  </section>;
}
function Note({children}:{children:string}) {return <p className="admin-statistics-note">{children}</p>;}
function Missing() {return <p className="admin-statistics-note">Advanced statistics not available yet. Refresh after the backend is updated.</p>;}
function Panel({label,head,rows}:{label:string;head:string[];rows:{key:string;cells:ReactNode[]}[]}) {
  return <section className="statistics-record-panel" aria-label={label}>
    <div className="admin-panel-heading"><div><h2>{label}</h2></div></div>
    <ManagementLocalTable rows={rows}>{visible=><div className="statistics-table-scroll" role="region" aria-label={label+" table"} tabIndex={0}><table className="statistics-table">
      <thead><tr>{head.map(name=><th key={name} scope="col">{name}</th>)}</tr></thead>
      <tbody>{visible.map(row=><tr key={row.key}>{row.cells.map((cell,index)=><td key={index}>{cell}</td>)}</tr>)}
      {!rows.length&&<tr><td colSpan={head.length} className="statistics-empty">No recorded data.</td></tr>}</tbody>
    </table></div>}</ManagementLocalTable>
  </section>;
}

export function RetentionStatistics({data}:Props) {
  const r=data?.retention;
  if(!r)return <><h2>Visitor Retention</h2><Missing/></>;
  return <>
    <h2>Rolling Active Visitors</h2>
    <Cards label="Active visitor windows" cards={[
      {label:"DAU",value:r.dau,note:"Distinct resolved visitors · last 24 hours"},
      {label:"WAU",value:r.wau,note:"Distinct resolved visitors · last 7 days"},
      {label:"MAU",value:r.mau,note:"Distinct resolved visitors · last 30 days"},
      {label:"DAU / MAU",value:r.dau_mau_percent,suffix:"%",note:"Daily-to-monthly visitor ratio"},
      {label:"WAU / MAU",value:r.wau_mau_percent,suffix:"%",note:"Weekly-to-monthly visitor ratio"},
      {label:"Repeat-day visitors",value:r.repeat_day_visitors_30d,note:"At least two local dates · last 30 days"},
    ]}/>
    <Note>{r.definition}</Note>
    <Chart label="Daily Unique Visitors" note="Calendar dates within rolling 30-day window; first/last buckets may be partial." rows={r.daily_unique.map(row=>({id:row.day,label:row.day,value:row.visitors}))}/>
    <h2>First-recorded Visitor Cohorts</h2>
    <Cards label="Exact-day cohort retention" cards={(r.cohorts??[]).map(row=>({label:"Day "+row.day+" return rate",value:row.percentage,suffix:"%",note:number(row.returned)+" of "+number(row.eligible)+" eligible identities"}))}/>
    <Panel label="Cohort return counts" head={["Return day","Eligible first-recorded visitors","Returned on exact day","Return rate"]} rows={(r.cohorts??[]).map(row=>({key:String(row.day),cells:["Day "+row.day,count(row.eligible),count(row.returned),number(row.percentage,"%")]}))}/>
    <Note>First-recorded cohorts in the last 60 complete local dates. A cohort enters each denominator only after its return day has fully elapsed. This is observed retention, not proof of an individual&apos;s first-ever visit.</Note>
  </>;
}

export function MeasuredBehaviour({data}:Props) {
  const a=data?.activity;
  if(!a)return <><h2>Measured Visitor Behaviour</h2><Missing/></>;
  return <>
    <h2>Measured Visitor Behaviour · Optional Analytics</h2>
    <Cards label="Measured foreground activity" cards={[
      {label:"Measured Page Visits",value:a.measured_page_visits,note:"Consented samples with observed duration"},
      {label:"Observed Sessions",value:a.measured_sessions,note:"Measured browser/account sample groups"},
      {label:"Foreground Active Time",value:a.foreground_seconds,suffix:" s",note:"Observed foreground activity"},
      {label:"Average Engagement Time",value:a.average_engagement_seconds,suffix:" s",note:"Per measured page visit"},
      {label:"Average Observed Session Span",value:a.average_observed_session_seconds,suffix:" s",note:"First-to-last sampled activity"},
      {label:"Ended & Inactive Sample Sessions",value:a.ended_sample_sessions,note:"All page samples ended; 30 minutes inactive"},
      {label:"Short Single-page Rate",value:a.short_single_page_percent,suffix:"%",note:"Under 10 active seconds, one measured page; not all-site bounce rate"},
      {label:"Scroll Samples",value:a.scroll_samples,note:"Page visits with measured scroll"},
      {label:"Average Maximum Scroll",value:a.average_scroll_percent,suffix:"%",note:"Average maximum recorded scroll per measured page"},
    ]}/>
    <Note>{a.definition}</Note>
  </>;
}

export function AudienceExtensions({data}:Props) {
  if(!data)return <><h2>Operating System &amp; Geography</h2><Missing/></>;
  const g=data.geography;
  const os=data.operating_systems;
  return <>
    <h2>Operating System &amp; Geographic Statistics</h2>
    <Chart label="Operating Systems" note="Coarse user-agent classification for new website view events. Older events remain Unknown." rows={os.map(row=>({id:row.operating_system,label:row.operating_system,value:row.views}))}/>
    <Cards label="GeoIP coverage" cards={[
      {label:"Located Website Views",value:g.located_views,note:g.available?"Approximate local GeoIP lookup":"GeoIP database unavailable"},
      {label:"Unknown Location Views",value:g.unknown_views,note:"Missing, private, unknown or unprocessed address"},
    ]}/>
    {!g.available&&<div className="statistics-error" role="status">Local GeoIP city database unavailable. Configure the existing GeoIP database path to enable approximate country and region reports.</div>}
    <div className="statistics-chart-grid">
      <Chart label="Countries" note="Website events, not unique people" rows={g.countries.map(row=>({id:row.country,label:statisticsLabel(row.country,"country"),value:row.views}))}/>
      <Chart label="States / regions" note="Full geographic names where available" rows={g.regions.slice(0,20).map(row=>({id:row.region,label:row.region,value:row.views}))}/>
    </div>
    <Panel label="All recorded geographic regions" head={["Region","Views"]} rows={g.regions.map(row=>({key:row.region,cells:[row.region,count(row.views)]}))}/>
    <Panel label="All recorded cities" head={["City / Region / Country","Website views"]} rows={(g.cities??[]).map(row=>({key:row.city,cells:[row.city,count(row.views)]}))}/>
    <Note>{g.definition}</Note>
  </>;
}

const scheduleLabels:Record<string,string>={
  jobs_open_by_dates:"Jobs — Open by Recorded Dates",admit_release_today:"Admit Cards — Release Dated Today",
  admit_download_window_today:"Admit Cards — Recorded Download Window Today",admit_download_window_past:"Admit Cards — Past Recorded Download Window",
  jobs_deadline_today:"Jobs — Last Date Today", jobs_deadline_next_7_days:"Jobs — Deadlines Next 7 Days",jobs_closed_by_date:"Jobs — Past Deadline",
  exams_today:"Exams Today",exams_next_7_days:"Exams Overlapping Next 7 Days",exams_past_last_recorded_date:"Exams — Past Last Recorded Date",
  admit_exam_today:"Admit Cards — Exam Today",admit_exam_past:"Admit Cards — Past Recorded Exam",
  results_dated_today:"Results Dated Today",results_dated_last_7_days:"Results Dated Last 7 Days",
};
export function CategoryActivity({data}:Props) {
  const a=data?.category_activity;
  if(!a)return <><h2>Category Activity</h2><Missing/></>;
  return <>
    <h2>All Eight Categories</h2>
    <Panel label="Category inventory and traffic" head={["Category","Active published","Published today","Published last 7 days","Post views","Unique post visitors","Quick use opens"]}
      rows={a.categories.map(row=>({key:row.category,cells:[title(row.category),count(row.published),count(row.published_today),count(row.published_last_7_days),count(row.views),count(row.visitors),count(row.quick_use)]}))}/>
    <Chart label="Unique Post Visitors by Category" note="Distinct identities within each category; category totals are not additive." rows={a.categories.map(row=>({id:row.category,label:title(row.category),value:row.visitors}))}/>
    <h2>Structured Date Statistics · Current Snapshot</h2>
    <Cards label="Category date statistics" cards={Object.entries(a.schedule).map(([key,value])=>({label:scheduleLabels[key]??title(key),value,note:"Explicit structured dates only · not selected-period traffic"}))}/>
    <Note>{a.definition}</Note>
  </>;
}

export function UsageStatistics({data}:Props) {
  const a=data?.activity;
  if(!a)return <><h2>Tool, Guide, Video &amp; Scheme Usage</h2><Missing/></>;
  return <>
    <h2>Tool Usage · Successful Output Actions</h2>
    <Cards label="Tool usage" cards={[
      {label:"Recorded Successful Tool Runs",value:a.tool_runs,note:"Optional analytics; successful output actions only"},
      {label:"Tool Types Used",value:a.tools.length,note:"Distinct tool keys with recorded successful actions"},
    ]}/>
    <Panel label="Tool usage by type" head={["Tool","Successful output actions"]} rows={a.tools.map(row=>({key:row.tool_key,cells:[title(row.tool_key),count(row.total)]}))}/>
    <h2>Guide Engagement</h2>
    <Cards label="Guide engagement" cards={[
      {label:"Measured Guide Visits",value:a.guide_samples,note:"Consented visits with measured time"},
      {label:"Average Guide Engagement",value:a.guide_average_engagement_seconds,suffix:" s",note:"Foreground active time"},
      {label:"Guide Visits Reaching 90% Scroll",value:a.guide_scroll_90_count,note:"Scroll proxy; not reading completion"},
      {label:"Guide 90% Scroll Rate",value:a.guide_scroll_90_percent,suffix:"%",note:"Among guides with measured scroll depth"},
      {label:"Guide Read Confirmations",value:a.guide_completion_confirmations,note:"Explicit consented mark-as-read actions; not verified reading"},
    ]}/>
    <Panel label="Guide engagement by page" head={["Guide path","Measured visits","90% scroll visits"]} rows={(a.guide_paths??[]).map(row=>({key:row.path,cells:[row.path,count(row.samples),count(row.reached_90)]}))}/>
    <Panel label="Guide read confirmations by page" head={["Guide path","Confirmations"]} rows={(a.guide_completion_paths??[]).map(row=>({key:row.path,cells:[row.path,count(row.confirmations)]}))}/>
    <h2>Video Engagement</h2>
    <Cards label="Video usage" cards={[
      {label:"Native Video Samples",value:a.video_samples,note:"Native HTML5 playback only"},
      {label:"Average Native Video Watched",value:a.average_native_video_watched_percent,suffix:"%",note:"Played media ranges; seeking alone does not count"},
      {label:"YouTube Playback Samples",value:a.youtube_samples,note:"Consented foreground playing intervals"},
      {label:"Average YouTube Playback Coverage",value:a.youtube_average_coverage,suffix:"%",note:"Sampled timeline coverage; other embedded providers unavailable"},
    ]}/>
    <Panel label="Native video engagement by page" head={["Video path","Playback samples","Average watched"]} rows={(a.video_paths??[]).map(row=>({key:row.path,cells:[row.path,count(row.samples),number(row.average_watched,"%")]}))}/>
    <Panel label="YouTube playback by page" head={["Video path","Playback samples","Average coverage"]} rows={(a.youtube_paths??[]).map(row=>({key:row.path,cells:[row.path,count(row.samples),number(row.average_watched,"%")]}))}/>
    <h2>Scheme Engagement</h2>
    <Cards label="Scheme external links" cards={[{label:"Recorded Scheme External Clicks",value:a.scheme_external_clicks,note:"Consented external links on scheme detail pages; not completed applications"}]}/>
    <Panel label="Scheme external clicks by page" head={["Scheme path","Recorded clicks"]} rows={(a.scheme_paths??[]).map(row=>({key:row.path,cells:[row.path,count(row.clicks)]}))}/>
    <Note>{a.definition}</Note>
  </>;
}

export function AnomalyStatistics({data,scope}:Props & {scope?:CardScope}) {
  const a=data?.anomalies;
  if(!a)return <><h2>Alerts &amp; Anomalies</h2><Missing/></>;
  return <>
    <h2>Traffic Alerts &amp; Anomalies</h2>
    <Cards label="Anomaly baseline" scope={scope} cards={[
      {card:"today",label:"Today's Public Views",value:a.today_views,note:"Current partial local calendar day"},
      {card:"yesterday",label:"Yesterday's Public Views",value:a.yesterday_views,note:"Last complete local calendar day"},
      {card:"median",label:"Previous Seven-day Median",value:a.baseline_daily_median,note:"Seven complete days before yesterday"},
      {card:"yesterday_bots",label:"Yesterday's Bot Events",value:a.yesterday_bot_events,note:"Excluded website tracking"},
      {card:"yesterday_admin",label:"Yesterday's Admin Events",value:a.yesterday_admin_events,note:"Excluded website tracking"},
      {card:"yesterday_unknown",label:"Yesterday's Unknown Events",value:a.yesterday_unknown_events,note:"Excluded website tracking"},
    ]}/>
    <section className="statistics-definition-panel" aria-label="Current anomaly alerts">
      <dl>{a.alerts.length?a.alerts.map(alert=><div key={alert.code}><dt>{title(alert.code)} · {alert.severity==="info"?"Information":"Review"}</dt><dd>{alert.message}</dd></div>):<div><dt>{a.baseline_daily_median < 10 ? "Limited traffic baseline" : "No configured alerts triggered"}</dt><dd>{a.baseline_daily_median < 10 ? "The seven-day median is below 10 views. Spike/drop rules require more recorded traffic." : "The recorded traffic did not meet the configured alert thresholds."}</dd></div>}
      {!data?.geography.available&&<div><dt>GeoIP unavailable</dt><dd>Location data cannot be classified without the local database.</dd></div>}
      </dl>
    </section>
    {a.daily_baseline && <Chart label="Eight complete days of public traffic" note="Zero-view days included" rows={a.daily_baseline.map(row=>({id:row.day,label:row.day,value:row.views}))}/>}
    <Note>{a.definition}</Note>
    <h2>Proxy &amp; VPN Classification</h2>
    <Cards label="Anonymous network coverage" cards={[
      {label:"Public IP Views Eligible",value:data?.anonymous_networks?.eligible_public_ip_views,note:"Public addresses within lookup budget"},
      {label:"Private / Local IP Views",value:data?.anonymous_networks?.nonpublic_ip_views,note:"Not eligible for anonymous-IP lookup"},
      {label:"Missing IP Views",value:data?.anonymous_networks?.missing_ip_views,note:"No recorded IP"},
      {label:"Unchecked / Over Budget",value:data?.anonymous_networks?.unprocessed_ip_views,note:"Outside bounded IP grouping"},
      {label:"Checked Website Views",value:data?.anonymous_networks?.checked_views,note:"Public IP lookups in the selected period"},
      {label:"Listed Anonymous Network Views",value:data?.anonymous_networks?.listed_views,note:"Listed by the configured local database"},
      {label:"Not Listed",value:data?.anonymous_networks?.not_listed_views,note:"Not proof of a direct connection"},
      {label:"Unclassified Views",value:data?.anonymous_networks?.unclassified_views,note:"Missing, private or unchecked addresses"},
    ]}/>
    {data?.anonymous_networks?.available && data.anonymous_networks.checked_views>0 ? <Chart label="Network classifications" note="Categories may overlap" rows={data.anonymous_networks.categories.map(row=>({id:row.category,label:title(row.category),value:row.views}))}/> :
      <div className="statistics-error" role="status">{data?.anonymous_networks?.reason ?? "No eligible public IP results yet. Configure a compatible local Anonymous IP database."}</div>}
    {data?.anonymous_networks && <Note>{data.anonymous_networks.definition}</Note>}
  </>;
}
