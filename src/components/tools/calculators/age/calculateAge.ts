/* File Location: shivanyams/src/components/tools/calculators/age/calculateAge.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 66f38e0090ba0d074ab6777b1f66302d8555b167
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Pure date calculation extracted unchanged from utilities.ts; no API or database calls. UI/CSS: 0.
 */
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
