import test from "node:test";
import assert from "node:assert/strict";
import {activeDelta,scrollDepth,playedPercent,isActivityPath,addObservedPlayback,observedPlaybackPercent} from "./activity-math.ts";

test("foreground time stops after inactivity and ignores hidden time",()=>{
  assert.equal(activeDelta(0,10000,0,true),10000);
  assert.equal(activeDelta(25000,45000,0,true),5000);
  assert.equal(activeDelta(40000,45000,0,true),0);
  assert.equal(activeDelta(0,10000,0,false),0);
});
test("scroll and video progress are bounded, with no data for unavailable dimensions",()=>{
  assert.equal(scrollDepth(50,200,100),50);
  assert.equal(scrollDepth(200,200,100),100);
  assert.equal(scrollDepth(0,100,100),null);
  const ranges = {length:2,start:i=>[0,50][i],end:i=>[10,70][i]};
  assert.equal(playedPercent(100,ranges),30);
  assert.equal(playedPercent(Infinity,ranges),null);
});
test("private routes and query strings never qualify",()=>{
  assert.equal(isActivityPath("/guides/example"),true);
  assert.equal(isActivityPath("/admin/statistics"),false);
  assert.equal(isActivityPath("/api/private"),false);
  assert.equal(isActivityPath("/jobs?q=secret"),false);
});

test("embedded player coverage ignores seeks and repeated intervals",()=>{
  let ranges=addObservedPlayback([],0,1,1,1);
  ranges=addObservedPlayback(ranges,1,2,1,1);
  ranges=addObservedPlayback(ranges,2,80,1,1);
  ranges=addObservedPlayback(ranges,80,81,1,1);
  ranges=addObservedPlayback(ranges,0,1,1,1);
  ranges=addObservedPlayback(ranges,81,90,9,1);
  assert.deepEqual(ranges,[[0,2],[80,81]]);
  assert.equal(observedPlaybackPercent(100,ranges),3);
  assert.equal(observedPlaybackPercent(0,ranges),null);
});
