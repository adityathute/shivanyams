/* File Location: shivanyams/src/components/portal/search/search-utils.test.mjs
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: 4348a5bcfc03635f1b108f625c6b702bb824552d
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Regression tests for compiled multilingual matching and date order equivalence. UI/SDK/CSS: 0. Local verification pending.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const source = await readFile(new URL("./search-utils.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { createPostSearchMatcher, matchesPostSearch, getSearchablePostText, normalizeSearchText, sortPostsByDate } =
  await import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));

test("compiled search preserves multilingual normalization and all-term matching", () => {
  const items = [
    { search_index: "Café — ＪＯＢＳ पुणे परीक्षा 2027" },
    { title_en: "Jobs", details: { city: "पुणे", year: 2027 } },
    { title_en: "Other" },
  ];
  for (const query of ["cafe jobs", "पुणे 2027", "परीक्षा", "JOBS missing", "", " !!! "]) {
    const normalized = normalizeSearchText(query);
    const expected = items.filter(item => !normalized || normalized.split(" ").filter(Boolean).every(term => getSearchablePostText(item).includes(term)));
    assert.deepEqual(items.filter(createPostSearchMatcher(query)), expected);
    assert.deepEqual(items.filter(item => matchesPostSearch(item, query)), expected);
  }
  assert.deepEqual(items.filter(createPostSearchMatcher("cafe jobs")), [items[0]]);
});

test("compiled search sees updated content and respects authoritative search index", () => {
  const item = { search_index: "Old content", title_en: "hidden fallback" };
  const match = createPostSearchMatcher("new");
  assert.equal(match(item), false);
  item.search_index = "New content";
  assert.equal(match(item), true);
  assert.equal(createPostSearchMatcher("hidden fallback")(item), false);
  assert.equal(createPostSearchMatcher("!!!")({}), true);
});

test("date sorting retains exact legacy comparator order and input references", () => {
  const rows = [{ date: "2026-12-01" }, { date: "" }, { date: "2026-12-08" }, { date: "invalid" }, { date: "2026-12-08" }, {}];
  for (const input of [rows, [...rows].reverse(), rows.filter(row => row.date && row.date !== "invalid"), []]) {
    const before = [...input];
    const expected = [...input].sort((a, b) => new Date(b.date || "").getTime() - new Date(a.date || "").getTime());
    const actual = sortPostsByDate(input);
    assert.deepEqual(actual, expected);
    actual.forEach((row, index) => assert.equal(row, expected[index]));
    assert.deepEqual(input, before);
  }
});
