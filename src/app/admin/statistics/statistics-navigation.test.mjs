import test from "node:test";
import assert from "node:assert/strict";
import { RECORD_METRICS, STATISTICS_SECTIONS, isRecordKey, parsePeriod, parseSection, recordHref, statisticsHref } from "./statistics-navigation.ts";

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
