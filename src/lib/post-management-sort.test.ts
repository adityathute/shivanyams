import assert from "node:assert/strict";
import {test} from "node:test";
import {nextPostSort,postSortDirection,comparePostMetric} from "./post-management-sort.ts";
test("each header cycles through both directions and default",()=>{
  for(const [field,first,second] of [["views","views","views_asc"],["seo","seo_asc","seo_desc"],["audit","audit_asc","audit_desc"]] as const){
    assert.equal(nextPostSort("updated",field),first);
    assert.equal(nextPostSort(first,field),second);
    assert.equal(nextPostSort(second,field),"updated");
    assert.equal(postSortDirection(first,field),field==="views"?"descending":"ascending");
    assert.equal(postSortDirection(second,field),field==="views"?"ascending":"descending");
    assert.equal(postSortDirection("updated",field),"none");
  }
});
test("numeric order retains zero and puts missing scores last in both directions before pagination",()=>{
  const rows=[{id:1,score:null},{id:2,score:100},{id:3,score:0},{id:4,score:59},{id:5,score:undefined},{id:6,score:95}];
  for(const [desc,expected] of [[false,[3,4,6,2,1,5]],[true,[2,6,4,3,1,5]]] as const){
    const ordered=[...rows].sort((a,b)=>comparePostMetric(a.score,b.score,desc)||a.id-b.id);
    assert.deepEqual(ordered.map(row=>row.id),expected);
    assert.deepEqual(ordered.slice(0,2).map(row=>row.id),expected.slice(0,2));
  }
});
