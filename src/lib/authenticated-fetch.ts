/*
 * File Location: shivanyams/src/lib/authenticated-fetch.ts
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 5a354990683953fa2834f70ff3f1b57b56d60452
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Cookie-based fetch utility; all refresh requests now delegate Quick Use post analytics source tracking; runtime checks pending. Mutable API requests default to no-store; successful admin/save writes notify same-origin tabs without changing Auth refresh/CSRF behavior. UI/CSS: 0. Runtime pending.
 * to the shared SDK AuthClient refresh lock to prevent competing rotations.
 */
export const PORTAL_DATA_CHANGE_EVENT = "shivanyams:portal-data-changed";

export function notifyPortalDataChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PORTAL_DATA_CHANGE_EVENT));
  try {
    // A signal only: never store account, draft, or post contents here.
    window.localStorage.setItem(PORTAL_DATA_CHANGE_EVENT, `${Date.now()}:${Math.random()}`);
  } catch { /* same-tab notifications still work */ }
}

export function subscribePortalDataChanges(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === PORTAL_DATA_CHANGE_EVENT) listener();
  };
  window.addEventListener(PORTAL_DATA_CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(PORTAL_DATA_CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

async function observePortalMutation(request: Request, pending: Promise<Response>) {
  const response = await pending;
  if (response.ok && !["GET", "HEAD", "OPTIONS", "TRACE"].includes(request.method.toUpperCase())) {
    const path = new URL(request.url).pathname;
    if (/\/admin\/(?:content|tags|post-transfer|questions|comments|contact-messages)\//.test(path)
      || /\/saved-posts\//.test(path)) notifyPortalDataChanged();
  }
  return response;
}

let refreshInFlight: Promise<boolean> | null = null;
let authRefreshHandler: (() => Promise<boolean>) | null = null;

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;

  const prefix = `${encodeURIComponent(name)}=`;
  const entry = document.cookie
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(prefix));

  if (!entry) return null;

  try {
    return decodeURIComponent(entry.slice(prefix.length));
  } catch {
    return entry.slice(prefix.length);
  }
}

/**
 * Register the refresh function owned by the root SDK AuthClient.
 * Portal requests and SDK requests must share this same refresh lock.
 */
export function setAuthRefreshHandler(
  handler: (() => Promise<boolean>) | null,
): void {
  authRefreshHandler = handler;
}

async function refreshSession(): Promise<boolean> {
  if (!authRefreshHandler) {
    // Never start an independent refresh request: it could rotate the same
    // HttpOnly refresh cookie concurrently with the SDK AuthClient.
    return false;
  }

  try {
    return await authRefreshHandler();
  } catch (error) {
    console.error("Authentication session refresh failed:", error);
    return false;
  }
}

function refreshSessionOnce(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = refreshSession().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

function isRefreshRequest(request: Request) {
  return new URL(request.url).pathname.replace(/\/+$/, "").endsWith("/auth/refresh");
}

/**
 * Fetch with the shared HttpOnly-cookie session.
 * Unsafe requests automatically include Django's CSRF cookie.
 * A 401 delegates refresh to the root SDK AuthClient and retries once.
 */
export async function authenticatedFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const request = new Request(input, {
    ...init,
    cache: init.cache ?? "no-store",
    credentials: "include",
  });

  const method = request.method.toUpperCase();
  if (!["GET", "HEAD", "OPTIONS", "TRACE"].includes(method)) {
    const csrfToken = readCookie("csrftoken");
    if (csrfToken) {
      const headers = new Headers(request.headers);
      if (!headers.has("X-CSRFToken")) {
        headers.set("X-CSRFToken", csrfToken);
      }
      // Rebuild from the original request so its body remains replayable.
      const body = method === "GET" || method === "HEAD"
        ? undefined
        : await request.clone().arrayBuffer();
      const csrfRequest = new Request(request, { headers, body });
      return observePortalMutation(csrfRequest, fetchWithRefresh(csrfRequest));
    }
  }

  return observePortalMutation(request, fetchWithRefresh(request));
}

function waitForRetry(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

async function fetchWithNetworkRetry(request: Request): Promise<Response> {
  const retryable = ["GET", "HEAD"].includes(request.method.toUpperCase()) && !isRefreshRequest(request);
  const delays = [500, 1000];
  for (let attempt = 0; ; attempt++) {
    request.signal.throwIfAborted();
    try {
      return await fetch(request.clone());
    } catch (error) {
      if (request.signal.aborted || !retryable || !(error instanceof TypeError) || attempt >= delays.length) {
        throw error;
      }
      await waitForRetry(delays[attempt], request.signal);
    }
  }
}

async function fetchWithRefresh(request: Request): Promise<Response> {
  const firstResponse = await fetchWithNetworkRetry(request);

  if (firstResponse.status !== 401 || isRefreshRequest(request)) {
    return firstResponse;
  }

  const refreshed = await refreshSessionOnce();
  if (!refreshed) return firstResponse;

  // Retry exactly once. A second 401 is returned to the caller.
  return fetch(request.clone());
}

/**
 * Public view analytics may continue as a guest after session refresh fails.
 * Never retry a forbidden request or an uncertain network/server failure.
 */
export async function trackPublicView(
  url: string,
  init: RequestInit,
): Promise<Response> {
  const response = await authenticatedFetch(url, init);
  if (response.status !== 401) return response;

  const headers = new Headers(init.headers);
  headers.delete("Authorization");
  headers.delete("X-CSRFToken");
  return fetch(url, { ...init, headers, credentials: "omit" });
}

/** Refresh through the root SDK AuthClient when the user returns to the tab. */
export function refreshAuthSession(): Promise<boolean> {
  return refreshSessionOnce();
}


function getAnalyticsVisitorId() {
  const storageKey = "shivanyams_visitor_id";

  try {
    const existing = window.localStorage.getItem(storageKey);
    if (existing) return existing;

    const visitorId =
      typeof window.crypto?.randomUUID === "function"
        ? window.crypto.randomUUID()
        : `visitor-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    window.localStorage.setItem(storageKey, visitorId);
    return visitorId;
  } catch {
    return `visitor-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

/** Shared post analytics payload; website route analytics remain independent. */
export async function recordPostView(url: string, language: string, viewType: "page" | "quick_use"): Promise<void> {
  const userAgent = navigator.userAgent;
  const device = /ipad|tablet/i.test(userAgent) ? "tablet" : /mobile|android|iphone|ipod/i.test(userAgent) ? "mobile" : "desktop";
  const response = await trackPublicView(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ visitor_id: getAnalyticsVisitorId(), language, device,
      ...getRouteAttribution(),
      ...(viewType === "quick_use" ? { referrer_url: window.location.origin + window.location.pathname } : {}),
      view_type: viewType }),
    keepalive: true,
  });
  if (!response.ok) throw new Error(`View tracking failed (${response.status}).`);
}


// Capture route referrers even when the Next.js document does not reload.
// Only allowlisted campaign parameters are retained, not arbitrary query data.
const campaignKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id", "utm_source_platform", "utm_creative_format", "utm_marketing_tactic"];
let analyticsPath = "";
let analyticsReferrer = "";
let campaign: Record<string, string> = {};

function cleanAnalyticsUrl(value: string): string {
  try {
    const url = new URL(value);
    return /^https?:$/.test(url.protocol) && !url.username && !url.password ? url.origin + url.pathname : "";
  } catch { return ""; }
}

export function getRouteAttribution() {
  const current = window.location.origin + window.location.pathname;
  if (analyticsPath !== current) {
    analyticsReferrer = analyticsPath || cleanAnalyticsUrl(document.referrer);
    analyticsPath = current;
  }
  const params = new URLSearchParams(window.location.search);
  const incoming: Record<string, string> = {};
  for (const key of campaignKeys) {
    const value = params.get(key)?.trim();
    if (value) incoming[key] = value.slice(0, 200);
  }
  try {
    if (!Object.keys(campaign).length) {
      const saved = JSON.parse(sessionStorage.getItem("shivanyams:campaign:v1") || "{}");
      if (saved && typeof saved === "object") {
        for (const key of [...campaignKeys, "landing_referrer"]) {
          if (typeof saved[key] === "string") campaign[key] = saved[key].slice(0, key === "landing_referrer" ? 1000 : 200);
        }
      }
    }
  } catch { /* storage may be unavailable */ }
  if (Object.keys(incoming).length) campaign = { ...incoming, landing_referrer: analyticsReferrer };
  else if (!Object.keys(campaign).length && analyticsReferrer) campaign = { landing_referrer: analyticsReferrer };
  try { sessionStorage.setItem("shivanyams:campaign:v1", JSON.stringify(campaign)); } catch { /* memory fallback */ }
  return { referrer_url: analyticsReferrer, attribution: { ...campaign } };
}

export function trackOutboundClick(endpoint: string, anchor: HTMLAnchorElement): void {
  const target = cleanAnalyticsUrl(anchor.href);
  if (!target || new URL(target).origin === window.location.origin) return;
  const linkId = Number(anchor.dataset.usefulLinkId);
  const { attribution } = getRouteAttribution();
  // Keep navigation independent of analytics; avoid delaying the external link.
  void fetch(endpoint, {
    method: "POST", credentials: "omit", keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ target_url: target, source_path: window.location.pathname,
      useful_link_id: Number.isSafeInteger(linkId) && linkId > 0 ? linkId : null, attribution }),
  }).then(response => {
    if (!response.ok) throw new Error(`Outbound click tracking failed (${response.status}).`);
    window.dispatchEvent(new Event("shivanyams:outbound-click"));
  }).catch(error => console.warn("Outbound click tracking failed:", error));
}
