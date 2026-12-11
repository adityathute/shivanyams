// Client-only essential page progress. Tokens are independently cancellable.
const pending = new Map<symbol, { path: string; timer: ReturnType<typeof setTimeout> }>();
const listeners = new Set<() => void>();
let route = "";
const notify = () => listeners.forEach(listener => listener());

export function subscribePortalProgress(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function setPortalProgressRoute(path: string) {
  if (route === path) return;
  route = path;
  for (const [token, entry] of pending) {
    if (entry.path !== "*" && entry.path !== path) {
      clearTimeout(entry.timer);
      pending.delete(token);
    }
  }
  notify();
}

export function clearPortalProgress() {
  for (const entry of pending.values()) clearTimeout(entry.timer);
  pending.clear();
  notify();
}

export function needsListingProgress(path: string, loading: boolean, jobsReady?: boolean, failed = false) {
  const listing = path === "/" || /^\/(?:jobs|schemes|exams|examination|admit-cards|results|guides|videos|tools|search)\/?$/.test(path);
  return listing && !failed && (loading || (path === "/jobs" && jobsReady === false));
}

export function getPortalProgress() {
  return [...pending.values()].some(entry => entry.path === route || entry.path === "*");
}

export function beginPortalProgress(path = typeof window === "undefined" ? "" : window.location.pathname, timeout = 45000) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return () => {};
  const token = Symbol();
  const finish = () => {
    const entry = pending.get(token);
    if (!entry) return;
    clearTimeout(entry.timer);
    pending.delete(token);
    notify();
  };
  pending.set(token, { path, timer: setTimeout(finish, timeout) });
  notify();
  return finish;
}
