// Client-only progress signals. No network interception or analytics tracking.
let pending = 0;
const listeners = new Set<() => void>();

export function subscribePortalProgress(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getPortalProgress() {
  return pending > 0;
}

export function beginPortalProgress() {
  pending += 1;
  listeners.forEach(listener => listener());
  let finished = false;
  return () => {
    if (finished) return;
    finished = true;
    pending = Math.max(0, pending - 1);
    listeners.forEach(listener => listener());
  };
}
