import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import vm from "node:vm";
const source = readFileSync(new URL("./rss.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const exports = {};
vm.runInNewContext(compiled, { exports, require(name) {
  if (name === "./seo") return { SITE_URL: "https://www.example.com" };
  if (name === "./video-availability") return { isPublicVideoAvailable: post => Boolean(post.video_details?.video_url) };
  if (name === "../features/category-access") return {};
  throw new Error(name);
}, Map, Set, Date, URL });
const jobs = exports.feedCategories[0];
const make = (slug, extra = {}) => ({ category: jobs, post: { slug, title_en: "A & B", summary_en: "<test>", published_at: "2026-12-01T00:00:00Z", ...extra } });
test("RSS escapes XML and uses canonical URLs", () => {
  const output = exports.renderFeed([make("test")], jobs, "en");
  assert.match(output, /A &amp; B/);
  assert.match(output, /&lt;test&gt;/);
  assert.match(output, /https:\/\/www.example.com\/jobs\/test/);
});
test("RSS limits and deduplicates items and excludes invalid dates", () => {
  const entries = Array.from({length: 60}, (_,i) => make("job-" + i));
  entries.push(make("job-0"), make("invalid", { published_at: "unknown" }));
  const output = exports.renderFeed(entries, undefined, "en");
  assert.equal((output.match(/<item>/g) || []).length, 50);
  assert.doesNotMatch(output, /jobs\/invalid/);
});
test("RSS language variants use translated title and English fallback", () => {
  const output = exports.renderFeed([make("test", { title_mr: "भरती" })], jobs, "mr");
  assert.match(output, /भरती/);
  assert.match(output, /&lt;test&gt;/);
  assert.match(output, /<language>mr<\/language>/);
  assert.match(output, /rss.xml\?lang=mr/);
});
test("RSS filters unavailable videos and sorts latest first", () => {
  const video = { category: exports.feedCategories[6], post: make("hidden").post };
  const output = exports.renderFeed([make("old"), video, make("new", { published_at: "2026-12-02T00:00:00Z" })], undefined, "en");
  assert.doesNotMatch(output, /videos\/hidden/);
  assert.ok(output.indexOf("jobs/new") < output.indexOf("jobs/old"));
});
