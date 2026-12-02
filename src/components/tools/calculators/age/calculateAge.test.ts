/* File Location: shivanyams/src/components/tools/calculators/age/calculateAge.test.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 66f38e0090ba0d074ab6777b1f66302d8555b167
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Node regression tests for calendar date arithmetic and validation; UI/CSS: 0; no external dependencies.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { calendarAge } from "./calculateAge";

test("calculates whole years, months and days", () => {
  assert.deepEqual(calendarAge("1995-01-01", "2026-12-02"), [31, 11, 1]);
  assert.deepEqual(calendarAge("2024-06-15", "2024-06-15"), [0, 0, 0]);
});

test("preserves month-end and leap-day anniversary behavior", () => {
  assert.deepEqual(calendarAge("2024-01-31", "2024-02-29"), [0, 1, 0]);
  assert.deepEqual(calendarAge("2020-02-29", "2021-02-28"), [1, 0, 0]);
  assert.deepEqual(calendarAge("2024-01-31", "2024-03-01"), [0, 1, 1]);
});

test("rejects missing, unparseable and reversed dates", () => {
  assert.throws(() => calendarAge("", "2026-12-02"));
  assert.throws(() => calendarAge("invalid", "invalid"));
  assert.throws(() => calendarAge("2026-12-03", "2026-12-02"));
});
