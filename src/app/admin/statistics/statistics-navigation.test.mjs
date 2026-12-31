import test from "node:test";
import assert from "node:assert/strict";
import { statisticsGridRows } from "./statistics-grid-layout.ts";
import { RECORD_METRICS, STATISTICS_SECTIONS, isRecordKey, parsePeriod, parseSection, recordHref, statisticsHref, statisticsExplorerHref, parseExplorerSource, commandMetricLinks, parseAuditPriority, auditPriorityHref } from "./statistics-navigation.ts";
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

test("wide metric grids avoid orphan cards and fill balanced rows", () => {
  assert.deepEqual(statisticsGridRows(9,1600,12),[9]);
  assert.deepEqual(statisticsGridRows(18,1600,12),[9,9]);
  assert.deepEqual(statisticsGridRows(14,1600,12),[7,7]);
  assert.deepEqual(statisticsGridRows(5,900,12),[5]);
  assert.deepEqual(statisticsGridRows(2,1200,12),[2]);
  assert.deepEqual(statisticsGridRows(1,1200,12),[1]);
});
test("balance rows across smaller desktops without sacrificing readable widths", () => {
  for (const width of [601,768,900,1024,1200,1366,1600,1750]) {
    for (let count=1; count<=30; count++) {
      const rows=statisticsGridRows(count,width,12);
      assert.equal(rows.reduce((sum,n)=>sum+n,0),count);
      assert.ok(Math.max(...rows)-Math.min(...rows)<=1);
      for (const n of rows) assert.ok((width-12*(n-1))/n>=150);
    }
  }
});
test("mobile preserves two readable columns and fills the last single card", () => {
  assert.deepEqual(statisticsGridRows(5,350,8),[2,2,1]);
  assert.deepEqual(statisticsGridRows(3,260,8),[1,1,1]);
  assert.deepEqual(statisticsGridRows(0,350,8),[]);
});

test("statistics progress distinguishes manual actions from background sync", async () => {
  const {statisticsRequestIsForeground: foreground} = await import("./statistics-refresh.ts");
  const initial = {period:"30",refreshKey:0,intent:{sequence:0,foreground:true}};
  assert.equal(foreground(null,initial),true);
  const initialStarted={...initial,foreground:true};
  assert.equal(foreground(initialStarted,initial),true,"effect replay");
  const background={...initial,intent:{sequence:1,foreground:false}};
  assert.equal(foreground(initialStarted,background),false);
  const backgroundStarted={...background,foreground:false};
  assert.equal(foreground(backgroundStarted,background),false,"background effect replay");
  const period={...background,period:"7"};
  assert.equal(foreground(backgroundStarted,period),true,"cached or uncached period change");
  assert.equal(foreground({...period,foreground:true},period),true,"period effect replay");
  const manual={...period,intent:{sequence:2,foreground:true}};
  assert.equal(foreground({...period,foreground:true},manual),true,"refresh or retry");
  const external={...background,refreshKey:1};
  assert.equal(foreground(backgroundStarted,external),true,"explicit refresh key");
});


test("calendar day filters preserve the selected cutoff", () => {
  for (const period of ["today", "yesterday"]) {
    assert.equal(parsePeriod(period), period);
    const url = new URL(recordHref("website_views", period, "2026-12-22T18:30:00Z"), "https://example.com");
    assert.equal(url.searchParams.get("period"), period);
    assert.equal(url.searchParams.get("as_of"), "2026-12-22T18:30:00Z");
  }
});

 test("question drilldown preserves only supported answer status", () => {
  for (const answered of ["yes","no"]) {
    const url = new URL(recordHref("questions","today","2026-12-20T06:30:00Z",undefined,{answered}),"https://example.invalid");
    assert.deepEqual(readNestedScope("questions",url.searchParams),{answered});
    assert.deepEqual(readNestedScope("likes",url.searchParams),{});
  }
  assert.deepEqual(readNestedScope("questions",new URLSearchParams({answered:"invalid"})),{});
});


