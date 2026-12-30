/*
 * File Location: shivanyams/src/components/portal/utils/sidebar-smart-sort.test.mjs
 * Smart Sidebar V4 regression coverage.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(fileURLToPath(new URL("./sidebar-smart-sort.ts", import.meta.url)), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const exports = {};
vm.runInNewContext(js, {
  exports,
  require(name) {
    if (name === "./job-deadline") return {
      getJobApplicationDeadline: item => item.end_date || item.important_dates?.find(row => row.date_type === "application_end")?.date || "",
      isHomepagePostVisible: item => {
        if (item.type === "job" || item.type === "scheme" || item.type === "exam" || item.type === "examination") {
          if (item.type === "scheme" && item.scheme_details?.scheme_status === "closed") return false;
          const deadline = item.end_date || item.important_dates?.find(row => row.date_type === "application_end")?.date || "";
          return !deadline || deadline >= "2026-12-09";
        }
        if (item.type === "admit") return item.completed !== true;
        return true;
      },
    };
    if (name === "./latest-updates-sort") return {
      sortLatestUpdates: (items) => [...items].sort((a, b) => (a.end_date || "9999").localeCompare(b.end_date || "9999")),
    };
    throw new Error(name);
  },
});
const { selectSmartSidebarPosts } = exports;
const now = Date.parse("2026-12-09T06:00:00Z");
const post = (id, type = "job", end_date = "2026-12-12", extra = {}) => ({
  id: String(id), type, end_date, date: "2026-12-01", ...extra,
});

test("workflow minimum five, all same-day urgent up to ten", () => {
  for (const count of [0, 2, 5, 7, 10, 15]) {
    const posts = [
      ...Array.from({ length: count }, (_, i) => post("urgent" + i, "job", "2026-12-09")),
      ...Array.from({ length: 20 }, (_, i) => post("later" + i)),
    ];
    const selected = selectSmartSidebarPosts(posts, "jobs", now);
    assert.equal(selected.length, Math.min(10, Math.max(5, count)));
    assert.equal(selected.filter(p => p.end_date === "2026-12-09").length, Math.min(10, count));
  }
});
test("today results require declared link", () => {
  const posts = [
    post("declared", "result", "", { result_details: { result_date: "2026-12-09", result_url: "https://example.com" } }),
    post("not-declared", "result", "", { result_details: { result_date: "2026-12-09" } }),
    ...Array.from({ length: 5 }, (_, i) => post("other" + i, "result", "")),
  ];
  assert.equal(selectSmartSidebarPosts(posts, "results", now)[0].id, "declared");
  assert.equal(selectSmartSidebarPosts(posts, "results", now).length, 5);
});
test("popularity uses actual views and freshness, tools seven", () => {
  const posts = Array.from({ length: 12 }, (_, i) => post(i, "tool", "", { views_count: i * 100, published_at: "2026-11-01" }));
  assert.equal(selectSmartSidebarPosts(posts, "tools", now).length, 7);
  assert.equal(selectSmartSidebarPosts(posts, "tools", now)[0].id, "11");
  assert.equal(selectSmartSidebarPosts(posts, "guides", now).length, 5);
});


test("all sidebar categories exclude expired applications and completed admit cards", () => {
  const posts = [
    post("open-job", "job", "2026-12-12"),
    post("closed-job", "job", "2026-12-08"),
    post("open-scheme", "scheme", "2026-12-12"),
    post("closed-scheme", "scheme", "2026-12-12", { scheme_details: { scheme_status: "closed" } }),
    post("open-admit", "admit", ""),
    post("completed-admit", "admit", "", { completed: true }),
    post("guide", "guide", ""),
  ];
  for (const slug of ["jobs", "schemes", "exams", "admit-cards", "results", "guides", "tools"]) {
    const ids = selectSmartSidebarPosts(posts, slug, now).map(row => row.id);
    assert.equal(ids.includes("closed-job"), false, slug);
    assert.equal(ids.includes("closed-scheme"), false, slug);
    assert.equal(ids.includes("completed-admit"), false, slug);
    assert.equal(ids.includes("open-job"), true, slug);
    assert.equal(ids.includes("open-scheme"), true, slug);
    assert.equal(ids.includes("open-admit"), true, slug);
  }
});
