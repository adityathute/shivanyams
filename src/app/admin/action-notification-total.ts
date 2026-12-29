/** Sum distinct displayed notification sources; missing or invalid counts are not zero. */
export const validCount = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

export function actionNotificationTotal(counts: Readonly<Partial<Record<string, number>>>, keys: readonly string[]): number | null {
  let total = 0;
  for (const key of new Set(keys)) {
    const value = counts[key];
    if (!validCount(value)) return null;
    total += value;
    if (!Number.isSafeInteger(total)) return null;
  }
  return total;
}
