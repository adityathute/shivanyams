/* File Location: shivanyams/scripts/audit-public-routes.mjs
 * Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2); read-only.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Phase 1N read-only standalone runtime smoke audit; browser interaction testing remains manual.
 */
const origin = process.argv[2] || "http://127.0.0.1:3000";
const base = new URL(origin);
if (!["http:", "https:"].includes(base.protocol)) throw new Error("Expected HTTP(S) origin");
if (base.pathname !== "/" || base.search || base.hash) throw new Error("Pass a bare origin, e.g. http://127.0.0.1:3000");
const paths = ["/", "/jobs", "/schemes", "/exams", "/admit-cards", "/results", "/guides", "/videos", "/tools", "/search"];
const results = [];
let failures = 0;
for (const path of paths) {
  const url = new URL(path, base);
  try {
    const response = await fetch(url, {
      headers: { accept: "text/html" },
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
    });
    const html = await response.text();
    const hasDocument = /<!doctype html/i.test(html) && /<html\b/i.test(html) && /<body\b/i.test(html);
    const unexpectedError = /<title[^>]*>\s*(?:500|Internal Server Error)\b/i.test(html);
    // Empty/disabled categories may legitimately render a branded empty state;
    // only transport errors or malformed HTML fail this smoke check.
    const passed = response.status === 200 && hasDocument && !unexpectedError;
    if (!passed) failures++;
    results.push({ path, status: response.status, htmlKB: +(Buffer.byteLength(html) / 1024).toFixed(1), document: hasDocument, result: passed ? "PASS" : "FAIL" });
  } catch (error) {
    failures++;
    results.push({ path, status: "ERR", htmlKB: 0, document: false, result: "FAIL" });
    console.error(path + ": " + (error instanceof Error ? error.message : String(error)));
  }
}
console.table(results);
console.log("Read-only HTTP/HTML smoke check. Does not verify hydration, language switching, touch targets, or API detail data.");
if (failures) {
  console.error(failures + " public route(s) failed.");
  process.exitCode = 1;
} else {
  console.log("All " + paths.length + " public route HTTP/HTML smoke checks passed.");
}
