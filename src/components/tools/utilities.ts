/* File Location: shivanyams/src/components/tools/utilities.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 55d564bb0ef5a33912fe19f2270ac114767c93ce
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Age-only registry, calendar calculation and shared Quick Use eligibility; admin/public tool validation. UI/CSS: 0; runtime checks pending.
 */
export const titles = {
  age: ["Age Calculator", "वय कॅल्क्युलेटर", "आयु कैलकुलेटर"],
} as const;

export type Utility = keyof typeof titles;
export const isUtility = (key: string): key is Utility => Object.hasOwn(titles, key);
export const toolTypes: Record<Utility, string> = { age: "calculator" };

type ToolMetadata = {
  tool_key?: string | null;
  is_interactive?: boolean;
  configuration?: Record<string, unknown> | null;
};

export function getInteractiveUtility(details?: ToolMetadata | null): Utility | null {
  const key = details?.tool_key;
  return details?.is_interactive === true && typeof key === "string" && isUtility(key) ? key : null;
}

export function getQuickUtility(details?: ToolMetadata | null): Utility | null {
  return details?.configuration?.display_mode === "both" ? getInteractiveUtility(details) : null;
}

export function calendarAge(birth: string, asOf: string) {
  if (!birth || !asOf || birth > asOf) throw new Error("dates");
  const start = new Date(birth + "T00:00:00Z"),
    end = new Date(asOf + "T00:00:00Z");
  if (!Number.isFinite(start.getTime() + end.getTime()))
    throw new Error("dates");
  let months =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    end.getUTCMonth() -
    start.getUTCMonth();
  function anniversary(offset: number) {
    const date = new Date(start);
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + offset + 1, 0);
    date.setUTCDate(Math.min(start.getUTCDate(), date.getUTCDate()));
    return date;
  }
  if (anniversary(months) > end) months--;
  return [
    Math.floor(months / 12),
    months % 12,
    (end.getTime() - anniversary(months).getTime()) / 86400000,
  ];
}
