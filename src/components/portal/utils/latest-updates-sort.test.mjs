/*
 * File Location: shivanyams/src/components/portal/utils/latest-updates-sort.test.mjs
 * Node tests for Smart Sorting V3 using the actual TypeScript module.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(fileURLToPath(new URL("./latest-updates-sort.ts", import.meta.url)), "utf8");
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const exports = {};
vm.runInNewContext(js, {
  exports,
  require(name) {
    assert.equal(name, "./job-deadline");
    return {
      getJobApplicationDeadline(item) {
        const entry = item.important_dates?.find(row => row.date_type === "application_end");
        if (entry) {
          if (entry.date_format === "revised") return entry.new_date || "";
          if (entry.date_format === "month_year") return "";
          if (entry.date_format === "range") return entry.end_date || "";
          return entry.date || "";
        }
        return item.end_date || "";
      },
    };
  },
});
const { sortLatestUpdates, paginateLatestUpdates } = exports;
const now = Date.parse("2026-12-09T06:00:00Z");
const item = (id, type, date, extra = {}) => ({
  id, type, date: "2026-12-01", published_at: "2026-12-01T00:00:00Z",
  ...(date ? { end_date: date } : {}), ...extra,
});
const ids = rows => Array.from(rows, row => row.id);
const event = (date_type, date, date_format = "single", extra = {}) =>
  ({ date_type, date, date_format, ...extra });

test("jobs and exams: today, upcoming, revised, expired and uncertain", () => {
  const posts = [
    item("closed", "job", "2026-12-08", { published_at: "2026-12-09T01:00:00Z" }),
    item("later", "job", "2026-12-20"),
    item("today", "job", "2026-12-09"),
    item("revised", "examination", null, { important_dates: [event("application_end", "2026-12-01", "revised", { new_date: "2026-12-10" })] }),
    item("unknown", "job", null, { important_dates: [event("application_end", null, "month_year")] }),
  ];
  assert.deepEqual(ids(sortLatestUpdates(posts, true, now)), ["today", "revised", "later", "unknown", "closed"]);
});

test("completed admit cards go last; multiple dates choose next exam", () => {
  const posts = [
    item("completed", "admit", null, { important_dates: [event("exam_date", "2026-12-05")] }),
    item("multiple", "admit", null, { important_dates: [event("exam_date", "2026-12-02"), event("exam_date", "2026-12-10")] }),
    item("upcoming", "admit", null, { admit_card_details: { examination_date: "2026-12-14" } }),
  ];
  assert.deepEqual(ids(sortLatestUpdates(posts, false, now)), ["multiple", "upcoming", "completed"]);
});

test("results prioritize newly declared over old and future", () => {
  const posts = [
    item("old", "result", null, { result_details: { result_date: "2026-11-10", result_url: "https://example.com" } }),
    item("new", "result", null, { result_details: { result_date: "2026-12-08", result_url: "https://example.com" } }),
    item("future", "result", null, { result_details: { result_date: "2026-12-15" } }),
  ];
  assert.deepEqual(ids(sortLatestUpdates(posts, false, now)), ["new", "future", "old"]);
});

test("All tab balances categories in the same band, without promoting closed posts", () => {
  const posts = [
    ...Array.from({ length: 10 }, (_, i) => item("job" + i, "job", "2026-12-11")),
    item("scheme", "scheme", null, { published_at: "2026-12-09T00:00:00Z" }),
    item("guide", "guide", null, { published_at: "2026-12-08T00:00:00Z" }),
    item("closed", "job", "2026-12-07", { published_at: "2026-12-09T00:00:00Z" }),
    item("exam", "examination", "2026-12-11"),
  ];
  const sorted = sortLatestUpdates(posts, true, now);
  assert.equal(sorted.at(-1).id, "closed");
  assert.ok(sorted.findIndex(row => row.id === "scheme") < sorted.findIndex(row => row.id === "closed"));
  assert.ok(sorted.findIndex(row => row.id === "exam") < 4);
  assert.equal(new Set(ids(sorted)).size, posts.length);
});

test("50-post pages cover 1000 posts exactly once and preserve stable ties", () => {
  const posts = Array.from({ length: 1000 }, (_, i) => item(String(i).padStart(4, "0"), "tool", null));
  const sorted = sortLatestUpdates(posts, true, now);
  const pages = Array.from({ length: 20 }, (_, i) => paginateLatestUpdates(sorted, i + 1, 50));
  assert.ok(pages.every(page => page.length === 50));
  assert.equal(new Set(pages.flatMap(ids)).size, 1000);
  assert.equal(paginateLatestUpdates(sorted, 21, 50).length, 0);
  assert.deepEqual(ids(sortLatestUpdates(posts, true, now)), ids(sorted));
});

test("publication sorting uses actual publication timestamps, not deadlines or edits", () => {
  const posts = [
    item("older", "job", "2026-12-09", { updated_at: "2026-12-09T05:00:00Z", views_count: 90 }),
    item("fresh", "guide", null, { published_at: "2026-12-09T04:00:00Z", updated_at: "2026-12-09T04:00:00Z", views_count: 2 }),
    item("unknown", "scheme", null, { published_at: "", views_count: 0 }),
  ];
  assert.deepEqual(ids(exports.sortUpdatesByMode(posts, "published", true, now)), ["fresh", "older", "unknown"]);
  assert.deepEqual(ids(exports.sortUpdatesByMode(posts, "updated", true, now)), ["older", "fresh", "unknown"]);
  assert.deepEqual(ids(exports.sortUpdatesByMode(posts, "popular", true, now)), ["older", "fresh", "unknown"]);
  assert.deepEqual(ids(exports.sortUpdatesByMode(posts, "dates", true, now)), ids(sortLatestUpdates(posts, true, now)));
  assert.equal(exports.isNewlyPublished(posts[0], now), false);
  assert.equal(exports.isNewlyPublished(posts[1], now), true);
  assert.equal(exports.isNewlyPublished(posts[2], now), false);
  assert.equal(exports.isNewlyPublished(item("future", "guide", null, { published_at: "2026-12-10T00:00:00Z" }), now), false);
  assert.equal(exports.isNewlyPublished(item("created-fresh", "guide", null, { published_at: "", created_at: "2026-12-09T05:30:00Z" }), now), true);
  assert.equal(exports.isNewlyPublished(item("created-old", "guide", null, { published_at: "", created_at: "2026-12-08T05:59:59Z" }), now), false);
  assert.equal(exports.isNewlyPublished(item("edited-old", "guide", null, { published_at: "2026-12-01T00:00:00Z", created_at: "2026-12-09T05:30:00Z", updated_at: "2026-12-09T05:45:00Z" }), now), false);
  assert.equal(exports.isUpdateSortMode("invalid"), false);
});
