/* File Location: shivanyams/src/components/portal/layout/back-to-top.test.mjs
 * Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2)
 * Repository Commit: 0bf2f18fbb6f03a181fa328a772cbaec057fe6e7
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Node regression tests for near-end threshold, short pages, invalid viewport, responsive footer clearance and six allowed post categories; UI/CSS: 0.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const source = await readFile(new URL("./back-to-top.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { shouldShowBackToTop, getBackToTopFooterOffset, isBackToTopPostCategory } = await import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));

test("appears only after 75 percent of the actual scrollable distance", () => {
  assert.equal(shouldShowBackToTop(1499, 2800, 800), false);
  assert.equal(shouldShowBackToTop(1500, 2800, 800), true);
  assert.equal(shouldShowBackToTop(2000, 2800, 800), true);
  assert.equal(shouldShowBackToTop(0, 2800, 800), false);
});

test("short pages and unmeasured layouts stay hidden", () => {
  assert.equal(shouldShowBackToTop(0, 800, 800), false);
  assert.equal(shouldShowBackToTop(400, 1200, 800), false);
  assert.equal(shouldShowBackToTop(500, 1000, 0), false);
});

test("mobile still requires meaningful scrolling", () => {
  assert.equal(shouldShowBackToTop(479, 1000, 400), false);
  assert.equal(shouldShowBackToTop(480, 1000, 400), true);
});

test("clears desktop and wrapped mobile footers by twelve pixels", () => {
  assert.equal(getBackToTopFooterOffset(900, 848, 900), 64);
  assert.equal(getBackToTopFooterOffset(640, 520, 640), 132);
  assert.equal(getBackToTopFooterOffset(640, 590, 710), 62);
});

test("ignores offscreen footers and keeps the button within short viewports", () => {
  assert.equal(getBackToTopFooterOffset(640, 640, 700), 0);
  assert.equal(getBackToTopFooterOffset(640, -80, 0), 0);
  assert.equal(getBackToTopFooterOffset(240, 0, 240), 184);
  assert.equal(getBackToTopFooterOffset(0, 0, 40), 0);
});

test("only the six supported public post categories are eligible", () => {
  for (const category of ["jobs", "schemes", "exams", "admit-cards", "results", "guides"]) {
    assert.equal(isBackToTopPostCategory(category), true, category);
  }
  for (const category of ["videos", "tools", "tags", "updates", "admin", "", "examination"]) {
    assert.equal(isBackToTopPostCategory(category), false, category);
  }
});
