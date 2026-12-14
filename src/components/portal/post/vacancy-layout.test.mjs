// File Location: shivanyams/src/components/portal/post/vacancy-layout.test.mjs
// Cleanup Status: Clean. Job detail grouping regressions.
import test from "node:test";
import assert from "node:assert/strict";
import { vacancyGroups, splitRequirement, requirementsByPost } from "./vacancy-layout.ts";

const rows = [60,1,2,1,2,10,9,2,2,1,4,3,3,4,3,2,2,2,2,2,1,2].map((vacancies, index) => ({
  identity: index < 10 ? "Trainee" : "Manager", department: String(index),
  sourceNumber: String(index + 1), vacancies,
}));

test("two centered group numbers preserve all source indexes and subtotals", () => {
  assert.deepEqual(vacancyGroups(rows), [
    { start: 0, size: 10, number: "01", subtotal: 90 },
    { start: 10, size: 12, number: "02", subtotal: 30 },
  ]);
  assert.equal(rows[10].sourceNumber, "11");
});
test("unknown vacancy counts suppress subtotal, zero counts remain known", () => {
  const group = vacancies => vacancyGroups([rows[0], { ...rows[1], vacancies }])[0];
  assert.equal(group(null).subtotal, null);
  assert.equal(group(0).subtotal, 60);
});
test("keep original numbers for unrelated, repeated or missing departments", () => {
  for (const pair of [[rows[0], rows[10]], [rows[0], {...rows[1], department:"0"}], [rows[0], {...rows[1], department:""}]]) {
    assert.deepEqual(vacancyGroups(pair).map(g => g.number), pair.map(row => row.sourceNumber));
  }
});
test("common dates and notes are independent from differing ages and fees", () => {
  assert.equal(splitRequirement(rows.map(() => "1 Nov 2026")).common, "1 Nov 2026");
  assert.deepEqual(splitRequirement(["A", "B", "A"]).entries[0].indexes, [0, 2]);
  assert.equal(splitRequirement(["₹500", ""]).common, "");
  assert.deepEqual(splitRequirement(["—", ""]).entries, []);
});

test("assign only variable fields to the correct department cards", () => {
  const cards = requirementsByPost(3, [
    { key: "age", field: splitRequirement(["18–38", "18–30", "18–38"]) },
    { key: "date", field: splitRequirement(["Nov", "Nov", "Nov"]) },
    { key: "fee", field: splitRequirement(["", "₹0", ""]) },
    { key: "note", field: splitRequirement(["", "", "Special"]) },
  ]);
  assert.deepEqual(cards, [
    [{ key: "age", value: "18–38" }],
    [{ key: "age", value: "18–30" }, { key: "fee", value: "₹0" }],
    [{ key: "age", value: "18–38" }, { key: "note", value: "Special" }],
  ]);
});
