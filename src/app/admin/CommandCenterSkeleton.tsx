import { TRAFFIC_PERIODS } from "./command-traffic-types";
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
    <div className="command-live-top"><h1><Bone width="180px" height="12px"/></h1><span className="command-live-refresh"><Bone width="17px" height="17px"/></span></div>
    <div className="command-live-main">
      <div className="command-live-counter"><Bone width="140px"/><Bone width="125px" height="35px"/><Bone width="95px" height="8px"/><Bone width="115px" height="8px"/></div>
      <div className="command-live-activity"><div className="command-live-top"><Bone width="86px"/><Bone width="50px"/></div><div className="command-live-wave command-skeleton-wave"><Bone height="100%"/></div><div className="command-live-minutes">{Array.from({length:5},(_,i)=><div key={i}><Bone width="32%" height="8px"/><Bone height="18px"/><Bone width="60%" height="8px"/></div>)}</div></div>
      <div className="command-live-clock"><Bone width="68px"/><Bone width="145px" height="34px"/><Bone width="120px" height="8px"/><Bone width="190px" height="9px"/></div>
    </div>
  </header>;
}

export function CommandKpiSkeleton() {
  return <div className="command-center-metrics admin-post-skeleton command-skeleton" aria-busy="true" aria-label="Loading key metrics">
    {[2,2,3,3,3,3,3,3].map((details,i)=><section key={i} className="command-center-card command-center-metric">
      <div className="command-kpi-primary"><div className="command-kpi-top"><Bone width="65%"/><span className="command-center-metric-icon"><Bone width="16px" height="16px"/></span></div><div className="command-kpi-value"><strong className="command-center-number"><Bone width="70%" height="1.6rem"/></strong>{i!==6&&<small className="command-kpi-percentage"><Bone width="32px" height="11px"/><Bone width="28px" height="8px"/></small>}</div></div>
      <small className="command-kpi-sub"><Bone width="80%" height="9px"/></small>
      <div className="command-kpi-details">{Array.from({length:details},(_,j)=><div key={j}><Bone width="90%" height="8px"/><Bone width="65%" height="11px"/></div>)}</div>
      <small className="command-kpi-extra"><Bone width="75%" height="7px"/></small><small className="command-kpi-freshness"><Bone width="65%" height="7px"/></small>
    </section>)}
  </div>;
}

function HeadingSkeleton() {
  return <div className="command-center-heading command-traffic-heading"><div><h2><Bone width="145px" height="16px"/></h2><p><Bone width="115px" height="10px"/></p></div><span className="shivanya-select-field"><Bone height="32px"/></span></div>;
}

export function CommandTrafficSkeleton() {
  return <section className="command-center-card command-center-traffic command-traffic admin-post-skeleton command-skeleton" aria-busy="true" aria-label="Loading traffic intelligence">
    <HeadingSkeleton/>
    <div className="command-traffic-tiles">{Array.from({length:8},(_,i)=><div className="command-traffic-tile" key={i}><div className="command-traffic-tile-top"><Bone width="76%"/><Bone width="14px" height="14px"/></div><strong><Bone width="46%" height="1.35rem"/></strong><div className="command-traffic-tile-growth"><Bone width="50%" height="10px"/><Bone width="60%" height="9px"/></div></div>)}</div>
    <div className="command-traffic-chart-panel"><HeadingSkeleton/><div className="command-skeleton-chart">{[35,68,42,80,55,30,48].map((h,i)=><Bone key={i} width="9%" height={h+"%"}/>)}</div><div className="command-traffic-legend"><Bone width="95px"/><Bone width="95px"/></div><div className="command-traffic-tooltip"><Bone width="42%"/></div></div>
    <h2><Bone width="175px" height="16px"/></h2>
    <div className="command-traffic-table-wrap"><table className="command-traffic-table" aria-hidden="true"><thead><tr>{Array.from({length:12},(_,i)=><th key={i}><Bone width="70%" height="10px"/></th>)}</tr></thead><tbody>{TRAFFIC_PERIODS.map(([key])=><tr key={key}><th><Bone width="80%"/></th>{Array.from({length:11},(_,i)=><td key={i}><Bone width="45%" height="12px"/></td>)}</tr>)}</tbody></table></div>
    <div className="command-traffic-foot"><Bone width="180px"/><Bone width="90px"/></div>
  </section>;
}

function RevenueSkeleton() {
  return <section className="command-center-card command-revenue admin-post-skeleton command-skeleton" aria-busy="true" aria-label="Loading revenue overview">
    <div className="command-center-heading command-revenue-heading"><h2><Bone width="150px" height="16px"/></h2><Bone width="85px"/></div>
    <div className="command-revenue-grid">{Array.from({length:6},(_,i)=><section className="command-revenue-tile" key={i}><h3><Bone width="85%" height="14px"/></h3><div className="command-revenue-main"><Bone width="48%" height="1.35rem"/><Bone width="72%" height="11px"/></div><dl>{[0,1].map(j=><div key={j}><dt><Bone width="70px" height="9px"/></dt><dd><Bone width="24px" height="9px"/></dd></div>)}</dl></section>)}</div>
    <div className="command-revenue-foot"><Bone width="45%"/><Bone width="90px"/></div>
  </section>;
}

function ActionSkeleton() {
  return <section className="command-center-card command-action-center admin-post-skeleton command-skeleton" aria-busy="true" aria-label="Loading action center">
    <div className="command-center-heading command-action-heading"><div><h2><Bone width="105px" height="16px"/></h2><p><Bone width="135px"/></p></div><div className="command-action-total"><Bone width="42px" height="26px"/></div></div>
    <div className="command-action-primary">{["Export Manager","Import Post","Refresh Content Audit","AdSense Report JSON"].map(label=><div className="command-action-primary-placeholder" key={label}><Bone width="14px" height="14px"/><span className="command-action-placeholder-label"><span>{label}</span></span></div>)}</div>
    <div className="command-action-groups">{[4,4,4,3,5].map((n,i)=><div className="command-action-group" key={i}><h3><Bone width="100px" height="11px"/></h3><div className="command-action-rows">{Array.from({length:n},(_,j)=><div className="command-action-link" key={j}><span className="command-action-icon"><Bone width="14px" height="14px"/></span><span className="command-action-label"><Bone width="72%"/></span><Bone width="8px" height="10px"/></div>)}</div></div>)}</div>
  </section>;
}

export function CommandCenterSkeleton() {
  return <main className="admin-page" aria-label="Loading admin dashboard" aria-busy="true"><div className="admin-shell command-center">
    <CommandHeaderSkeleton/><CommandKpiSkeleton/>
    <div className="command-center-main"><div className="command-center-primary"><CommandTrafficSkeleton/><RevenueSkeleton/></div><ActionSkeleton/></div>
  </div></main>;
}
