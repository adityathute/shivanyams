import {test} from "node:test";
import assert from "node:assert/strict";
import {managementPageRange,managementNavState} from "./management-pagination-state.ts";
test("local rows use accurate ranges at first, middle, last and empty pages",()=>{
  assert.deepEqual(managementPageRange(636,15,1),{pages:43,page:1,start:0,end:15,first:1});
  assert.deepEqual(managementPageRange(636,15,2),{pages:43,page:2,start:15,end:30,first:16});
  assert.deepEqual(managementPageRange(636,15,43),{pages:43,page:43,start:630,end:636,first:631});
  assert.deepEqual(managementPageRange(0,15,7),{pages:1,page:1,start:0,end:0,first:0});
});
test("filter shrink clamps the active page and changed page size remains valid",()=>{
  assert.equal(managementPageRange(16,15,43).page,2);
  assert.equal(managementPageRange(636,100,1).pages,7);
  assert.equal(managementPageRange(636,30,1).end,30);
  assert.equal(managementPageRange(636,50,1).end,50);
});
test("first/last, unknown totals and loading disable the correct controls",()=>{
  assert.deepEqual(managementNavState(1,43),{atFirst:true,atLast:false,canJumpLast:true});
  assert.deepEqual(managementNavState(43,43),{atFirst:false,atLast:true,canJumpLast:false});
  assert.deepEqual(managementNavState(2,undefined,false,true,true),{atFirst:false,atLast:false,canJumpLast:false});
  assert.deepEqual(managementNavState(2,undefined,false,true,false),{atFirst:false,atLast:true,canJumpLast:false});
  assert.deepEqual(managementNavState(1,1,true),{atFirst:true,atLast:true,canJumpLast:false});
});
