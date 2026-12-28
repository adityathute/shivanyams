import { ArrowLeftIcon } from "shivanya-ui";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
import { ManagementBone } from "@/components/admin/ManagementPageSkeleton";
import "./vps-health.css";

export const resources = [
  { id: "cpu", label: "CPU usage", field: "cpu_percent", note: "Whole-host CPU · one-second sample" },
  { id: "ram", label: "RAM usage", field: "ram_percent", note: "Used memory based on MemAvailable" },
  { id: "disk", label: "Disk usage", field: "disk_percent", note: "Configured host filesystem" },
] as const;

export function HealthSkeleton({fullPage=false}:{fullPage?:boolean}){
  const body=<div className="statistics-stack vps-health-page" role="status" aria-label="Loading health snapshot" aria-busy="true">
    <section className="statistics-definition-panel vps-health-overview"><div className="vps-health-heading"><div><small>Overall status</small><ManagementBone width="100px" height="20px"/></div><div><small>Host uptime</small><ManagementBone width="90px" height="20px"/></div><button type="button" className="admin-secondary-button workspace-panel-refresh" disabled aria-label="Refresh health snapshot"><RefreshGlyph size={16} spinning/></button></div><p><ManagementBone width="200px"/></p></section>
    <h2>Host resources</h2><div className="vps-health-grid">{resources.map(item=><section className="statistics-definition-panel vps-health-resource" key={item.id}><h3>{item.label}</h3><ManagementBone width="64px" height="24px"/><small>{item.note}</small></section>)}</div>
    <h2>Service health</h2><div className="vps-health-grid vps-health-services">{["Portal API","PostgreSQL"].map(name=><section className="statistics-definition-panel vps-health-resource" key={name}><h3>{name}</h3><ManagementBone width="86px" height="24px"/><ManagementBone width="75%"/></section>)}</div>
    <section className="statistics-definition-panel"><dl>{["Health thresholds","Measurement limitations"].map(label=><div key={label}><dt>{label}</dt><dd><ManagementBone width="85%"/></dd></div>)}</dl></section>
  </div>;
  return fullPage?<main className="admin-page statistics-workspace"><div className="admin-shell"><div className="statistics-dashboard vps-health-page"><header className="admin-topbar statistics-header management-compact-header"><div><span className="admin-eyebrow">SHIVANYAMS SYSTEM MONITORING</span><h1>VPS Health</h1><p>Read-only host snapshot · no host commands or external probes from this page.</p></div><div className="statistics-controls" aria-hidden="true"><span className="admin-secondary-button management-icon-back"><ArrowLeftIcon size={16}/><span className="management-back-full">Back to dashboard</span><span className="management-back-short">Back</span></span></div></header>{body}</div></div></main>:body;
}

