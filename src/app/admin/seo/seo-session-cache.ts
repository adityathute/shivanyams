const CACHE_KEY = "shivanyams:seo-metrics:v1";
const VISITED_KEY = "shivanyams:seo-visited:v1";
const MAX_AGE_MS = 30 * 60 * 1000;
let visited = false;

export function hasVisitedSeo(): boolean {
  if (visited) return true;
  try { return sessionStorage.getItem(VISITED_KEY) === "1"; }
  catch { return false; }
}

export function markSeoVisited(): void {
  visited = true;
  try { sessionStorage.setItem(VISITED_KEY, "1"); }
  catch { /* Browser storage may be unavailable. */ }
}

export function readSeoMetricsCache<T>(scope: string, now = Date.now()): T | null {
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    if (!cached || cached.scope !== scope || !Number.isFinite(cached.at)
      || now < cached.at || now - cached.at >= MAX_AGE_MS
      || !cached.value || typeof cached.value !== "object") return null;
    return cached.value as T;
  } catch { return null; }
}

export function saveSeoMetricsCache<T>(scope: string, value: T, now = Date.now()): void {
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ scope, at: now, value })); }
  catch { /* Quota or disabled storage must not affect live reports. */ }
}

export function clearSeoMetricsCache(): void {
  try { sessionStorage.removeItem(CACHE_KEY); }
  catch { /* Storage may be unavailable. */ }
}
