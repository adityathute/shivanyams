import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import vm from "node:vm";

const source = readFileSync(new URL("../app/robots.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
function robots(training) {
  const exports = {};
  vm.runInNewContext(compiled, {
    exports,
    require(name) {
      assert.equal(name, "../lib/seo");
      return { SITE_URL: "https://www.shivanyams.com" };
    },
    process: { env: { AI_TRAINING_CRAWL: training } },
  });
  return JSON.parse(JSON.stringify(exports.default()));
}

test("robots retains sitemap and public crawler access without Host", () => {
  const policy = robots();
  assert.equal(policy.sitemap, "https://www.shivanyams.com/sitemap.xml");
  assert.equal(Object.hasOwn(policy, "host"), false);
  assert.deepEqual(policy.rules[0], {
    userAgent: ["Googlebot", "Bingbot", "OAI-SearchBot", "PerplexityBot"],
    allow: "/",
  });
  assert.deepEqual(policy.rules[2], { userAgent: "*", allow: "/" });
});

test("GPTBot training opt-out does not block public search crawlers", () => {
  assert.deepEqual(robots("deny").rules[1], { userAgent: "GPTBot", disallow: "/" });
  assert.deepEqual(robots().rules[1], { userAgent: "GPTBot", allow: "/" });
  assert.deepEqual(robots("deny").rules[0], robots().rules[0]);
});
