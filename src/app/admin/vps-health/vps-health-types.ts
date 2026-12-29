export type ServiceState = "healthy" | "unhealthy" | "starting" | "unknown";
export type ServiceKey = "portal_api" | "portal_web" | "auth_api" | "auth_web" | "postgres" | "nginx";
export type VpsHealth = { checked_at: string; status: "Healthy" | "Warning" | "Critical" | "Stale"; cpu_percent: number; ram_percent: number; disk_percent: number; uptime_seconds: number; api_status: "healthy" | "unreachable"; database_status: "healthy" | "unhealthy" | "starting" | "unknown"; api_ms: number | null; cpu_cores?: number; cpu_model?: string; ram_used_bytes?: number; ram_total_bytes?: number; disk_used_bytes?: number; disk_total_bytes?: number; swap_used_bytes?: number; swap_total_bytes?: number; load_average?: number[]; network_rx_bps?: number; network_tx_bps?: number; network_interface?: string; services?: Partial<Record<ServiceKey, ServiceState>> };

export const VPS_HEALTH_HREF = "/admin/vps-health";
export const VPS_STALE_MS = 180000;
export function vpsIsStale(snapshot: VpsHealth, now = Date.now()) {
  const checked = Date.parse(snapshot.checked_at);
  return snapshot.status === "Stale" || !Number.isFinite(checked) || now - checked > VPS_STALE_MS;
}

export const hostResources = [
 {id:"cpu",label:"CPU usage",field:"cpu_percent"},
 {id:"ram",label:"RAM usage",field:"ram_percent"},
 {id:"disk",label:"Disk usage",field:"disk_percent"},
] as const;
export const serviceRows = [
 {id:"portal_api",label:"Portal API"},
 {id:"portal_web",label:"Portal Frontend"},
 {id:"auth_api",label:"Auth API"},
 {id:"auth_web",label:"Auth Frontend"},
 {id:"postgres",label:"PostgreSQL"},
 {id:"nginx",label:"Nginx"},
] as const;
