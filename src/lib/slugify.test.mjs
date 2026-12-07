/* File Location: shivanyams/src/lib/slugify.test.mjs
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: e9f4ced68452c243530aaeeb64f917566cc76682
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Regression coverage for existing multilingual slug behavior and import compatibility. UI/SDK/CSS: 0.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const source = await readFile(new URL("./slugify.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { slugify } = await import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));

test("English slugs preserve existing punctuation and case handling", () => {
  for (const [input, expected] of [
    ["  Government Jobs 2026  ", "government-jobs-2026"],
    ["A___B / C", "a-b-c"], ["---", ""], ["", ""],
    ["Café", "cafe"], ["ＡＢＣ １２３", "abc-123"],
  ]) assert.equal(slugify(input), expected);
});

test("multilingual slugs match the original algorithm exactly", () => {
  const original = value => value.normalize("NFKD").toLowerCase().trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  for (const value of ["मराठी नोकरी", "सरकारी नौकरियां", "परीक्षा २०२६", "हॉल तिकीट", "नोकरी / Job", "क\u093f", "中文", "👋 Hello", "a\u0301b"]) {
    assert.equal(slugify(value), original(value));
  }
});

test("existing admin export and public consumers use the shared slug", async () => {
  const admin = await readFile(new URL("../app/admin/admin-utils.ts", import.meta.url), "utf8");
  assert.ok(admin.includes('export { slugify } from "../../lib/slugify";'));
  for (const file of ["RelatedJobsPage.tsx", "TagsPage.tsx"]) {
    const text = await readFile(new URL("../components/portal/" + file, import.meta.url), "utf8");
    assert.ok(text.includes('import { slugify } from "../../lib/slugify";'));
    assert.doesNotMatch(text, /^function slugify\(/m);
  }
});
