import type { StatisticsPeriod } from "./statistics-api";

export type RefreshIntent = { sequence: number; foreground: boolean };
export type StatisticsRequest = { period: StatisticsPeriod; refreshKey: number; intent: RefreshIntent };
export type StartedStatisticsRequest = StatisticsRequest & { foreground: boolean };

/** Initial loads, changed periods, explicit refreshes and retries are visible.
 * Focus, interval and data-change refreshes keep the current dashboard visible.
 * Preserve the intent if React replays the same effect during development.
 */
export function statisticsRequestIsForeground(previous: StartedStatisticsRequest | null, next: StatisticsRequest): boolean {
  if (!previous || previous.period !== next.period || previous.refreshKey !== next.refreshKey) return true;
  if (previous.intent.sequence === next.intent.sequence) return previous.foreground;
  return next.intent.foreground;
}
