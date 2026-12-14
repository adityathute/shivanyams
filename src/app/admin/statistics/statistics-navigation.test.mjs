import test from "node:test";
import assert from "node:assert/strict";
import { RECORD_METRICS, STATISTICS_SECTIONS, isRecordKey, parsePeriod, parseSection, recordHref, statisticsHref } from "./statistics-navigation.ts";
import { RECORD_COLUMNS, RECORD_FILTERS, readNestedScope, rowPostId, sortOptions } from "./statistics-record-config.ts";

test("all 18 metric routes plus the separate Auth directory are unique", () => {
  assert.equal(RECORD_METRICS.length, 18);
  assert.equal(new Set(RECORD_METRICS.map(([key]) => key)).size, 18);
  for (const [metric] of RECORD_METRICS) assert.ok(isRecordKey(metric));
  assert.ok(isRecordKey("auth-accounts"));
  assert.equal(isRecordKey("unknown"), false);
});

test("section and period are stable in deep links", () => {
  for (const section of STATISTICS_SECTIONS) {
    const url = new URL(statisticsHref(section.value, "7"), "https://example.invalid");
    assert.equal(parseSection(url.searchParams.get("section")), section.value);
    assert.equal(parsePeriod(url.searchParams.get("period")), "7");
  }
  assert.equal(parsePeriod("invalid"), "30");
  assert.equal(parseSection("invalid"), "overview");
});

test("record navigation preserves the exact displayed cutoff", () => {
  const stamp = "2026-12-14T12:00:00+05:30";
  const url = new URL(recordHref("website_visitors", "24h", stamp), "https://example.invalid");
  assert.equal(url.pathname, "/admin/statistics/records/website_visitors");
  assert.equal(url.searchParams.get("period"), "24h");
  assert.equal(url.searchParams.get("as_of"), stamp);
  const auth = new URL(recordHref("auth-accounts", "24h", stamp), "https://example.invalid");
  assert.equal(auth.searchParams.has("as_of"), false);
});

test("anonymous and recent visitor cards preserve their exact scopes", () => {
  for (const scope of ["anonymous", "active"]) {
    const url = new URL(recordHref("website_visitors", "7", "2026-12-14T12:00:00Z", scope), "https://example.invalid");
    assert.equal(url.searchParams.get("visitor_scope"), scope);
    assert.equal(url.searchParams.get("period"), "7");
  }
});

test("nested record links preserve scope and exact cutoff", () => {
  const stamp = "2026-12-14T12:00:00+05:30";
  const url = new URL(recordHref("website_views","30",stamp,"active",{visitor_id:"anon-client:abc",path:"/jobs"}),"https://example.invalid");
  assert.equal(url.searchParams.get("as_of"),stamp);
  assert.equal(url.searchParams.get("visitor_scope"),"active");
  assert.equal(url.searchParams.get("visitor_id"),"anon-client:abc");
  assert.equal(url.searchParams.get("path"),"/jobs");
  const tag = new URL(recordHref("tags","30",stamp,undefined,{tag:"Maharashtra Jobs"}),"https://example.invalid");
  assert.equal(tag.searchParams.get("tag"),"Maharashtra Jobs");
});

test("all primary record pages have dedicated table, filter and ordering definitions", () => {
  for (const [key] of RECORD_METRICS) {
    assert.ok(RECORD_COLUMNS[key].length > 0);
    assert.ok(Array.isArray(RECORD_FILTERS[key]));
    assert.ok(sortOptions(key).length >= 2);
  }
  assert.equal(sortOptions("tags")[0].value,"count_desc");
  assert.equal(sortOptions("tags","Jobs")[0].value,"newest");
});
test("nested filters are validated and post IDs remain correct", () => {
  assert.deepEqual(readNestedScope("website_views",new URLSearchParams({visitor_id:"anon-client:abc",path:"/jobs",post_id:"2",tag:"Jobs"})),{visitor_id:"anon-client:abc",path:"/jobs"});
  assert.deepEqual(readNestedScope("replies",new URLSearchParams({post_id:"42",comment_id:"8",visitor_id:"x"})),{post_id:"42",comment_id:"8"});
  assert.deepEqual(readNestedScope("tags",new URLSearchParams({tag:"Jobs",comment_id:"8"})),{tag:"Jobs"});
  assert.equal(rowPostId("reports",{comment__post_id:42},{}),"42");
  assert.equal(rowPostId("tags",{id:42},{tag:"Jobs"}),"42");
  assert.equal(rowPostId("likes",{id:42},{}),undefined);
});

test("registration drilldown preserves its selected cutoff", () => {
  const stamp = "2026-12-14T12:00:00Z";
  assert.ok(isRecordKey("auth-registrations"));
  const url = new URL(recordHref("auth-registrations","7",stamp),"https://example.invalid");
  assert.equal(url.searchParams.get("as_of"),stamp);
  assert.equal(url.searchParams.get("period"),"7");
  assert.ok(RECORD_COLUMNS["auth-registrations"].length > 0);
});
