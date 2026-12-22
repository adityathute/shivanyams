// Read-only AdSense pre-activation release gate. Never executes page JavaScript.
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const publisher = "pub-5281001529230934";
const account = "ca-" + publisher;
const certification = "f08c47fec0942fa0";
const canonical = "https://www.shivanyams.com";
const privacyLinks = [
  "https://policies.google.com/technologies/partner-sites",
  "https://myadcenter.google.com/",
  "https://support.google.com/adsense/answer/9012903",
  "https://optout.aboutads.info/",
];
const base = new URL(process.argv[2] || "http://localhost:3000");
const production = base.origin === canonical;
const local = base.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);
const guide = process.argv[3] || "/guides/aadhaar-email-id-update-free-2026";
if ((!production && !local) || base.pathname !== "/" || base.search || base.hash || base.username || base.password ||
    !/^\/guides\/[a-z0-9][a-z0-9-]*$/.test(guide) || process.argv.length > 4) {
  console.error("Usage: npm run verify:adsense -- [http://localhost:3000 | https://www.shivanyams.com] [/guides/slug]");
  process.exit(1);
}

let passed = 0, failed = 0;
async function check(label, action) {
  try {
    const detail = await action();
    passed++;
    console.log("PASS", label, detail || "");
  } catch (error) {
    failed++;
    console.error("FAIL", label, "-", error.message);
  }
}
function requireCheck(condition, message) {
  if (!condition) throw new Error(message);
}
const read = path => readFileSync(new URL(path, root), "utf8");
function adsTxtValid(text) {
  return text.replace(/^\uFEFF/, "").split(/\r?\n/).some(line => {
    const fields = line.split("#")[0].split(",").map(s => s.trim());
    return fields.length === 4 && fields[0].toLowerCase() === "google.com" &&
      fields[1] === publisher && fields[2].toUpperCase() === "DIRECT" &&
      fields[3].toLowerCase() === certification;
  });
}
// Remove comments and script/style bodies so serialized Next.js flight data is
// not mistaken for rendered links or script tags. Keep actual script start tags.
function markup(html) {
  return html.replace(/<!--[\s\S]*?-->/g, "")
    .replace(/(<script\b[^>]*>)[\s\S]*?<\/script\s*>/gi, "$1")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, "");
}
function tags(html, name) {
  return [...html.matchAll(new RegExp("<" + name + "\\b(?:\"[^\"]*\"|'[^']*'|[^'\">])*?>", "gi"))].map(m => m[0]);
}
function attr(tag, name) {
  const match = tag.match(new RegExp("\\s" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i"));
  return match ? (match[1] ?? match[2] ?? match[3]) : "";
}
function verifyNoAds(html) {
  const actual = markup(html);
  const scripts = tags(actual, "script").filter(tag =>
    /adsbygoogle\.js|fundingchoicesmessages/i.test(attr(tag, "src")));
  const slots = tags(actual, "ins").filter(tag =>
    attr(tag, "class").split(/\s+/).includes("adsbygoogle") || attr(tag, "data-ad-client"));
  requireCheck(scripts.length <= 1, "duplicate advertising scripts");
  requireCheck(scripts.length === 0 && slots.length === 0, "unexpected ad script or slot in initial HTML");
}
function verifyMeta(html) {
  const meta = tags(markup(html), "meta").filter(tag =>
    attr(tag, "name").toLowerCase() === "google-adsense-account");
  requireCheck(meta.length === 1, "expected exactly one AdSense ownership meta tag, found " + meta.length);
  requireCheck(attr(meta[0], "content") === account, "incorrect ownership account");
}
const productionOrigins = new Set([
  canonical, "https://shivanyams.com", "http://www.shivanyams.com", "http://shivanyams.com",
]);
async function get(start, path, language = "en") {
  let url = new URL(path, start);
  const visited = new Set();
  for (let i = 0; i <= 5; i++) {
    requireCheck((production ? productionOrigins.has(url.origin) : url.origin === base.origin) &&
      url.pathname === path && !url.search && !url.hash && !url.username && !url.password,
      "unexpected redirect destination");
    requireCheck(!visited.has(url.href), "redirect loop");
    visited.add(url.href);
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(20000),
      headers: { "User-Agent": "ShivanyaMS-Release-Verification/1.0",
        Cookie: "shivanya-language=" + language, "Accept-Language": language },
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      await response.body?.cancel();
      requireCheck(location, "redirect has no Location");
      url = new URL(location, url);
      continue;
    }
    requireCheck(response.status === 200, "HTTP " + response.status);
    requireCheck(url.origin === base.origin, "did not reach canonical origin");
    return { text: await response.text(), type: response.headers.get("content-type") || "", hops: i };
  }
  throw new Error("redirect limit exceeded");
}
async function htmlAt(path, lang) {
  const result = await get(base.origin, path, lang);
  requireCheck(/^text\/html\b/i.test(result.type), "expected text/html");
  requireCheck(/<html\b/i.test(result.text), "missing HTML document");
  return result.text;
}

console.log("=== AdSense pre-activation verification ===");
console.log("Mode:", production ? "production" : "local", "|", base.origin);
await check("Repository ads.txt publisher", () => requireCheck(adsTxtValid(read("public/ads.txt")), "incorrect seller entry"));
await check("Environment template defaults", () => {
  for (const path of [".env.local.example", ".env.production.example"]) {
    const text = read(path);
    for (const line of ["NEXT_PUBLIC_ADSENSE_ENABLED=false", "NEXT_PUBLIC_ADSENSE_CMP_READY=false", "NEXT_PUBLIC_ADSENSE_SLOT_ID="]) {
      requireCheck(text.split(/\r?\n/).includes(line), path + " missing " + line);
    }
  }
});
await check("Docker build defaults", () => {
  const docker = read("Dockerfile"), compose = read("compose.yml");
  for (const [key, value] of [["NEXT_PUBLIC_ADSENSE_ENABLED", "false"], ["NEXT_PUBLIC_ADSENSE_CMP_READY", "false"], ["NEXT_PUBLIC_ADSENSE_SLOT_ID", ""]]) {
    requireCheck(docker.split(/\r?\n/).includes("ARG " + key + "=" + value), "Dockerfile missing default " + key);
    requireCheck(compose.includes(key + ": " + "$" + "{" + key + ":-" + value + "}"), "Compose missing build argument " + key);
  }
});
await check("Advertising policy unit tests", () => {
  const test = spawnSync(process.execPath, ["--test", "src/lib/adsense-policy.test.mjs"], {
    cwd: fileURLToPath(root), stdio: "inherit", timeout: 30000,
  });
  if (test.error) throw test.error;
  requireCheck(test.status === 0, "unit test exit " + test.status);
});
for (const origin of production ? productionOrigins : [base.origin]) {
  await check("Ads.txt " + origin, async () => {
    const result = await get(origin, "/ads.txt");
    requireCheck(/^text\/plain\b/i.test(result.type), "expected text/plain, received " + result.type);
    requireCheck(adsTxtValid(result.text), "seller entry missing or incorrect");
    return "HTTP 200; redirects=" + result.hops;
  });
}
await check("Homepage ownership and initial HTML", async () => {
  const html = await htmlAt("/", "en");
  verifyMeta(html);
  verifyNoAds(html);
});
for (const [lang, title] of [["en", "Advertising and Third-Party Cookies"], ["mr", "जाहिराती आणि तृतीय-पक्ष कुकीज"], ["hi", "विज्ञापन और तृतीय-पक्ष कुकीज़"]]) {
  await check("Privacy disclosures and initial HTML (" + lang + ")", async () => {
    const html = await htmlAt("/privacy", lang);
    const visible = markup(html);
    const headings = [...visible.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi)].map(m => m[1].replace(/<[^>]*>/g, "").trim());
    requireCheck(headings.includes(title), "translated advertising heading not rendered");
    const links = tags(visible, "a").map(tag => attr(tag, "href"));
    for (const link of privacyLinks) requireCheck(links.includes(link), "missing rendered link " + link);
    requireCheck(visible.includes("Google AdSense") && visible.includes("IP"), "missing advertising disclosure");
    verifyNoAds(html);
  });
}
await check("Representative article initial HTML " + guide, async () => {
  const html = await htmlAt(guide, "en");
  requireCheck(tags(markup(html), "article").some(tag => attr(tag, "class").split(/\s+/).includes("portal-post-card")),
    "loaded public article not found");
  verifyNoAds(html);
});
for (const path of ["/tags", "/tags/audit-noindex-probe", "/search"]) {
  await check("Discovery route robots and initial HTML " + path, async () => {
    const html = await htmlAt(path, "en");
    const meta = tags(markup(html), "meta");
    for (const name of ["robots", "googlebot"]) {
      const directives = meta.filter(tag => attr(tag, "name").toLowerCase() === name)
        .map(tag => attr(tag, "content").toLowerCase().split(/[\s,]+/));
      requireCheck(directives.length > 0 && directives.every(tokens =>
        tokens.includes("noindex") && tokens.includes("follow") && !tokens.includes("index") && !tokens.includes("nofollow")),
        name + " must explicitly permit following links but forbid indexing");
    }
    verifyNoAds(html);
  });
}
console.log("\n=== Summary ===");
console.log("PASS:", passed, "| FAIL:", failed);
console.log("HTTP/source checks only. Browser network, real CMP, actual build flags and AdSense approval are not verified.");
if (failed) process.exitCode = 1;
