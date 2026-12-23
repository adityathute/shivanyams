import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import vm from "node:vm";
import { isPublicVideoAvailable } from "./video-availability.ts";
import { createRevisionSnapshotCache, mapWithConcurrency } from "./portal-refresh.ts";

const site = "https://www.shivanyams.com";
const api = "http://api:8000/api/v1/portal";
const kinds = ["jobs", "schemes", "exams", "admitCards", "results", "guides", "videos", "tools"];
const compiled = ts.transpileModule(readFileSync(new URL("../app/sitemap.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function loadSitemap(respond, active = ["jobs", "videos"]) {
  const exports = {};
  const calls = [];
  vm.runInNewContext(compiled, {
    exports, URL, AbortSignal, console: { warn() {} },
    process: { env: { NODE_ENV: "production" } },
    require(name) {
      if (name === "../lib/video-availability") return { isPublicVideoAvailable };
      if (name === "../lib/portal-refresh") return { createRevisionSnapshotCache, mapWithConcurrency };
      if (name === "../lib/seo") return { SITE_URL: site, getServerPortalApiBase: () => api };
      if (name === "../features/category-access") return {
        getPortalFeatureConfig: () => Object.fromEntries(kinds.map(key => [key, active.includes(key)])),
      };
      throw new Error("Unexpected import " + name);
    },
    async fetch(url, options) {
      calls.push(url);
      assert.equal(options.credentials, "omit");
      assert.equal(new URL(url).origin, new URL(api).origin);
      return { ok: true, json: async () => respond(new URL(url)) };
    },
  });
  return { run: () => exports.default(), calls };
}

test("all public pages, canonical URL deduplication, pagination and video visibility", async () => {
  const { run, calls } = loadSitemap(url => {
    if (url.pathname.endsWith("/videos/")) return [
      { slug: "unplayable" }, { slug: "tutorial", video_details: { video_url: "https://example.com/watch" } },
    ];
    if (url.search) return { results: [{ slug: "first" }, { slug: "second", updated_at: "bad", published_at: "2026-01-02" }, { slug: "मराठी" }, { slug: ".." }, { slug: "bad/path" }], next: null };
    return { results: [{ slug: "first" }], next: "https://api.shivanyams.com/api/v1/portal/content/jobs/?page=2" };
  });
  const entries = await run();
  const urls = entries.map(row => row.url);
  for (const expected of ["/", "/contact", "/privacy", "/updates", "/jobs", "/jobs/first", "/jobs/second", "/jobs/" + encodeURIComponent("मराठी"), "/videos", "/videos/tutorial"]) {
    assert.ok(urls.includes(site + expected), expected);
  }
  for (const excluded of ["/admin", "/tags", "/saved", "/search", "/ledger", "/unsubscribe", "/tools", "/videos/unplayable", "/jobs/..", "/jobs/bad%2Fpath"]) {
    assert.ok(!urls.includes(site + excluded), excluded);
  }
  assert.equal(new Set(urls).size, urls.length);
  assert.ok(calls.includes(api + "/content/jobs/?page=2"));
  assert.equal(entries.find(row => row.url === site + "/jobs/second").lastModified.toISOString(), "2026-01-02T00:00:00.000Z");
});

test("production sitemap fails rather than publishing partial pages after pagination errors", async () => {
  for (const next of ["?page=1", "/api/v1/portal/content/tools/?page=2", "file:///tmp/x", 123]) {
    const { run } = loadSitemap(() => ({ results: [{ slug: "first" }], next }), ["jobs"]);
    await assert.rejects(run(), /sitemap generation failed/);
  }
  await assert.rejects(loadSitemap(() => ({ results: [null] }), ["jobs"]).run(), /sitemap generation failed/);
  await assert.rejects(loadSitemap(() => { throw new Error("API unavailable"); }, ["jobs"]).run(), /sitemap generation failed/);
});

test("sitemap supports empty categories and does not invent post dates", async () => {
  const { run } = loadSitemap(() => [{ slug: "no-date", updated_at: "invalid" }], ["jobs"]);
  const row = (await run()).find(entry => entry.url.endsWith("/no-date"));
  assert.ok(row);
  assert.equal(Object.hasOwn(row, "lastModified"), false);
});

test("production sitemap coalesces concurrent reads and caches complete results", async () => {
  const { run, calls } = loadSitemap(() => [{ slug: "first" }], ["jobs"]);
  const [first, second] = await Promise.all([run(), run()]);
  assert.deepEqual(first, second);
  assert.ok(first.some(row => row.url === site + "/jobs/first"));
  assert.equal(calls.length, 1);
  assert.deepEqual(await run(), first);
  assert.equal(calls.length, 1);
});

test("failed sitemap generation is retried rather than cached", async () => {
  let fail = true;
  const { run, calls } = loadSitemap(() => {
    if (fail) throw new Error("API unavailable");
    return [{ slug: "recovered" }];
  }, ["jobs"]);
  await assert.rejects(run(), /sitemap generation failed/);
  fail = false;
  const entries = await run();
  assert.ok(entries.some(row => row.url === site + "/jobs/recovered"));
  assert.equal(calls.length, 2);
});

test("intentional noindex policies remain for private and utility routes", () => {
  for (const path of ["admin", "ledger", "saved", "search", "tags", "jobs/related", "unsubscribe"]) {
    const source = readFileSync(new URL("../app/" + path + "/layout.tsx", import.meta.url), "utf8");
    assert.match(source, /robots:\s*\{\s*index:\s*false/, path);
  }
});

test("tag directory, tag detail and search explicitly override Googlebot indexing", () => {
  for (const path of ["tags/layout.tsx", "tags/page.tsx", "tags/[slug]/page.tsx", "search/page.tsx"]) {
    const source = readFileSync(new URL("../app/" + path, import.meta.url), "utf8");
    assert.match(source, /robots:\s*\{\s*index:\s*false,\s*follow:\s*true,\s*googleBot:\s*\{\s*index:\s*false,\s*follow:\s*true\s*\}/, path);
  }
});
