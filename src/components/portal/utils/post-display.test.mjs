/* File Location: shivanyams/src/components/portal/utils/post-display.test.mjs
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: 67a6f3c72bad9f75dbbca67b5fb4bba2f28b5252
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Regression coverage for selected language, fallback order and page-specific whitespace. UI/SDK/CSS: 0. Local verification pending.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const source = await readFile(new URL("./post-display.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const {
  getListingItemTitle, getListingItemDescription, getListingItemCategory,
  getUpdateItemTitle, getUpdateItemDescription, getUpdateItemCategory,
} = await import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));

test("both consumers trim translations and prefer selected language", () => {
  const item = {
    title_en: " English ", title_mr: " मराठी ", title_hi: " हिंदी ",
    summary_en: " English summary ", summary_mr: " मराठी माहिती ",
    category_en: " Jobs ", category_hi: " नौकरी ",
  };
  for (const getTitle of [getListingItemTitle, getUpdateItemTitle]) {
    assert.equal(getTitle(item, "mr"), "मराठी");
    assert.equal(getTitle(item, "hi"), "हिंदी");
    assert.equal(getTitle(item, "en"), "English");
  }
  for (const getDescription of [getListingItemDescription, getUpdateItemDescription]) {
    assert.equal(getDescription(item, "hi"), "English summary");
    assert.equal(getDescription(item, "mr"), "मराठी माहिती");
  }
  for (const getCategory of [getListingItemCategory, getUpdateItemCategory]) {
    assert.equal(getCategory(item, "mr"), "Jobs");
    assert.equal(getCategory(item, "hi"), "नौकरी");
  }
});

test("missing translations retain distinct listing and updates fallback policies", () => {
  const item = { title: " Raw title ", description: " Raw summary ", category: "Raw category", title_en: "  " };
  assert.equal(getListingItemTitle(item, "en"), " Raw title ");
  assert.equal(getUpdateItemTitle(item, "en"), "Raw title");
  assert.equal(getListingItemDescription(item, "mr"), " Raw summary ");
  assert.equal(getUpdateItemDescription(item, "mr"), "Raw summary");
  assert.equal(getListingItemCategory(item, "hi"), "Raw category");
  assert.equal(getUpdateItemCategory(item, "hi"), "");
  assert.equal(getUpdateItemTitle({}, "en"), "");
  assert.equal(getUpdateItemDescription({}, "en"), "");
});

test("language fallback order remains English, Marathi, Hindi", () => {
  for (const getTitle of [getListingItemTitle, getUpdateItemTitle]) {
    assert.equal(getTitle({title_en: " ", title_mr: " M ", title_hi: " H "}, "en"), "M");
    assert.equal(getTitle({title_hi: " H "}, "mr"), "H");
  }
});
