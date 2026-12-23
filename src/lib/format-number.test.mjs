/* File Location: shivanyams/src/lib/format-number.test.mjs
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: 3304b26d87229cee9ed1ca8ee69a50fda522d525
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Regression tests for shared compact formatting and distinct input policies. UI/SDK/CSS: 0. Local execution pending.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const source = await readFile(new URL("./format-number.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { formatCompactNumber, formatAdminCompactNumber, formatAdminFullNumber } = await import(
  "data:text/javascript;base64," + Buffer.from(outputText).toString("base64")
);

test("both formatters preserve compact counter labels", () => {
  for (const [value, expected] of [
    [0, "0"], [42, "42"], [999, "999"], [1000, "1k"],
    [1500, "1.5k"], [-1500, "-1.5k"], [1000000, "1m"],
    [1000000000, "1b"], [1000000000000, "1t"],
    [null, "0"], [undefined, "0"], [NaN, "0"],
  ]) {
    assert.equal(formatCompactNumber(value), expected);
    assert.equal(formatAdminCompactNumber(value), expected);
  }
});

test("portal and admin preserve distinct validation policies", () => {
  for (const value of [Infinity, -Infinity, "1500", "-1500", "", "invalid", -0]) {
    const original = new Intl.NumberFormat("en", {
      notation: "compact", compactDisplay: "short", maximumFractionDigits: 1,
    });
    const format = number => original.format(number).replace(/([KMBT])$/, suffix => suffix.toLowerCase());
    assert.equal(formatCompactNumber(value), format(typeof value === "number" && Number.isFinite(value) ? value : 0));
    assert.equal(formatAdminCompactNumber(value), format(Number(value) || 0));
  }
});

test("admin utility retains its public formatter name with full Indian grouping", async () => {
  const adminSource = await readFile(new URL("../app/admin/admin-utils.ts", import.meta.url), "utf8");
  const ast = ts.createSourceFile("admin-utils.ts", adminSource, ts.ScriptTarget.Latest, true);
  assert.ok(ast.statements.some(node =>
    ts.isExportDeclaration(node) &&
    node.moduleSpecifier?.text === "../../lib/format-number" &&
    node.exportClause && ts.isNamedExports(node.exportClause) &&
    node.exportClause.elements.some(element =>
      element.propertyName?.text === "formatAdminFullNumber" &&
      element.name.text === "formatCompactNumber"
    )
  ));
});

 test("admin full formatter preserves Indian grouping while compact fallback remains available", () => {
  for (const [value, expected] of [[0,"0"],[999,"999"],[1000,"1,000"],[450000,"4,50,000"],[1000000,"10,00,000"],[-450000,"-4,50,000"],[null,"0"],[undefined,"0"],[NaN,"0"],[Infinity,"0"]]) {
    assert.equal(formatAdminFullNumber(value),expected);
  }
  assert.equal(formatAdminCompactNumber(450000),"450k");
});
