/* File Location: shivanyams/scripts/audit-html-payload.mjs
 * Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2); read-only.
 * Repository Commit: d6737b8380a245c92a7f70fef4ed9b268a43bb67
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Read-only HTML/RSC size diagnostics and removed-asset reference audit; no application behavior changes.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const removed = ["public/images/404-img.png","public/images/admits-image007.png","public/images/exam-image.png","public/images/guides-image.png","public/images/hero-landscape-v2.png","public/images/jobs-image.png","public/images/result-image.png","public/images/scheme-image.png","public/images/tools-image.png","public/images/videos-image.png","public/shiv-logo.png"];
const files = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" })
  .split("\0").filter(Boolean);
const textFiles = files.filter(path =>
  path !== "scripts/audit-html-payload.mjs" &&
  /^(src|scripts|public)\//.test(path) &&
  /\.(?:[cm]?[jt]sx?|css|json|webmanifest|html|svg|md)$/.test(path)
);
const references = [];
for (const path of textFiles) {
  const content = readFileSync(resolve(root, path), "utf8");
  for (const asset of removed) {
    const absolute = "/" + asset.replace(/^public\//, "");
    if (content.includes(absolute) || content.includes(asset)) {
      references.push({ path, asset });
    }
  }
}
console.log("Removed legacy image references:", references.length);
for (const item of references) console.log(" ", item.path, "->", item.asset);

// Optional regression budgets: node scripts/audit-html-payload.mjs URL --max-html-kb=520 --max-flight-kb=390
const budgetArgs = process.argv.slice(3);
const budgets = new Map();
for (const arg of budgetArgs) {
  const match = /^--max-(html|flight)-kb=(\d+(?:\.\d+)?)$/.exec(arg);
  if (!match) { if (arg === "--field-breakdown" || arg === "--nested-breakdown") continue; throw new Error("Unknown audit argument: " + arg); }
  budgets.set(match[1], Number(match[2]));
}
const url = process.argv[2];
if (budgets.size && !url) throw new Error("A URL is required for payload budgets.");
if (url) {
  const parsed = new URL(url);
  if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Expected HTTP(S) URL");
  const response = await fetch(parsed, { headers: { accept: "text/html" }, redirect: "follow" });
  if (!response.ok) throw new Error("HTML request failed: " + response.status);
  const html = await response.text();
  const bytes = value => Buffer.byteLength(value, "utf8");
  const flightScripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1])
    .filter(body => body.includes("self.__next_f.push"));
  const flightBytes = flightScripts.reduce((sum, body) => sum + bytes(body), 0);
  const htmlKB = bytes(html) / 1024;
  const flightKB = flightBytes / 1024;
  console.table({
    "Decoded HTML KB": +(bytes(html) / 1024).toFixed(1),
    "Inline Next Flight script KB": +(flightBytes / 1024).toFixed(1),
    "Other HTML KB (includes markup)": +((bytes(html) - flightBytes) / 1024).toFixed(1),
    "Inline Flight scripts": flightScripts.length,
    "HTTP status": response.status,
  });
  console.log("Note: Flight bytes are embedded in HTML; do not add them to total HTML. Fetch transparently decompresses responses.");
  // Diagnostic only: estimate how much of the serialized Flight stream is
  // attributable to each catalogue field. These values are not additive:
  // the stream also contains React protocol framing and escaped strings.
  if (process.argv.includes("--field-breakdown")) {
    const fields = ["search_index", "job_details", "scheme_details", "examination_details", "admit_card_details", "result_details", "article_guide_details", "tool_details", "important_links", "title_en", "title_mr", "title_hi", "summary_en", "summary_mr", "summary_hi"];
    const rows = [];
    for (const field of fields) {
      const expression = new RegExp('(?:"|\\\\")' + field + '(?:"|\\\\")\\s*:', "g");
      const occurrences = flightScripts.reduce((sum, body) => sum + [...body.matchAll(expression)].length, 0);
      rows.push({ field, occurrences });
    }
    console.log("Flight catalogue field occurrences (diagnostic; not byte attribution):");
    console.table(rows.filter(row => row.occurrences).sort((a, b) => b.occurrences - a.occurrences));
    // Capture quoted JSON string values only. This excludes objects/arrays,
    // and is intentionally an estimate rather than a parser for Flight.
    const quotedValueRows = [];
    for (const field of fields) {
      const pattern = new RegExp('(?:\\\\")' + field + '(?:\\\\")\\s*:\\s*(?:\\\\")((?:\\\\\\\\.|[^"\\\\])*)(?:\\\\")', "g");
      let count = 0;
      let valueBytes = 0;
      for (const body of flightScripts) {
        for (const match of body.matchAll(pattern)) {
          count++;
          valueBytes += bytes(match[1]);
        }
      }
      if (count) quotedValueRows.push({ field, stringValues: count, encodedValueKB: +(valueBytes / 1024).toFixed(1) });
    }
    if (quotedValueRows.length) {
      console.log("Quoted Flight field values (approximate escaped bytes; excludes nested objects):");
      console.table(quotedValueRows.sort((a, b) => b.encodedValueKB - a.encodedValueKB));
    }
  }
  // Estimate escaped serialized spans of populated nested catalogue objects.
  // Flight uses a JavaScript string wrapper; scan that wrapper without eval,
  // accounting for quoted strings so braces inside text do not end an object.
  // These are raw script spans, not decoded JSON sizes or exclusive attribution.
  if (process.argv.includes("--nested-breakdown")) {
    const fields = ["job_details", "scheme_details", "examination_details",
      "admit_card_details", "result_details", "article_guide_details",
      "tool_details", "important_links"];
    const rows = [];
    for (const field of fields) {
      const keyPattern = new RegExp('\\\\?"' + field + '\\\\?"\\s*:\\s*', "g");
      let count = 0;
      let total = 0;
      let largest = 0;
      let incomplete = 0;
      for (const script of flightScripts) {
        for (const match of script.matchAll(keyPattern)) {
          let start = match.index + match[0].length;
          if (script[start] === "\\") start++;
          if (script[start] !== "{" && script[start] !== "[") continue;
          const stack = [script[start] === "{" ? "}" : "]"];
          let quoted = false;
          let escaped = false;
          let end = -1;
          for (let i = start + 1; i < script.length; i++) {
            const char = script[i];
            if (escaped) { escaped = false; continue; }
            if (char === "\\") { escaped = true; continue; }
            if (char === '"') { quoted = !quoted; continue; }
            if (quoted) continue;
            if (char === "{" || char === "[") stack.push(char === "{" ? "}" : "]");
            else if (char === "}" || char === "]") {
              if (stack.pop() !== char) break;
              if (!stack.length) { end = i + 1; break; }
            }
          }
          if (end < 0) { incomplete++; continue; }
          const size = bytes(script.slice(start, end));
          count++;
          total += size;
          largest = Math.max(largest, size);
        }
      }
      if (count || incomplete) rows.push({
        field, objects: count, encodedSpanKB: +(total / 1024).toFixed(1),
        largestKB: +(largest / 1024).toFixed(1), incomplete,
      });
    }
    console.log("Nested Flight spans (approximate; encoded script bytes, not additive):");
    console.table(rows.sort((a, b) => b.encodedSpanKB - a.encodedSpanKB));
    console.log("Incomplete spans may indicate Flight chunk boundaries or alternate escaping; do not treat them as zero-byte values.");
  }
  for (const [metric, maximum] of budgets) {
    const measured = metric === "html" ? htmlKB : flightKB;
    if (measured > maximum) {
      console.error(`Payload budget exceeded: ${metric} ${measured.toFixed(1)} KB > ${maximum} KB`);
      process.exitCode = 1;
    }
  }
}
if (references.length) process.exitCode = 1;
