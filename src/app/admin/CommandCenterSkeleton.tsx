import { TRAFFIC_PERIODS, CHART_MODES } from "./command-traffic-types";
import { Select } from "shivanya-ui";
import AdminKpiRow from "./AdminKpiRow";
import { CommandRevenue } from "./CommandRevenue";
import { actionGroups } from "./CommandActionCenter";
import "./command-center.css";
import "./command-traffic.css";
import "./command-action-center.css";
import "./command-revenue.css";
import "./command-center-skeleton.css";

function Bone({ width="100%", height="10px", className="" }: {width?:string; height?:string; className?:string}={}) {
  return <span aria-hidden="true" className={"admin-post-placeholder command-skeleton-bone "+className} style={{width,height}}/>;
}

export function CommandHeaderSkeleton() {
  return <header className="command-center-hero command-live-header admin-post-skeleton command-skeleton" aria-busy="true" aria-label="Loading live website views">
    <div className="command-live-top"><h1>SHIVANYAMS · COMMAND CENTER</h1><span className="command-live-refresh"><Bone width="17px" height="17px"/></span></div>
    <div className="command-live-main">
      <div className="command-live-counter"><div className="command-live-label"><Bone width="7px" height="7px"/>LIVE WEBSITE VIEWS</div><strong className="command-live-digits"><Bone width="125px" height="1em"/></strong><small className="command-live-rate"><Bone width="95px" height="1em"/></small><small>All time · <span className="command-skeleton-inline">—</span></small></div>
      <div className="command-live-activity"><div className="command-live-top"><span>LIVE TRAFFIC · 60s</span><Bone width="50px" height="1em"/><Bone width="18px" height="1em"/></div><svg className="command-live-wave" viewBox="0 0 300 52" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="4" width="300" height="44" rx="3" fill="currentColor" opacity=".12"/></svg><div className="command-live-minutes" style={{gridTemplateColumns:"repeat(6,minmax(0,1fr))"}}>{Array.from({length:6},(_,i)=><div key={i}><small><Bone width="32%" height="1em"/></small><div className="command-live-minute-track"><Bone height="100%"/></div><small><Bone width="60%" height="1em"/></small></div>)}</div></div>
      <div className="command-live-clock"><span><Bone width="68px" height="1em"/></span><time className="command-live-digits"><Bone width="145px" height="1em"/></time><small><Bone width="120px" height="1em"/></small><small lang="mr"><Bone width="190px" height="1em"/></small></div>
    </div>
  </header>;
}

export function CommandKpiSkeleton() {
  return <AdminKpiRow summary={null} refreshing error={false}/>;
}

function HeadingSkeleton({chart=false}:{chart?:boolean}) {
  return <div className="command-center-heading command-traffic-heading"><div><h2>{chart?"Traffic breakdown":"Traffic intelligence"}</h2><p>{chart?"Daily intervals · IST":"Public website activity · IST"}</p></div>
    <Select size="sm" disabled aria-label={chart?"Loading chart type":"Loading traffic period"} value={chart?"split":"7"} options={chart?CHART_MODES.map(option=>({...option})):TRAFFIC_PERIODS.map(([value,label])=>({value,label}))}/>
  </div>;
}

const trafficLabels=["Website views","Unique visitors","Registered visitors","Anonymous visitors","Registered views","Anonymous views","Post views","Post visitors"];
const tableLabels=["Period","Visitors","Registered","Anonymous","Views","Registered views","Anonymous views","Post views","Post visitors","Views / visitor","Views growth","Visitors growth"];

export function CommandTrafficSkeleton() {
  return <section className="command-center-card command-center-traffic command-traffic admin-post-skeleton command-skeleton" aria-busy="true" aria-label="Loading traffic intelligence">
    <HeadingSkeleton/>
    <div className="command-traffic-tiles">{trafficLabels.map(label=><div className="command-traffic-tile" key={label}><div className="command-traffic-tile-top"><small>{label}</small><Bone width="14px" height="14px"/></div><strong><Bone width="46%" height="1em"/></strong><div className="command-traffic-tile-growth"><small className="command-traffic-growth"><Bone width="50%" height="1em"/></small><small>vs previous</small></div></div>)}</div>
    <div className="command-traffic-chart-panel"><HeadingSkeleton chart/><div className="command-traffic-chart"><div className="command-skeleton-chart">{[35,68,42,80,55,30,48].map((h,i)=><Bone key={i} width="9%" height={h+"%"}/>)}</div><div className="command-traffic-legend"><span><i className="command-traffic-series-0"/>Registered views</span><span><i className="command-traffic-series-1"/>Anonymous views</span></div><div className="command-traffic-tooltip"><small>Hover or focus a column for its exact reporting interval and counts.</small></div></div></div>
    <h2>Detailed traffic overview</h2>
    <div className="command-traffic-table-wrap"><table className="command-traffic-table" aria-hidden="true"><thead><tr>{tableLabels.map(label=><th key={label}>{label}</th>)}</tr></thead><tbody>{TRAFFIC_PERIODS.map(([key,label])=><tr key={key}><th><button type="button" disabled>{label}</button></th>{Array.from({length:11},(_,i)=><td key={i}><Bone width="45%" height="1em"/></td>)}</tr>)}</tbody></table></div>
    <div className="command-traffic-foot"><small>Updated: — IST</small><span className="command-skeleton-traffic-link">Full statistics →</span></div>
  </section>;
}

function ActionSkeleton() {
  return <section className="command-center-card command-action-center admin-post-skeleton command-skeleton" aria-busy="true" aria-label="Loading action center">
    <div className="command-center-heading command-action-heading"><div><h2><Bone width="105px" height="16px"/></h2><p><Bone width="135px"/></p></div><div className="command-action-total"><Bone width="42px" height="26px"/></div></div>
    <div className="command-action-primary">{["Export Manager","Import Post","Download All","Refresh Audit","AdSense JSON","Stats Report"].map(label=><div className="command-action-primary-placeholder" key={label}><Bone width="14px" height="14px"/><span className="command-action-placeholder-label"><span>{label}</span></span></div>)}</div>
    <div className="command-action-groups">{actionGroups.map(group=><div className="command-action-group" key={group.label}><h3>{group.label}</h3><div className="command-action-rows">{group.items.map(item=><div className="command-action-link" key={item.label}><span className="command-action-icon"><Bone width="16px" height="16px"/></span><span className="command-action-label">{item.label}</span>{item.count&&<span className="command-action-count"><Bone width="28px" height="1em"/></span>}<span className="command-action-arrow"><Bone width="14px" height="14px"/></span></div>)}</div></div>)}</div>
  </section>;
}

export function CommandCenterSkeleton() {
  return <main className="admin-page" aria-label="Loading admin dashboard" aria-busy="true"><div className="admin-shell command-center">
    <CommandHeaderSkeleton/><CommandKpiSkeleton/>
    <div className="command-center-main"><div className="command-center-primary"><CommandTrafficSkeleton/><CommandRevenue loading/></div><ActionSkeleton/></div>
  </div></main>;
}
