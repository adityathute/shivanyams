import assert from "node:assert/strict";
import { test } from "node:test";
import { postExportFilename } from "./post-export-filename";
const date = new Date("2026-12-23T10:17:05.123Z");
test("single post filenames contain category, slug and unique timestamp", () => {
  const options = { categories: ["jobs"], count: 1, slug: "My Job / notice", extension: "json" as const };
  const first = postExportFilename(options, date);
  assert.match(first, /^shivanyams-jobs-1-post-my-job-notice-20261223-101705123Z-[a-z0-9]+\.json$/);
  assert.notEqual(first, postExportFilename(options, date));
});
test("bulk filenames include actual count, category and effective scope/status", () => {
  assert.match(postExportFilename({ categories: ["jobs","jobs"], count: 42, scope: "all", status: "published", extension: "zip" }, date), /^shivanyams-jobs-42-posts-all-published-/);
  assert.match(postExportFilename({ categories: ["jobs","guides"], count: 203, extension: "csv" }, date), /^shivanyams-all-categories-203-posts-/);
});
