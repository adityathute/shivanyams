/* File Location: shivanyams/src/components/portal/utils/job-deadline.test.mjs
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: a284c900182270ba82689023bad2fe46e8ad37f3
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Node regression cases for India-calendar deadlines and incomplete dates; UI/CSS: 0; CI execution pending.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const source = await readFile(new URL("./job-deadline.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { getJobApplicationDeadline, getJobDeadlineStatus } = await import(
  "data:text/javascript;base64," + Buffer.from(outputText).toString("base64")
);

test("deadline badges follow India midnight regardless of local timezone", () => {
  const before = Date.parse("2026-12-01T18:29:59Z");
  const midnight = Date.parse("2026-12-01T18:30:00Z");
  assert.equal(getJobDeadlineStatus("2026-12-02", before), "soon");
  assert.equal(getJobDeadlineStatus("2026-12-02", midnight), "urgent");
  assert.equal(getJobDeadlineStatus("2026-12-02", Date.parse("2026-12-02T18:30:00Z")), "expired");
  assert.equal(getJobDeadlineStatus("2026-12-05", midnight), "soon");
  assert.equal(getJobDeadlineStatus("2026-12-06", midnight), "open");
  assert.equal(getJobDeadlineStatus("2026-02-30", midnight), "expired");
});

test("month-only dates and incomplete revisions or ranges never imply a deadline", () => {
  const item = (date_format, fields) => ({
    end_date: "2026-12-03",
    important_dates: [{ date_type: "application_end", date_format, ...fields }],
  });
  assert.equal(getJobApplicationDeadline(item("month_year", { date: "2026-12-01" })), "");
  assert.equal(getJobApplicationDeadline(item("revised", { date: "2026-12-01" })), "");
  assert.equal(getJobApplicationDeadline(item("revised", { new_date: "2026-12-04" })), "2026-12-04");
  assert.equal(getJobApplicationDeadline(item("range", { start_date: "2026-12-01" })), "");
  assert.equal(getJobApplicationDeadline(item("range", { end_date: "2026-12-05" })), "2026-12-05");
  assert.equal(getJobApplicationDeadline({ end_date: "2026-12-03" }), "2026-12-03");
});
