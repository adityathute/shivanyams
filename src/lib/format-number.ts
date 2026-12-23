/*
 * File Location: shivanyams/src/lib/format-number.ts
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 3304b26d87229cee9ed1ca8ee69a50fda522d525
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: One compact number formatting engine; separate portal finite-number and admin coercion policies preserve original behavior. UI/SDK/CSS: 0. Regression checks pending.
 */
const compactNumberFormat = new Intl.NumberFormat("en", {
  notation: "compact",
  compactDisplay: "short",
  maximumFractionDigits: 1,
});

function formatCompactValue(value: number): string {
  return compactNumberFormat.format(value).replace(/([KMBT])$/, (suffix) => suffix.toLowerCase());
}

/** Public portal counters accept finite numbers only. */
export function formatCompactNumber(value: number | null | undefined): string {
  const safeValue = typeof value === "number" && Number.isFinite(value) ? value : 0;

  return formatCompactValue(safeValue);
}

/** Admin counters retain the existing numeric coercion policy. */
export function formatAdminCompactNumber(value: number | null | undefined): string {
  return formatCompactValue(Number(value) || 0);
}

const adminFullNumberFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
/** Exact Indian-grouped display for management counters and text. */
export function formatAdminFullNumber(value: number | null | undefined): string {
  const numeric = Number(value);
  return adminFullNumberFormat.format(Number.isFinite(numeric) ? numeric : 0);
}