test("command center opens the exact analytics explorer source and period", () => {
  const stamp = "2026-12-28T12:54:00+05:30";
  for (const source of ["website", "visitors", "post"]) {
    const url = new URL(statisticsExplorerHref(source, "today", stamp), "https://example.invalid");
    assert.equal(url.pathname, "/admin/statistics");
    assert.equal(parseSection(url.searchParams.get("section")), "explorer");
    assert.equal(parsePeriod(url.searchParams.get("period")), "today");
    assert.equal(url.searchParams.get("source"), source);
    assert.equal(url.searchParams.get("as_of"), stamp);
  }
  assert.equal(new URL(statisticsExplorerHref("website", "7"), "https://example.invalid").searchParams.has("as_of"), false);
});


test("command metric drilldowns preserve scope and distinguish current snapshots", () => {
  const stamp = "2026-12-28T00:02:00+05:30";
  const links = commandMetricLinks(stamp);
  const url = href => new URL(href, "https://example.invalid");
  assert.equal(url(links.yesterdayViews).pathname, "/admin/statistics");
  assert.equal(url(links.yesterdayViews).searchParams.get("source"), "website");
  assert.equal(url(links.yesterdayViews).searchParams.get("period"), "yesterday");
  assert.equal(url(links.yesterdayVisitors).searchParams.get("source"), "visitors");
  assert.equal(url(links.yesterdayVisitors).searchParams.get("period"), "yesterday");
  assert.equal(url(links.postViews).searchParams.get("period"), "today");
  assert.equal(url(links.activeVisitors).searchParams.get("period"), "24h");
  assert.equal(url(links.activeVisitors).searchParams.get("visitor_scope"), "active");
  assert.equal(url(links.activeVisitors).searchParams.get("as_of"), stamp);
  assert.equal(url(links.weekViews).searchParams.get("source"), "website");
  assert.equal(url(links.weekVisitors).searchParams.get("source"), "visitors");
  assert.equal(url(links.weekVisitors).searchParams.get("period"), "7");
  assert.equal(url(links.accounts).searchParams.has("as_of"), false);
  assert.equal(url(links.subscribers).searchParams.get("period"), "all");
  assert.equal(url(links.indexing).hash, "#google-page-indexing");
  assert.equal(url(links.search).hash, "#google-search-performance");
  for (const metric of ["drafts", "pending", "edited", "published"]) {
    assert.equal(url(links[metric]).pathname, "/admin/inventory/" + metric);
    assert.equal(url(links[metric]).search, "");
  }
});
test("audit drilldowns accept only saved audit priority values", () => {
  for (const priority of ["High", "Review", "No flags"]) assert.equal(parseAuditPriority(new URL(auditPriorityHref(priority), "https://example.invalid").searchParams.get("priority")), priority);
  assert.equal(parseAuditPriority("invalid"), "");
  assert.equal(parseAuditPriority(null), "");
});


test("explorer reporting date and source remain stable in admin links", () => {
  for (const period of ["today","yesterday","7","30"]) {
    for (const source of ["website","visitors","post","network","sources","classified","audience","behaviour","post_engagement","usage","workspace"]) {
      const link = new URL(statisticsExplorerHref(source,period,"2026-12-28T13:22:00+05:30"),"https://example.invalid");
      assert.equal(parseExplorerSource(link.searchParams.get("source")),source);
      assert.equal(parsePeriod(link.searchParams.get("period")),period);
    }
  }
  assert.equal(parseExplorerSource("bad"),"website");
});


test("traffic intelligence links retain 90-day period and resolved view scopes", () => {
  assert.equal(parsePeriod("90"), "90");
  const stamp = "2026-12-28T08:00:00Z";
  for (const scope of ["registered", "anonymous"]) {
    const link = new URL(recordHref("website_views", "90", stamp, scope), "https://example.invalid");
    assert.equal(link.searchParams.get("visitor_scope"), scope);
    assert.equal(link.searchParams.get("period"), "90");
    assert.equal(link.searchParams.get("as_of"), stamp);
  }
});
