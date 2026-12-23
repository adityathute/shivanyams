import { test } from "node:test";
import assert from "node:assert/strict";
import { expandLocalizedSitemap } from "./localized-sitemap.ts";
const origin = "https://www.shivanyams.com";
const entries = [{url:origin+"/"},{url:origin+"/jobs/example",lastModified:new Date("2026-12-23")}];
test("disabled expansion preserves exact existing sitemap and does not consult approvals", () => {
  assert.equal(expandLocalizedSitemap(entries,origin,false,()=>{throw Error("must not consult approvals");}),entries);
});
test("only reviewed variants are added; English URLs and dates stay unchanged", () => {
  const result = expandLocalizedSitemap(entries,origin,true,path=>path==="/" ? ["en","mr","hi"] : ["en","mr"]);
  assert.deepEqual(result.map(row=>row.url),[origin+"/",origin+"/mr",origin+"/hi",origin+"/jobs/example",origin+"/mr/jobs/example"]);
  assert.equal(result[4].lastModified,entries[1].lastModified);
});
test("no English approval means no localized expansion", () => {
  assert.deepEqual(expandLocalizedSitemap(entries,origin,true,()=>["mr"]),entries);
});
test("external, private and already localized entries are not expanded", () => {
  const input = ["https://example.org/jobs",origin+"/admin",origin+"/staff",origin+"/api/jobs",origin+"/mr/jobs",origin+"/jobs?x=1"].map(url=>({url}));
  assert.deepEqual(expandLocalizedSitemap(input,origin,true,()=>["en","mr","hi"]),input);
});
test("expansion does not duplicate existing localized URLs", () => {
  const input=[{url:origin+"/jobs"},{url:origin+"/mr/jobs"}];
  assert.deepEqual(expandLocalizedSitemap(input,origin,true,()=>["en","mr"]),input);
});
