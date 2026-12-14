export const MAX_ACTIVITY_SECONDS = 14_400;
export const IDLE_MS = 30_000;

export function activeDelta(previous: number, now: number, lastInteraction: number, visible: boolean) {
  if (!visible || now <= previous) return 0;
  return Math.max(0, Math.min(now, lastInteraction + IDLE_MS) - previous);
}

export function scrollDepth(top: number, scrollHeight: number, viewportHeight: number): number | null {
  const extent = scrollHeight - viewportHeight;
  if (extent <= 0) return null;
  return Math.min(100, Math.max(0, Math.round(100 * top / extent)));
}

export function playedPercent(duration: number, ranges: { length: number; start(index: number): number; end(index: number): number }): number | null {
  if (!Number.isFinite(duration) || duration <= 0 || !ranges.length) return null;
  let seconds = 0;
  let previousEnd = 0;
  for (let i = 0; i < ranges.length; i++) {
    const start = Math.max(previousEnd, Math.max(0, Math.min(duration, ranges.start(i))));
    const end = Math.max(start, Math.min(duration, ranges.end(i)));
    seconds += end - start;
    previousEnd = end;
  }
  return Math.min(100, Math.max(0, Math.floor(seconds * 100 / duration)));
}

export function isActivityPath(path: string) {
  return /^\/(?:[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)?)?$/.test(path) &&
    ["", "jobs", "schemes", "exams", "examination", "admit-cards", "results", "guides", "videos", "tools", "search", "tags", "saved", "about", "contact", "privacy", "terms", "disclaimer"].includes(path.split("/")[1]);
}
