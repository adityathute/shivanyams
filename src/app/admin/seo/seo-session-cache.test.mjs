import test from "node:test";
import assert from "node:assert/strict";
import { hasVisitedSeo, markSeoVisited, readSeoMetricsCache, saveSeoMetricsCache, clearSeoMetricsCache } from "./seo-session-cache.ts";

const values = new Map();
Object.defineProperty(globalThis, "sessionStorage", { configurable:true, value:{
  getItem:key=>values.get(key)??null,
  setItem:(key,value)=>values.set(key,value),
  removeItem:key=>values.delete(key),
}});

test("warm SEO cache is scoped, bounded, and clearable", () => {
  const saved={data:{crux:{report:null}},coverage:{report:null}};
  assert.equal(readSeoMetricsCache("account-a",100),null);
  saveSeoMetricsCache("account-a",saved,100);
  assert.deepEqual(readSeoMetricsCache("account-a",101),saved);
  assert.equal(readSeoMetricsCache("account-b",101),null);
  assert.equal(readSeoMetricsCache("account-a",99),null);
  assert.equal(readSeoMetricsCache("account-a",100+30*60*1000),null);
  clearSeoMetricsCache();
  assert.equal(readSeoMetricsCache("account-a",101),null);
});

test("corrupt and disabled browser storage do not break rendering", () => {
  values.set("shivanyams:seo-metrics:v1","{");
  assert.equal(readSeoMetricsCache("account-a"),null);
  const original=globalThis.sessionStorage;
  Object.defineProperty(globalThis,"sessionStorage",{configurable:true,get(){throw Error("disabled");}});
  try {
    assert.equal(readSeoMetricsCache("account-a"),null);
    assert.doesNotThrow(()=>saveSeoMetricsCache("account-a",{}));
    assert.doesNotThrow(clearSeoMetricsCache);
  } finally { Object.defineProperty(globalThis,"sessionStorage",{configurable:true,value:original}); }
});

test("first visit marker is non-sensitive and repeat visits are recognized", () => {
  assert.equal(hasVisitedSeo(),false);
  markSeoVisited();
  assert.equal(hasVisitedSeo(),true);
  assert.equal(values.get("shivanyams:seo-visited:v1"),"1");
});
