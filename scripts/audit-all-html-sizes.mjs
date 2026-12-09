/* File Location: shivanyams/scripts/audit-all-html-sizes.mjs
 * Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2); read-only.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Read-only public HTML size audit, sitemap and public-link discovery.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { gzipSync, brotliCompressSync } from "node:zlib";

const origin = process.argv[2] || "http://127.0.0.1:3000";
const base = new URL(origin);
if (!["http:", "https:"].includes(base.protocol) || base.pathname !== "/" || base.search || base.hash)
  throw new Error("Pass a bare HTTP(S) origin, e.g. http://127.0.0.1:3000");
const maxPages = Number(process.argv[3] || 2000);
if (!Number.isSafeInteger(maxPages) || maxPages < 1 || maxPages > 10000)
  throw new Error("Optional maxPages must be an integer between 1 and 10000");
const root = base.origin;
const paths = new Set(["/", "/jobs", "/schemes", "/exams", "/admit-cards", "/results", "/guides", "/videos", "/tools", "/search"]);
const categories = new Set(["jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools"]);
// Enumerate actual public static App Router pages from tracked source files.
// Dynamic segments are discovered from real URLs, never guessed from folder names.
const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
const tracked = execFileSync("git", ["ls-files", "-z", "src/app"], { cwd: repositoryRoot, encoding: "utf8" })
  .split("\0").filter(Boolean);
const excludedRoots = new Set(["admin", "ledger"]);
for (const file of tracked) {
  if (!/^src\/app\/(?:.*\/)?page\.[cm]?[jt]sx?$/.test(file)) continue;
  const segments = file.replace(/^src\/app\//, "").replace(/(?:^|\/)page\.[cm]?[jt]sx?$/, "").split("/").filter(Boolean);
  if (excludedRoots.has(segments[0]) || segments.some(segment => segment.startsWith("[") || segment.startsWith("(") && segment.endsWith(")"))) continue;
  paths.add("/" + segments.join("/"));
}

const sitemapQueue = ["/sitemap.xml"];
const seenSitemaps = new Set();
const decodeXml = value => value.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
function sameOriginPath(value, context = root) {
  try {
    const url = new URL(decodeXml(value), context);
    if (url.origin !== root || !["http:", "https:"].includes(url.protocol)) return null;
    if (url.search || url.hash) return null;
    return url.pathname.replace(/\/$/, "") || "/";
  } catch { return null; }
}
async function request(path, headers = {}) {
  return fetch(new URL(path, root), {
    headers, redirect: "follow", signal: AbortSignal.timeout(20000),
  });
}
for (let i = 0; i < sitemapQueue.length && i < 100; i++) {
  const path = sitemapQueue[i];
  if (seenSitemaps.has(path)) continue;
  seenSitemaps.add(path);
  try {
    const response = await request(path);
    if (!response.ok) { console.warn("Sitemap unavailable:", path, response.status); continue; }
    const xml = await response.text();
    for (const match of xml.matchAll(/<loc\b[^>]*>([\s\S]*?)<\/loc>/gi)) {
      const found = sameOriginPath(match[1].trim(), new URL(path, root));
      if (!found) continue;
      if (found.endsWith(".xml")) sitemapQueue.push(found);
      else paths.add(found);
    }
  } catch (error) { console.warn("Sitemap request failed:", path, String(error)); }
}
// Discover real post links from category listings, including pages omitted by sitemap.
for (const category of categories) {
  try {
    const response = await request("/" + category, { accept: "text/html" });
    if (!response.ok) continue;
    const html = await response.text();
    for (const match of html.matchAll(/\bhref\s*=\s*["']([^"'<>]+)["']/gi)) {
      const found = sameOriginPath(match[1]);
      if (found && found.startsWith("/" + category + "/")) paths.add(found);
    }
  } catch (error) { console.warn("Listing discovery failed:", category, String(error)); }
}
const all = [...paths].sort();
if (all.length > maxPages) console.warn("URL limit reached:", maxPages, "of", all.length, "discovered; results are incomplete.");
const results = [];
for (const path of all.slice(0, maxPages)) {
  try {
    const response = await request(path, { accept: "text/html", "accept-encoding": "gzip, br" });
    const compressedHeader = response.headers.get("content-length");
    const html = await response.text(); // fetch transparently decompresses the response.
    const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
      .map(match => match[1]).filter(body => body.includes("self.__next_f.push"));
    const bytes = value => Buffer.byteLength(value, "utf8");
    const htmlBytes = bytes(html);
    const encoding = response.headers.get("content-encoding") || "identity";
    // Content-Length can be absent for chunked responses. Compression estimates
    // use the decoded HTML and are not measurements of bytes sent on the wire.
    const estimatedCompressedBytes = encoding === "br" ? brotliCompressSync(Buffer.from(html)).length
      : encoding === "gzip" ? gzipSync(Buffer.from(html)).length : htmlBytes;
    const flightBytes = scripts.reduce((sum, body) => sum + bytes(body), 0);
    const valid = response.ok && /<html\b/i.test(html) && /<body\b/i.test(html);
    results.push({ path, status: response.status, htmlKB: +(htmlBytes / 1024).toFixed(1),
      flightKB: +(flightBytes / 1024).toFixed(1), otherKB: +((htmlBytes - flightBytes) / 1024).toFixed(1),
      transferKB: compressedHeader && /^\d+$/.test(compressedHeader) ? +(Number(compressedHeader) / 1024).toFixed(1) : "",
      estimatedTransferKB: +(estimatedCompressedBytes / 1024).toFixed(1),
      encoding, result: valid ? "PASS" : "FAIL" });
  } catch (error) {
    results.push({ path, status: "ERR", htmlKB: 0, flightKB: 0, otherKB: 0, transferKB: "", estimatedTransferKB: "", encoding: "", result: "FAIL" });
    console.warn("Failed:", path, String(error));
  }
}
results.sort((a, b) => b.htmlKB - a.htmlKB);
const csvCell = value => '"' + String(value).replace(/"/g, '""') + '"';
const columns = ["path", "status", "htmlKB", "flightKB", "otherKB", "transferKB", "estimatedTransferKB", "encoding", "result"];
const csv = [columns.join(","), ...results.map(row => columns.map(key => csvCell(row[key])).join(","))].join("\r\n") + "\r\n";
const directory = resolve("reports");
await mkdir(directory, { recursive: true });
const output = resolve(directory, "all-html-sizes.csv");
await writeFile(output, csv, "utf8");
console.table(results.slice(0, 30));
console.log("Audited", results.length, "of", all.length, "discovered URLs. Full report:", output);
console.log("Transfer KB uses Content-Length when supplied. estimatedTransferKB recompresses decoded HTML and is NOT measured wire traffic.");
console.log("Discovery covers tracked public static routes, sitemap URLs and initial category links; private, client-only and unlinked dynamic routes may be absent.");
if (results.some(row => row.result === "FAIL") || all.length > maxPages) process.exitCode = 1;
