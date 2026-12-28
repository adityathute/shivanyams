export type TrafficRange = "60s" | "5m" | "1h" | "24h";
type RangeState = { range: TrafficRange; candidate: TrafficRange; consecutive: number; checkedAt: string | null };

export function initialTrafficRange(): RangeState {
  return { range: "60s", candidate: "60s", consecutive: 0, checkedAt: null };
}

// Use measured traffic, never invented increments. Three distinct snapshots
// must agree before switching after the first sample.
export function advanceTrafficRange(state: RangeState, checkedAt: string, lastMinute: number, lastFiveMinutes: number): RangeState {
  if (state.checkedAt === checkedAt) return state;
  const desired: TrafficRange = lastMinute >= 30 ? "60s" : lastFiveMinutes >= 10 ? "5m" : lastFiveMinutes > 0 ? "1h" : "24h";
  if (state.checkedAt === null || desired === state.range) return { range: desired, candidate: desired, consecutive: 0, checkedAt };
  const consecutive = state.candidate === desired ? state.consecutive + 1 : 1;
  return { range: consecutive >= 3 ? desired : state.range, candidate: desired, consecutive: consecutive >= 3 ? 0 : consecutive, checkedAt };
}

// Keep the mini bars on the same completed window as the selected wave.
// The five-minute view already has exact one-minute totals; other ranges
// combine adjacent pairs of the twelve graph buckets without estimating.
export function trafficBarGroups(range: TrafficRange, samples?: number[], minutes?: number[]) {
  if (range === "5m") return { count: 5, seconds: 60, values: minutes };
  const seconds = { "60s": 10, "1h": 600, "24h": 14400 }[range];
  return { count: 6, seconds, values: samples && Array.from({ length: 6 }, (_, i) => samples[i * 2] + samples[i * 2 + 1]) };
}

export function formatTrafficAge(seconds: number) {
  if (!seconds) return "0s";
  if (seconds % 3600 === 0) return `${seconds / 3600}h`;
  if (seconds % 60 === 0) return `${seconds / 60}m`;
  return `${seconds}s`;
}
