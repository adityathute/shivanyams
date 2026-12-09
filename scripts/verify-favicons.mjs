/* File Location: shivanyams/scripts/verify-favicons.mjs
 * Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2); read-only.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Read-only local and HTTP favicon/manifest diagnostics.
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const paths = ["/favicon.ico", "/favicons/v2/favicon-16x16.png",
  "/favicons/v2/favicon-32x32.png", "/favicons/v2/favicon-48x48.png",
  "/favicons/v2/favicon-96x96.png", "/favicons/v2/favicon-180x180.png",
  "/favicons/v2/favicon-192x192.png", "/favicons/v2/favicon-512x512.png"];
const origin = process.argv[2] || "http://127.0.0.1:3000";
const base = new URL(origin);
if (!["http:", "https:"].includes(base.protocol) || base.pathname !== "/" || base.search || base.hash)
  throw new Error("Pass a bare HTTP(S) origin");
const results = [];
let failed = false;
for (const path of paths) {
  const source = resolve(root, "public", path.slice(1));
  const standalone = resolve(root, ".next/standalone/public", path.slice(1));
  const local = existsSync(source);
  const copied = existsSync(standalone);
  let status = "ERR", valid = false, contentType = "";
  try {
    const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(12000), redirect: "follow" });
    status = response.status;
    contentType = response.headers.get("content-type") || "";
    const buffer = Buffer.from(await response.arrayBuffer());
    valid = response.ok && (path.endsWith(".ico")
      ? buffer.length >= 6 && buffer[0] === 0 && buffer[1] === 0 && buffer[2] === 1 && buffer[3] === 0
      : buffer.length >= 24 && buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])));
  } catch (error) { console.warn(path, String(error)); }
  if (!local || !valid) failed = true;
  results.push({ path, local, standalone: copied, status, contentType, valid: valid ? "PASS" : "FAIL" });
}
try {
  const response = await fetch(new URL("/", base), { signal: AbortSignal.timeout(12000) });
  const html = await response.text();
  const references = [...html.matchAll(/<link\b[^>]*rel=["'](?:icon|apple-touch-icon)["'][^>]*>/gi)].map(m => m[0]);
  console.log("Rendered icon link tags:", references.length);
  if (!references.length) { console.error("No icon link tags in homepage HTML"); failed = true; }
} catch (error) { console.error("Homepage inspection failed:", String(error)); failed = true; }
try {
  const response = await fetch(new URL("/manifest.webmanifest", base), { signal: AbortSignal.timeout(12000) });
  const manifest = await response.json();
  const iconPaths = manifest.icons?.map(icon => icon.src) || [];
  console.log("Manifest icons:", iconPaths.join(", "));
  if (!response.ok || !iconPaths.includes("/favicons/v2/favicon-192x192.png") || !iconPaths.includes("/favicons/v2/favicon-512x512.png")) failed = true;
} catch (error) { console.error("Manifest failed:", String(error)); failed = true; }
console.table(results);
console.log("Local files and served icon signatures checked. Browser cache and tab rendering require manual inspection.");
if (failed) process.exitCode = 1;
