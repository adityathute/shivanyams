// File Location: shivanyams/src/components/portal/post/vacancy-layout.test.mjs
// Cleanup Status: Clean. Job detail grouping regressions.
import test from "node:test";
import assert from "node:assert/strict";
import { compactPostNumbers, qualificationLayout, vacancyGroups, splitRequirement, requirementsByPost } from "./vacancy-layout.ts";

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

const education = rows.map((row, i) => ({
  ...row, educationItems: [String(i)],
  details: [{ key: "age", value: i < 10 ? "21–28" : "24–30" }],
}));
const layout = records => qualificationLayout(records, vacancyGroups(records));

test("grouped vacancy table retains individual qualification and department targets", () => {
  const result = layout(education);
  assert.equal(result.cards.length, 22);
  assert.equal(result.groupTargets.get(10), "portal-education-post-10");
  assert.equal(result.targets.get(11), "portal-education-post-11");
  assert.equal(result.cards[0].details[0].value, "21–28");
  assert.equal(result.cards[10].details[0].value, "24–30");
  assert.deepEqual(vacancyGroups(education).map(group => group.subtotal), [90, 30]);
});

test("partial requirements stay inside each card, including repeated ages and notes", () => {
  const records = education.slice(0, 14).map((row, i) => ({
    ...row, identity: String(i), department: "",
    details: [{ key: "age", value: i === 10 ? "30" : i === 11 ? "28" : "38" },
      { key: "note", value: i === 10 ? "Different note" : "Reserved relaxation" }],
  }));
  const result = layout(records);
  assert.equal(result.cards.length, 14);
  assert.deepEqual(result.cards.map(card => card.index), records.map((_, i) => i));
  assert.equal(result.cards[0].details[0].value, "38");
  assert.equal(result.cards[10].details[0].value, "30");
  assert.equal(result.cards[11].details[0].value, "28");
  assert.equal(result.cards[13].details[1].value, "Reserved relaxation");
});

test("identical education still retains separate post cards and jump targets", () => {
  const records = education.slice(0, 4).map((row, i) => ({
    ...row, department: "", identity: String(i), educationItems: ["SSC"],
  }));
  const result = layout(records);
  assert.equal(result.cards.length, 4);
  assert.notEqual(result.targets.get(3), result.targets.get(0));
});

test("common fields stay outside cards; blank rows are omitted and text-only details remain", () => {
  const fields = [
    { key: "age", field: splitRequirement(["38", "38", "38"]) },
    { key: "note", field: splitRequirement(["", "Text-only eligibility", ""]) },
  ];
  const details = requirementsByPost(3, fields);
  const records = education.slice(0, 3).map((row, index) => ({
    ...row, educationItems: [], details: details[index],
  }));
  const result = layout(records);
  assert.equal(result.cards.length, 1);
  assert.deepEqual(result.cards[0].details, [{ key: "note", value: "Text-only eligibility" }]);
  assert.equal(result.groupTargets.get(0), "portal-education-post-1");
  assert.equal(result.targets.has(0), false);
});

test("compact post number formatting remains available", () => {
  assert.equal(compactPostNumbers(["01", "02", "03", "05", "06"]), "01–03, 05 & 06");
});
