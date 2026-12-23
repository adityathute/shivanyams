/* Read-only local SSR content audit. No browser, indexing or hydration claims. */
const args = process.argv.slice(2);
if (args.length > 2) throw new Error("Usage: node scripts/audit-ssr-content.mjs [frontend-origin] [backend-api-base]");
const front = new URL(args[0] || "http://127.0.0.1:3000");
const api = new URL((args[1] || "http://127.0.0.1:8001/api/v1/portal").replace(/\/+$/, "") + "/");
if (![front, api].every(url => ["http:", "https:"].includes(url.protocol) && !url.username && !url.password && !url.search && !url.hash) || front.pathname !== "/") throw new Error("Invalid frontend origin or API base");
const categories = ["jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools"];
const counts = new Map();
const rows = [];
let failures = 0;
let reviews = 0;
async function read(url, accept) {
  const response = await fetch(url, { headers: { accept }, redirect: "error", signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response;
}
for (const category of categories) {
  try {
    const response = await read(new URL("content/" + category + "/?compact=1&page_size=1", api), "application/json");
    const data = await response.json();
    const count = Array.isArray(data) ? null : data.count;
    if (!Array.isArray(data) && (!Array.isArray(data.results) || !Number.isSafeInteger(count) || count < 0)) throw new Error("Invalid catalogue response");
    counts.set(category, count);
  } catch (error) {
    counts.set(category, null);
    console.error("API " + category + ": " + error.message);
    failures++;
  }
}
for (const path of ["/", ...categories.map(category => "/" + category)]) {
  try {
    const response = await read(new URL(path, front), "text/html");
    const html = await response.text();
    if (!/text\/html/i.test(response.headers.get("content-type") || "") || !/<body\b/i.test(html)) throw new Error("Not an HTML document");
    // Count real anchor elements, not serialized Flight data, scripts or templates.
    const markup = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "");
    const links = new Set();
    for (const match of markup.matchAll(/<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi)) {
      try {
        const url = new URL(match[1] ?? match[2], front);
        const parts = url.pathname.split("/").filter(Boolean);
        if (url.origin === front.origin && parts.length === 2 && categories.includes(parts[0]) && (path === "/" || path === "/" + parts[0])) links.add(url.pathname);
      } catch { /* Ignore invalid hrefs. */ }
    }
    const count = path === "/" ? null : counts.get(path.slice(1));
    const skeleton = /class\s*=\s*["'][^"']*\b(?:update-skeleton-list|update-skeleton-row)\b/i.test(markup);
    const result = links.size ? "PASS" : count === 0 ? "EMPTY" : "REVIEW";
    if (result === "REVIEW") reviews++;
    rows.push({ path, apiTotal: count ?? "—", articleLinks: links.size, skeleton, htmlKB: +(Buffer.byteLength(html) / 1024).toFixed(1), result, sample: [...links][0] || "" });
  } catch (error) {
    failures++;
    rows.push({ path, result: "FAIL", error: error.message });
  }
}
console.table(rows);
console.log("PASS means category-shaped article anchors exist outside scripts; not proof every link is valid or every post is rendered.");
console.log("REVIEW means no links were found: check filters, disabled categories, loading state and API availability. EMPTY means the API reports zero posts.");
console.log("Failures: " + failures + "; reviews: " + reviews + ". No browser hydration, Google indexing or production verification performed.");
if (failures || reviews) process.exitCode = 1;
