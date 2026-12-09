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

const url = process.argv[2];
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
  console.table({
    "Decoded HTML KB": +(bytes(html) / 1024).toFixed(1),
    "Inline Next Flight script KB": +(flightBytes / 1024).toFixed(1),
    "Other HTML KB (includes markup)": +((bytes(html) - flightBytes) / 1024).toFixed(1),
    "Inline Flight scripts": flightScripts.length,
    "HTTP status": response.status,
  });
  console.log("Note: Flight bytes are embedded in HTML; do not add them to total HTML. Fetch transparently decompresses responses.");
}
if (references.length) process.exitCode = 1;
