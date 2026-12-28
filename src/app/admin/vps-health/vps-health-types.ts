export type VpsHealth = { checked_at: string; status: "Healthy" | "Warning" | "Critical" | "Stale"; cpu_percent: number; ram_percent: number; disk_percent: number; uptime_seconds: number; api_status: "healthy" | "unreachable"; database_status: "healthy" | "unhealthy" | "starting" | "unknown"; api_ms: number | null };

export const VPS_HEALTH_HREF = "/admin/vps-health";
export const VPS_STALE_MS = 180000;
export function vpsIsStale(snapshot: VpsHealth, now = Date.now()) {
  const checked = Date.parse(snapshot.checked_at);
  return snapshot.status === "Stale" || !Number.isFinite(checked) || now - checked > VPS_STALE_MS;
}
