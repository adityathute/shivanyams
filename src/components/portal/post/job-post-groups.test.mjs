// File Location: shivanyams/src/components/portal/post/job-post-groups.test.mjs
// Cleanup Status: Clean. Job listing detail regression cases.
import { test } from "node:test";
import assert from "node:assert/strict";
import { detailField, groupPosts, postNumbers } from "./job-post-groups.ts";

test("compress consecutive post numbers only in runs of three or more", () => {
  assert.equal(postNumbers(["01", "02", "04", "05", "06", "A"]), "01, 02, 04–06 & A");
  assert.equal(postNumbers(["01", "03", "04"]), "01, 03 & 04");
});
test("one exception leaves ten posts in one group", () => {
  const field = detailField("Age", "", ["20–24", ...Array(10).fill("20–26")]);
  assert.equal(field.inTable, false);
  assert.equal(postNumbers(field.groups[1].indexes.map(i => String(i + 1).padStart(2, "0"))), "02–11");
});
test("only complete, distinct short values get a column", () => {
  for (const values of [["A"], ["A", "A"], ["A", ""], ["A", "—"], ["A", "B".repeat(41)]]) {
    assert.equal(detailField("", "", values).inTable, false);
  }
  assert.equal(detailField("", "", ["₹0", "₹500"]).inTable, true);
  assert.deepEqual(detailField("", "", ["", "-"]).groups, []);
});
test("group whole qualifications without assigning missing entries", () => {
  assert.deepEqual(groupPosts([[" पदवी ", "MSCIT"], [], ["पदवी"], ["पदवी", "MSCIT"]]), [
    { items: ["पदवी", "MSCIT"], indexes: [0, 3] },
    { items: ["पदवी"], indexes: [2] },
  ]);
});
