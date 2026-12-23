// Local anonymous browser smoke audit. Optional Playwright installation;
// no project dependency or lockfile changes required. No post mutations.
const origin = new URL(process.argv[2] || "http://localhost:3000");
if (origin.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname) ||
    origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash) {
  throw new Error("Use a bare local HTTP frontend origin.");
}
let chromium;
try { ({ chromium } = await import("playwright")); }
catch { throw new Error("Install the optional local runner: npm install --no-save --package-lock=false playwright; then npx playwright install chromium"); }
const categories = ["jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools"];
const browser = await chromium.launch({ headless: true });
const rows = [];
const errors = [];
const apiFailures = [];
const hydrationPattern = /hydrat|server rendered html|server html|react error #(418|423|425)/i;
function attach(page, profile) {
  page.on("pageerror", error => errors.push({ profile, path: new URL(page.url()).pathname, error: error.message }));
  page.on("console", message => {
    if (message.type() === "error" && hydrationPattern.test(message.text())) {
      errors.push({ profile, path: new URL(page.url()).pathname, error: message.text().slice(0, 500) });
    }
  });
  page.on("response", response => {
    const url = new URL(response.url());
    if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
        url.pathname.includes("/api/v1/portal/content") && response.status() >= 400) {
      apiFailures.push({ profile, path: url.pathname, status: response.status() });
    }
  });
}
async function links(page, category) {
  return page.locator("a[href]").evaluateAll((anchors, kind) => [...new Set(anchors.flatMap(anchor => {
    const url = new URL(anchor.href);
    const parts = url.pathname.split("/").filter(Boolean);
    return url.origin === location.origin && parts.length === 2 &&
      (kind ? parts[0] === kind : ["jobs","schemes","exams","admit-cards","results","guides","videos","tools"].includes(parts[0]))
      ? [url.pathname] : [];
  }))], category);
}
async function inspect(page, profile, path, mode, category) {
  let failure = "";
  try {
    if (mode === "direct") {
      const response = await page.goto(new URL(path, origin).href, { waitUntil: "domcontentloaded", timeout: 30000 });
      if (!response?.ok()) throw new Error("HTTP " + response?.status());
    }
    if (new URL(page.url()).origin !== origin.origin || new URL(page.url()).pathname !== path) throw new Error("Unexpected navigation");
    if (category || path === "/") {
      const selector = category ? 'a[href^="/' + category + '/"]' :
        categories.map(kind => 'a[href^="/' + kind + '/"]').join(",");
      await page.locator(selector).first().waitFor({ state: "attached", timeout: 20000 });
    }
    // Allow initial hydration effects and browser revalidation to begin.
    await page.waitForTimeout(1200);
    const found = await links(page, category);
    const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
    rows.push({ profile, mode, path, articleLinks: found.length, overflowPx: overflow, result: "PASS" });
    return found;
  } catch (error) {
    failure = String(error.message).split("\n")[0];
    rows.push({ profile, mode, path, articleLinks: 0, overflowPx: null, result: "FAIL", reason: failure });
    return [];
  }
}
try {
  for (const profile of [{ name: "desktop", width: 1440, height: 900 }, { name: "mobile", width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport: { width: profile.width, height: profile.height } });
    try {
      const page = await context.newPage();
      attach(page, profile.name);
      await inspect(page, profile.name, "/", "direct");
      for (const category of categories) await inspect(page, profile.name, "/" + category, "direct", category);
      // Exercise a real Next Link click from the homepage, then history back.
      await inspect(page, profile.name, "/", "direct");
      // A ticker anchor may have a layout box yet be clipped or aria-hidden.
      // Test a stable, visible article in the actual updates list instead.
      const candidates = page.locator('.update-list a.update-row[href^="/jobs/"]:visible:not([aria-hidden="true"])');
      let target;
      try {
        await candidates.first().waitFor({ state: "visible", timeout: 10000 });
        const href = await candidates.first().getAttribute("href");
        if (!href) throw new Error("Visible job row has no href");
        target = new URL(href, origin).pathname;
        const article = page.locator('.update-list a.update-row[href="' + href + '"]:visible').first();
        await article.click({ timeout: 10000 });
        await page.waitForURL(url => url.pathname === target, { timeout: 20000 });
        await inspect(page, profile.name, target, "click");
        await page.goBack({ waitUntil: "domcontentloaded", timeout: 30000 });
        await page.waitForURL(url => url.pathname === "/", { timeout: 20000 });
        await inspect(page, profile.name, "/", "back");
      } catch (error) {
        rows.push({ profile: profile.name, mode: "click/back", path: target || "/", result: "FAIL", reason: String(error.message).split("\n")[0] });
        console.error("Navigation diagnostic:", profile.name, error.message);
      }
      await inspect(page, profile.name, "/search", "direct");
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
console.table(rows);
if (errors.length) console.table(errors);
if (apiFailures.length) console.table(apiFailures);
const failed = rows.filter(row => row.result === "FAIL").length;
console.log("Route failures:", failed, "| browser errors:", errors.length, "| content API HTTP failures:", apiFailures.length);
console.log("Overflow is advisory. Smoke only: does not establish full hydration parity, search completeness, language switching, signed-in behavior, or production capacity.");
if (failed || errors.length || apiFailures.length) process.exitCode = 1;
