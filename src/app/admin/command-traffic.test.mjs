import test from "node:test";
import assert from "node:assert/strict";
import { TRAFFIC_PERIODS, trafficChartMode, growthText, comparisonLabel, derivedTrafficGrowth, validTrafficReport } from "./command-traffic-types.ts";

test("approved traffic periods and chart types are stable", () => {
  assert.deepEqual(TRAFFIC_PERIODS.map(([value])=>value),["today","yesterday","7","30","90","180","365","all"]);
  assert.deepEqual(trafficChartMode("split"),{keys:["registered_views","anonymous_views"],stacked:true});
  assert.deepEqual(trafficChartMode("visitors"),{keys:["registered","anonymous"],stacked:true});
  assert.deepEqual(trafficChartMode("posts"),{keys:["post_views","post_visitors"],stacked:false});
  assert.deepEqual(trafficChartMode("traffic"),{keys:["views","visitors"],stacked:false});
  assert.deepEqual(trafficChartMode("views"),{keys:["views"],stacked:false});
});

test("growth labels distinguish comparison windows and missing baseline", () => {
  assert.equal(growthText(null),"—");
  assert.equal(growthText(0),"0%");
  assert.equal(growthText(12.5),"+12.5%");
  assert.equal(growthText(-10),"-10%");
  assert.match(comparisonLabel("today"),/same IST time/);
  assert.match(comparisonLabel("all"),/No previous/);
});

test("report validation rejects inconsistent resolved visitor or view counts", () => {
  const stamp="2026-12-28T08:30:00Z";
  const totals={views:10,visitors:5,registered:2,anonymous:3,registered_views:4,anonymous_views:6,post_views:5,post_visitors:3};
  const growth=Object.fromEntries(Object.keys(totals).map(k=>[k,null]));
  const row={...totals,start:null,end:stamp,previous:null,growth,views_per_visitor:2};
  const report={checked_at:stamp,period:"7",periods:Object.fromEntries(TRAFFIC_PERIODS.map(([p])=>[p,{...row}])),chart:{unit:"day",context:false,buckets:[{...totals,start:stamp,end:stamp,label:"28 Dec",highlight:false}]}};
  assert.equal(validTrafficReport(report,"7"),true);
  assert.equal(validTrafficReport(report,"30"),false);
  report.periods["7"].registered_views=11;
  assert.equal(validTrafficReport(report,"7"),false);
});

test("derived traffic growth compares unrounded ratios and handles missing baselines", () => {
  const row={views:429,visitors:150,registered:1,previous:{views:70,visitors:9,registered:2}};
  assert.equal(derivedTrafficGrowth(row,"ratio"),-63.2);
  assert.equal(derivedTrafficGrowth(row,"share"),-97);
  assert.equal(derivedTrafficGrowth({...row,registered:0},"share"),-100);
  assert.equal(derivedTrafficGrowth({...row,previous:{...row.previous,registered:0}},"share"),null);
  assert.equal(derivedTrafficGrowth({...row,visitors:0},"ratio"),null);
  assert.equal(derivedTrafficGrowth({...row,previous:{...row.previous,visitors:0}},"ratio"),null);
  assert.equal(derivedTrafficGrowth({...row,previous:null},"ratio"),null);
  assert.equal(derivedTrafficGrowth(undefined,"share"),null);
});
