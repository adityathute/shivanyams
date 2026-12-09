/* File Location: shivanyams/scripts/verify-performance-release.mjs
 * Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2); read-only.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Phase 1O read-only consolidated local release audit; no deployment or browser claims.
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const args = process.argv.slice(2);
const options = args.filter(arg => arg.startsWith("--"));
const positional = args.filter(arg => !arg.startsWith("--"));
if (options.some(arg => arg !== "--with-frontend") || positional.length > 1)
  throw new Error("Usage: node scripts/verify-performance-release.mjs [origin] [--with-frontend]");
const origin = positional[0] || "http://127.0.0.1:3000";
const url = new URL(origin);
if (!["http:", "https:"].includes(url.protocol) || url.pathname !== "/" || url.search || url.hash)
  throw new Error("Expected bare HTTP(S) origin");
const checks = [
  ["Public route HTTP/HTML audit", ["scripts/audit-public-routes.mjs", url.origin]],
  ["Homepage payload budgets", ["scripts/audit-html-payload.mjs", url.origin + "/", "--max-html-kb=520", "--max-flight-kb=390"]],
];
if (options.includes("--with-frontend"))
  checks.unshift(["Frontend regression and production build", ["scripts/verify-frontend.mjs"]]);
let failed = false;
for (const [name, command] of checks) {
  console.log("\n=== " + name + " ===");
  const result = spawnSync(process.execPath, command, { cwd: root, stdio: "inherit" });
  if (result.error || result.status !== 0) {
    failed = true;
    console.error(name + " FAILED" + (result.error ? ": " + result.error.message : " (exit " + result.status + ")"));
  } else {
    console.log(name + " PASSED");
  }
}
console.log("\nBrowser responsive/hydration, detail API, multilingual and production deployment checks are NOT covered.");
if (failed) process.exitCode = 1;
else console.log("Phase 1O automated checks passed; manual release gates remain.");
