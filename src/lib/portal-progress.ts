// Client-only progress signals, scoped to the page that requested the work.
const pending = new Map<symbol, string>();
const listeners = new Set<() => void>();
let route = "";

export function subscribePortalProgress(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function setPortalProgressRoute(path: string) {
  route = path;
  listeners.forEach(listener => listener());
}

export function getPortalProgress() {
  return [...pending.values()].some(path => path === route || path === "*");
}

export function beginPortalProgress(path = typeof window === "undefined" ? "" : window.location.pathname) {
  const token = Symbol();
  pending.set(token, path);
  listeners.forEach(listener => listener());
  return () => {
    if (pending.delete(token)) listeners.forEach(listener => listener());
  };
}
