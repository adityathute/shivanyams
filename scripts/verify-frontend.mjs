/* File Location: shivanyams/scripts/verify-frontend.mjs
 * Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2); read-only.
 * Repository Commit: 83620f1a6248839ec0c578fdf53fc32e6e969b86
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Read-only tracked-source audit and repeatable frontend regression runner; temporary test compilation only. UI/SDK/CSS: 0. Local execution pending.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const sources = tracked.filter(path => /^src\//.test(path) && /\.[cm]?[jt]sx?$/.test(path) && !/\.test\.[cm]?[jt]sx?$/.test(path));
const allTests = tracked.filter(path => /^src\//.test(path) && /\.test\.[cm]?[jt]sx?$/.test(path));
const requested = process.argv.slice(2);
const targeted = requested.length > 0;
const tests = targeted ? [...new Set(requested.map(path => path.replaceAll("\\", "/").replace(/^\.\//, "")))] : allTests;
if (targeted && tests.some(path => !allTests.includes(path))) {
  throw new Error("Pass exact tracked frontend test paths, e.g. src/lib/portal-refresh.test.ts");
}
const run = (args, label) => {
  console.log("\n=== " + label + " ===");
  const result = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(label + " failed (exit " + result.status + ")");
};
const config = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, "\n"));
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
if (parsed.errors.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(parsed.errors, {
  getCanonicalFileName: name => name, getCurrentDirectory: () => root, getNewLine: () => "\n",
}));
if (!targeted) {
const options = { ...parsed.options, noUnusedLocals: true, noUnusedParameters: true, incremental: false, noEmit: true };
const files = parsed.fileNames.filter(file => !file.replaceAll("\\", "/").startsWith(root.replaceAll("\\", "/").replace(/\/$/, "") + "/.next/"));
console.log("=== Strict TypeScript source audit ===");
const program = ts.createProgram(files, options);
const diagnostics = ts.getPreEmitDiagnostics(program).filter(diagnostic =>
  !diagnostic.file || !diagnostic.file.fileName.replaceAll("\\", "/").includes("/.next/")
);
if (diagnostics.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
  getCanonicalFileName: name => name, getCurrentDirectory: () => root, getNewLine: () => "\n",
}));

console.log("\n=== Tracked source references and duplicate helper audit ===");
const single = new Map([["AnimatedNumber", 0], ["slugify", 0], ["getLocalizedValue", 0], ["getLocalizedText", 0]]);
const removed = new Set(["PORTAL_CATEGORY_ORDER", "refreshAuthSession", "getPublicCategoryItems"]);
const declarations = new Map();
const missing = [];
for (const path of sources) {
  const ast = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true);
  for (const node of ast.statements) {
    if (ts.isFunctionDeclaration(node) && node.name) {
      const name = node.name.text;
      if (single.has(name)) single.set(name, single.get(name) + 1);
      declarations.set(name, [...(declarations.get(name) || []), path]);
      if (removed.has(name)) throw new Error("Removed function returned: " + name + " in " + path);
    }
    if (ts.isVariableStatement(node)) for (const decl of node.declarationList.declarations) {
      if (ts.isIdentifier(decl.name) && removed.has(decl.name.text)) throw new Error("Removed variable returned: " + decl.name.text);
    }
  }
  const visit = node => {
    let specifier;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) specifier = node.moduleSpecifier;
    else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === "require"))) specifier = node.arguments[0];
    if (specifier && ts.isStringLiteralLike(specifier)) {
      const name = specifier.text;
      if ((name.startsWith(".") || name.startsWith("@/")) && !/\.(css|scss|json|png|webp|jpg|jpeg|svg|gif|woff2?|ttf|wasm|pdf|ico)$/i.test(name)) {
        const result = ts.resolveModuleName(name, resolve(path), options, ts.sys);
        if (!result.resolvedModule) missing.push(path + ": " + name);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
}
for (const [name, count] of single) {
  console.log(name + ": " + count);
  if (count !== 1) throw new Error("Expected exactly one implementation of " + name);
}
if (missing.length) throw new Error("Unresolved local source imports:\n" + missing.join("\n"));
console.log("Remaining repeated function names (informational; names do not establish equivalence):");
for (const [name, paths] of declarations) if (paths.length > 1) console.log(name + ": " + paths.length);
console.log("Tracked source files: " + sources.length);
console.log("Tracked frontend test files: " + tests.length);
if (!tests.length) throw new Error("No frontend tests found");

run([join(root, "node_modules/eslint/bin/eslint.js"), "--max-warnings=0"], "ESLint");
}
const temporary = mkdtempSync(join(root, ".frontend-regression-"));
try {
  const testPaths = [];
  for (const path of tests) {
    if (path.endsWith(".mjs") || path.endsWith(".js") || path.endsWith(".cjs")) {
      testPaths.push(resolve(path));
      continue;
    }
    // Existing TS tests import extensionless TS siblings. Compile only their local
    // dependency graph to an isolated CommonJS directory; leave source files untouched.
    const testProgram = ts.createProgram([resolve(path)], {
      ...parsed.options, module: ts.ModuleKind.CommonJS, moduleResolution: ts.ModuleResolutionKind.Node10,
      noEmit: false, allowImportingTsExtensions: true, rewriteRelativeImportExtensions: true, incremental: false, declaration: false, sourceMap: false,
      rootDir: root, outDir: temporary, noEmitOnError: true, isolatedModules: false,
    });
    const errors = ts.getPreEmitDiagnostics(testProgram);
    if (errors.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(errors, {
      getCanonicalFileName: name => name, getCurrentDirectory: () => root, getNewLine: () => "\n",
    }));
    const emitted = testProgram.emit();
    if (emitted.emitSkipped) throw new Error("Test emit skipped: " + path);
    const output = join(temporary, path.replace(/\.tsx?$/, ".js"));
    if (!path.endsWith(".ts") && !path.endsWith(".tsx")) throw new Error("Unsupported test extension: " + path);
    testPaths.push(output);
  }
  writeFileSync(join(temporary, "package.json"), '{"type":"commonjs"}\n');
  run(["--test", ...testPaths], targeted ? "Selected frontend regression tests" : "All tracked frontend regression tests");
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
if (!targeted) {
run([join(root, "scripts/prepare-pdf-assets.mjs")], "Prepare PDF assets");
run([join(root, "node_modules/next/dist/bin/next"), "build"], "Next.js production build");
console.log("\nFrontend automated regression passed. Browser, API and production runtime checks are separate.");

} else {
  console.log("Targeted regression passed; full source audit, ESLint and production build were not run.");
}
