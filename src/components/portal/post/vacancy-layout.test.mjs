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
  ...row, postName: row.identity, educationIdentity: String(i), educationItems: [String(i)],
  details: [{ key: "age", value: i < 10 ? "21–28" : "24–30" }],
}));
const layout = (records, designation = "") => qualificationLayout(records, vacancyGroups(records), designation);

test("one age per title with independent post and department targets", () => {
  const result = layout(education);
  assert.deepEqual(result.cards.map(card => [card.total, card.blocks.length, card.common[0].value]),
    [[90, 10, "21–28"], [30, 12, "24–30"]]);
  assert.equal(result.groupTargets.get(10), "portal-education-group-10");
  assert.equal(result.targets.get(11), "portal-education-post-11");
  assert.ok(result.cards.every(card => card.blocks.every(block => !block.details.length)));
});

test("partial requirements preserve exceptions and post number gaps", () => {
  const records = education.slice(0, 14).map((row, i) => ({
    ...row, identity: String(i), department: "",
    details: [{ key: "age", value: i === 10 ? "30" : i === 11 ? "28" : "38" }],
  }));
  const result = layout(records);
  assert.equal(result.summaries.length, 1);
  assert.equal(compactPostNumbers(result.summaries[0].indexes.map(i => String(i + 1).padStart(2,"0"))), "01–10, 13 & 14");
  assert.equal(result.cards[10].blocks[0].details[0].value, "30");
  assert.equal(result.cards[11].blocks[0].details[0].value, "28");
});

test("shared qualification links merge only exact records, keeping reference text separate", () => {
  const records = education.slice(0, 4).map((row, i) => ({
    ...row, department: "", identity: String(i), educationItems: ["SSC"], educationIdentity: "SSC",
  }));
  const result = layout(records);
  assert.equal(result.cards.length, 1);
  assert.equal(result.targets.get(3), result.targets.get(0));
  assert.equal(layout(records.map(row => ({...row, educationIdentity:"See section 2.4", educationItems:["See section 2.4"]}))).cards.length, 4);
  assert.equal(layout(records.map((row,i) => i === 3 ? {...row, educationIdentity:"SSC / different translation"} : row)).cards.length, 2);
});

test("preserve separate specialties under an explicit rank or shared designation", () => {
  const records = education.slice(0, 4).map((row, i) => ({
    ...row, identity: String(i), department: "", postName: (i < 2 ? "Manager" : "Senior Manager") + " — " + i,
  }));
  assert.deepEqual(layout(records).cards.map(card => card.title), ["Manager","Senior Manager"]);
  const disciplines = records.map((row,i) => ({...row, postName:String(i), department:"Engineering"}));
  assert.equal(layout(disciplines, "GET").cards[0].total, 64);
  assert.equal(layout(disciplines).cards.length, 4);
});
