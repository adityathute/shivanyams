import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

async function moduleUrl(name, dependency = "") {
  const source = await readFile(new URL("./" + name + ".ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return "data:text/javascript;base64," + Buffer.from(outputText.replace("./job-deadline", dependency)).toString("base64");
}
const { priorityPosts, priorityBadge } = await import(await moduleUrl("priority-listing", await moduleUrl("job-deadline")));
const now = Date.parse("2026-12-14T12:00:00+05:30");
const ids = (rows, filter) => priorityPosts(rows, filter, now).map(item => item.id);
const exam = (id, end_date, extra = {}) => ({ type: "examination", id, end_date, ...extra });

test("application cutoff, revision, unknown date and cancellation agree with filters", () => {
  const revised = { date_type: "application_end", date_format: "revised_with_time", new_date: "2026-12-14", new_time: "12:30" };
  const rows = [
    exam(1, "2026-12-13", { updated_at: "2026-12-14" }),
    exam(2, "2026-12-15"), exam(3, "2026-12-25"),
    exam(4, "2026-12-01", { important_dates: [revised] }),
    exam(5, "2026-12-14", { important_dates: [{ ...revised, new_time: "12:00" }] }),
    exam(6, "2026-12-26", { start_date: "2026-12-18" }),
    exam(7, "2026-12-14", { important_dates: [{ ...revised, date_format: "tentative" }] }),
    exam(8, "2026-12-14", { examination_details: { exam_status: "cancelled" } }),
  ];
  assert.deepEqual(ids(rows, "application-priority"), [4, 2, 3, 6, 7, 8, 5, 1]);
  assert.deepEqual(ids(rows, "active"), [4, 2, 3]);
  assert.deepEqual(ids(rows, "closing"), [4, 2]);
  assert.deepEqual(ids(rows, "last-day"), [4]);
  assert.deepEqual(ids(rows, "extended"), [4]);
  assert.deepEqual(ids(rows, "closed"), [5, 1]);
  assert.deepEqual(ids(rows, "cancelled"), [8]);
  assert.equal(priorityBadge(rows[4], "en", now).status, "expired");
});

test("exam phase uses actual exam windows independently of the application deadline", () => {
  const date = day => ({ date_type: "exam_date", date_format: "single", date: day });
  const rows = [["2026-12-17"], ["2026-12-12","2026-12-15"], ["2026-12-14"], ["2026-12-01"]]
    .map((days, id) => exam(id, "2026-11-20", { important_dates: days.map(date) }));
  assert.deepEqual(ids(rows, "upcoming"), [1, 0]);
  assert.deepEqual(ids(rows, "ongoing"), [2]);
  assert.deepEqual(ids(rows, "completed"), [3]);
});

test("schemes require evidence of availability and honour administrative restrictions", () => {
  const rows = ["", "ongoing", "suspended", "closed", "upcoming", "open", ""].map((scheme_status, id) =>
    ({ type: "scheme", id, scheme_details: { scheme_status }, end_date: [2,6].includes(id) ? "2026-12-14" : null }));
  assert.deepEqual(ids(rows, "scheme-priority"), [6,1,5,4,0,2,3]);
  assert.deepEqual(ids(rows, "active"), [6,1,5]);
  assert.deepEqual(ids(rows, "ongoing"), [1]);
  assert.deepEqual(ids(rows, "last-day"), [6]);
  assert.deepEqual(ids(rows, "suspended"), [2]);
  for (const language of ["en", "mr", "hi"]) {
    assert.equal(priorityBadge(rows[0], language, now), null);
    assert.equal(priorityBadge({ type: "scheme" }, language, now), null);
    assert.ok(priorityBadge(rows[1], language, now).label);
    assert.ok(priorityBadge(rows[2], language, now).label);
    assert.ok(priorityBadge(rows[3], language, now).label);
    assert.ok(priorityBadge(rows[4], language, now).label);
    assert.ok(priorityBadge(rows[5], language, now).label);
    assert.equal(priorityBadge(rows[6], language, now).date, "2026-12-14");
    assert.ok(priorityBadge({ type: "examination" }, language, now).label);
  }
  assert.equal(priorityBadge(rows[6], "hi", now + 43200000).status, "expired");
});

test("results use confirmed links, a seven-day window and separate result kind filters", () => {
  const link = "https://example.org/result";
  const rows = ["07","08","14","17","13","12","11"].map((day, id) => ({
    type: "result", id, published_at: "2026-12-" + day, views_count: 10 - id,
    result_details: { result_date: "2026-12-" + day, result_url: id < 3 ? link : "",
      result_type: id === 5 ? "answer_key" : "written" },
  }));
  rows[1].result_details.scorecard_url = link;
  rows[2].result_details.merit_list_url = link;
  assert.deepEqual(ids(rows, "result-priority"), [2,1,3,4,5,6,0]);
  assert.deepEqual(ids(rows, "recent"), [2,1]);
  assert.deepEqual(ids(rows, "declared-today"), [2]);
  assert.deepEqual(ids(rows, "awaited"), [4,5,6]);
  assert.deepEqual(ids(rows, "answer_key"), [5]);
  assert.deepEqual(ids(rows, "merit_list"), [2]);
  assert.deepEqual(ids(rows, "scorecard"), [1]);
  assert.equal(priorityBadge(rows[5], "en", now).label, "Answer Key Awaited");
  assert.equal(ids(rows, "popular")[0], 0);
  assert.equal(ids(rows, "latest")[0], 3);
  assert.equal(ids(rows, "oldest")[0], 0);
});

test("release filters use announcement dates instead of application end", () => {
  const rows = ["12", "14"].map((day, id) => exam(id, "2026-11-2" + (5-id), {
    examination_details: { exam_status: "result_declared" },
    important_dates: [{ date_type: "result", date_format: "single", date: "2026-12-" + day }],
  }));
  assert.deepEqual(ids(rows, "result_declared"), [1,0]);
  assert.deepEqual(ids(rows, "admit_card_released"), []);
});
