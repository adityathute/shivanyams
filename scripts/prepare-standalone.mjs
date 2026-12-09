/* File Location: shivanyams/scripts/prepare-standalone.mjs
 * Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2); read-only.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Copy static assets into existing Next standalone output before starting it.
 */
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const standalone = resolve(root, ".next/standalone");
const server = resolve(standalone, "server.js");
if (!existsSync(server)) throw new Error("Missing standalone server. Stop any running server, then run npm run build first.");
for (const [source, destination] of [
  ["public", "public"],
  [".next/static", ".next/static"],
]) {
  const from = resolve(root, source);
  const to = resolve(standalone, destination);
  if (!existsSync(from)) throw new Error("Missing build assets: " + from);
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true, force: true });
  console.log("Copied", source, "to standalone/" + destination);
}
console.log("Standalone assets prepared. Run: node .next/standalone/server.js");
