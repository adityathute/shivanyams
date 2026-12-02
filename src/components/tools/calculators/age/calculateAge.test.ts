/* File Location: shivanyams/src/components/tools/calculators/age/calculateAge.test.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 66f38e0090ba0d074ab6777b1f66302d8555b167
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Node regression tests for calendar age, validation, local time, fixed selected dates, rollovers and singular/plural labels. UI/CSS: 0; no external dependencies.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { calendarAge, calendarAgeWithTime, getAgeUnitLabel, localDateValue } from "./calculateAge";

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

test("uses the local clock for today and midnight for other selected dates", () => {
  const now = new Date(2026, 11, 2, 14, 54, 59);
  assert.equal(localDateValue(now), "2026-12-02");
  assert.deepEqual(calendarAgeWithTime("1995-01-01", "2026-12-02", now), [31, 11, 1, 14, 54, 59]);
  assert.deepEqual(calendarAgeWithTime("1995-01-01", "2026-12-01", now), [31, 11, 0, 0, 0, 0]);
  assert.deepEqual(calendarAgeWithTime("1995-01-01", "2027-01-01", now), [32, 0, 0, 0, 0, 0]);
});

test("recomputes minute, hour, day, month and year rollovers", () => {
  const birth = "2024-01-01";
  for (const [clock, expected] of [
    [new Date(2025, 11, 31, 22, 59, 59), [1, 11, 30, 22, 59, 59]],
    [new Date(2025, 11, 31, 23, 0, 0), [1, 11, 30, 23, 0, 0]],
    [new Date(2025, 11, 31, 23, 59, 59), [1, 11, 30, 23, 59, 59]],
    [new Date(2026, 0, 1, 0, 0, 0), [2, 0, 0, 0, 0, 0]],
  ] as const) {
    assert.deepEqual(calendarAgeWithTime(birth, localDateValue(clock), clock), expected);
  }
  assert.deepEqual(calendarAgeWithTime(birth, "2026-01-01", new Date(2026, 0, 1, 0, 0, 1)), [2, 0, 0, 0, 0, 1]);
});

test("uses singular labels for zero and one and plural labels for two", () => {
  const singular = ["Year", "Month", "Day", "Hour", "Minute", "Second"];
  const plural = ["Years", "Months", "Days", "Hours", "Minutes", "Seconds"];
  for (let i = 0; i < 6; i++) {
    assert.equal(getAgeUnitLabel(i, 0, "en"), singular[i]);
    assert.equal(getAgeUnitLabel(i, 1, "en"), singular[i]);
    assert.equal(getAgeUnitLabel(i, 2, "en"), plural[i]);
  }
  assert.equal(getAgeUnitLabel(1, 0, "mr"), "महिना");
  assert.equal(getAgeUnitLabel(1, 2, "mr"), "महिने");
  assert.equal(getAgeUnitLabel(3, 1, "hi"), "घंटा");
  assert.equal(getAgeUnitLabel(3, 2, "hi"), "घंटे");
});
