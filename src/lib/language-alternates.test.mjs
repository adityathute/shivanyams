import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLanguageAlternates } from "./language-alternates.ts";

test("disabled indexing never generates language alternates or localized canonicals", () => {
  for (const locale of [null,"en","mr","hi"]) assert.deepEqual(buildLanguageAlternates("/jobs/example",locale,false,["en","mr","hi"]),{canonical:"/jobs/example"});
});
test("approved language set is reciprocal with stable English and x-default", () => {
  const languages = {en:"/jobs/example",mr:"/mr/jobs/example","x-default":"/jobs/example"};
  assert.deepEqual(buildLanguageAlternates("/jobs/example","en",true,["en","mr"]),{canonical:"/jobs/example",languages});
  assert.deepEqual(buildLanguageAlternates("/jobs/example","mr",true,["en","mr"]),{canonical:"/mr/jobs/example",languages});
});
test("unreviewed variants and single-language posts do not emit alternates", () => {
  assert.deepEqual(buildLanguageAlternates("/jobs/example","hi",true,["en","mr"]),{canonical:"/jobs/example"});
  assert.deepEqual(buildLanguageAlternates("/jobs/example","en",true,["en"]),{canonical:"/jobs/example"});
  assert.deepEqual(buildLanguageAlternates("/jobs/example","mr",true,["mr"]),{canonical:"/jobs/example"});
});
test("homepage uses unprefixed English and no trailing locale slash", () => {
  assert.deepEqual(buildLanguageAlternates("/","hi",true,["en","mr","hi"]),{canonical:"/hi",languages:{en:"/",mr:"/mr",hi:"/hi","x-default":"/"}});
});
test("invalid or query-bearing paths do not emit alternate URLs", () => {
  for (const path of ["//example.org","/jobs/example?x=1","/jobs/../admin"]) assert.deepEqual(buildLanguageAlternates(path,"mr",true,["en","mr"]),{canonical:path});
});
