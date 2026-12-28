import assert from "node:assert/strict";
import { test } from "node:test";
import { nextAuditSort, auditSortDirection, sortAuditRows, type AuditSortField } from "./content-audit-sort.ts";
const rows=[
  {id:1,priority:"Review",repeated_passages:0,tag_count:3},
  {id:2,priority:"High",repeated_passages:8,tag_count:1},
  {id:3,priority:"No flags",repeated_passages:2,tag_count:9},
  {id:4,priority:"Review",repeated_passages:8,tag_count:0},
];
test("all audit fields cycle descending, ascending, original",()=>{
  for(const field of ["priority","repeated","tags"] as const){
    const first=nextAuditSort(null,field),second=nextAuditSort(first,field);
    assert.equal(auditSortDirection(first,field),"descending");
    assert.equal(auditSortDirection(second,field),"ascending");
    assert.equal(nextAuditSort(second,field),null);
  }
});
test("sorts complete catalogue with stable ties, numeric zero and unmodified report",()=>{
  const cases: [AuditSortField,number[],number[]][]=[
    ["priority",[2,1,4,3],[3,1,4,2]],
    ["repeated",[2,4,3,1],[1,3,2,4]],
    ["tags",[3,1,2,4],[4,2,1,3]],
  ];
  for(const [field,descending,ascending] of cases){
    assert.deepEqual(sortAuditRows(rows,{field,direction:"descending"}).map(row=>row.id),descending);
    assert.deepEqual(sortAuditRows(rows,{field,direction:"ascending"}).map(row=>row.id),ascending);
  }
  assert.equal(sortAuditRows(rows,null),rows);
  assert.deepEqual(rows.map(row=>row.id),[1,2,3,4]);
  assert.deepEqual(nextAuditSort({field:"tags",direction:"ascending"},"priority"),{field:"priority",direction:"descending"});
});
