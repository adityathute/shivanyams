import { ArrowLeftIcon } from "shivanya-ui";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
import { ManagementBone } from "@/components/admin/ManagementPageSkeleton";
import { hostResources, serviceRows } from "./vps-health-types";
import "./vps-health.css";

export function HealthSkeleton({fullPage=false}:{fullPage?:boolean}){
 const body=<div className="statistics-stack vps-health-page" role="status" aria-label="Loading health snapshot" aria-busy="true">
  <section className="statistics-definition-panel vps-health-overview"><div className="vps-health-heading"><h2>System overview</h2><button type="button" className="admin-secondary-button workspace-panel-refresh" disabled aria-label="Refresh health snapshot"><RefreshGlyph size={16} spinning/></button></div><div className="vps-overview-values">{["Overall status","Host uptime","Last sample","Last read"].map(name=><div key={name}><small>{name}</small><ManagementBone width="90px" height="20px"/></div>)}</div></section>
  <h2>Host resources</h2><div className="vps-health-grid">{[...hostResources.map(r=>r.label),"Swap usage"].map(name=><section className="statistics-definition-panel vps-health-resource" key={name}><h3>{name}</h3><ManagementBone width="64px" height="24px"/><ManagementBone width="100%" height="6px"/><ManagementBone width="75%"/></section>)}</div>
  <div className="vps-health-grid vps-health-secondary">{["Processor","Load average","Network throughput"].map(name=><section className="statistics-definition-panel vps-health-resource" key={name}><h3>{name}</h3><ManagementBone width="85%" height="20px"/><ManagementBone width="60%"/></section>)}</div>
  <section className="statistics-definition-panel vps-health-overview"><div className="vps-health-heading"><h2>Service health</h2><small>Local readiness</small></div><div className="vps-services-list">{serviceRows.map(item=><div className="vps-service-row" key={item.id}><span>{item.label}</span><ManagementBone width="75%"/><ManagementBone width="64px"/></div>)}</div></section>
 </div>;
 return fullPage?<main className="admin-page statistics-workspace"><div className="admin-shell"><div className="statistics-dashboard vps-health-page"><header className="admin-topbar statistics-header management-compact-header"><div><span className="admin-eyebrow">SHIVANYAMS SYSTEM MONITORING</span><h1>VPS Health</h1><p>Host resources and service readiness.</p></div><div className="statistics-controls" aria-hidden="true"><span className="admin-secondary-button management-icon-back"><ArrowLeftIcon size={16}/><span className="management-back-full">Back to dashboard</span><span className="management-back-short">Back</span></span></div></header>{body}</div></div></main>:body;
}
