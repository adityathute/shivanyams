/* File Location: shivanyams/src/components/portal/search/search-utils.test.mjs
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: 4348a5bcfc03635f1b108f625c6b702bb824552d
 * Cleanup Status: Cleanup Pending
 * Step 1: verify compact search index retains multilingual matches and nested field keys. UI/SDK/custom/CSS: 0.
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
const { createPostSearchIndex, createPostSearchMatcher, matchesPostSearch, getSearchablePostText, normalizeSearchText, sortPostsByDate } =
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

test("compact index retains all original normalized word matches", () => {
  const payload = {
    title_en: "Government Jobs", title_mr: "सरकारी नोकरी", title_hi: "सरकारी नौकरी",
    job_details: { educational_qualification: "BCA Pune", posts: [
      { educational_qualification: "BCA Pune", department: "Education" },
      { educational_qualification: "BCA Pune", department: "Education" },
    ] },
    body_en: "Government Jobs", location: "पुणे", year: 2027,
  };
  const legacy = [];
  const visit = (value, depth = 0) => {
    if (value == null || depth > 8) return;
    if (typeof value === "string" || typeof value === "number") legacy.push(String(value));
    else if (Array.isArray(value)) value.forEach(child => visit(child, depth + 1));
    else if (typeof value === "object") Object.entries(value).forEach(([key, child]) => {
      legacy.push(key.replace(/_/g, " "));
      visit(child, depth + 1);
    });
  };
  visit(payload);
  const oldIndex = legacy.join(" ");
  const newIndex = createPostSearchIndex(payload);
  assert.ok(newIndex.length < oldIndex.length);
  const before = new Set(normalizeSearchText(oldIndex).split(" "));
  const after = new Set(normalizeSearchText(newIndex).split(" "));
  assert.deepEqual(after, before);
  for (const query of ["सरकारी नोकरी", "सरकारी नौकरी", "BCA education", "पुणे 2027", "qualification department", "missing"]) {
    const match = createPostSearchMatcher(query);
    assert.equal(match({ search_index: newIndex }), match({ search_index: oldIndex }));
  }
});

test("word compaction preserves substring matches across repeated multilingual values", () => {
  const payload = { title_en: "Café Jobs", title_mr: "पुणे सरकारी नोकरी",
    body_en: "Café jobs jobs recruitment 2027", body_hi: "सरकारी नौकरी पुणे",
    nested: [{ text: "ＪＯＢＳ recruitment 2027" }, { text: "Café Jobs" }] };
  const old = "title en Café Jobs title mr पुणे सरकारी नोकरी body en Café jobs jobs recruitment 2027 body hi सरकारी नौकरी पुणे nested text ＪＯＢＳ recruitment 2027 Café Jobs";
  const compact = createPostSearchIndex(payload);
  assert.ok(compact.length < old.length);
  assert.deepEqual(new Set(normalizeSearchText(compact).split(" ")), new Set(normalizeSearchText(old).split(" ")));
  for (const query of ["caf job", "पुणे 2027", "नोकरी", "नौकरी", "cruit", "missing", "title nested", "!!!"]) {
    assert.equal(matchesPostSearch({ search_index: compact }, query), matchesPostSearch({ search_index: old }, query));
  }
});
