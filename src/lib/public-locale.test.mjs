import { test } from "node:test";
import assert from "node:assert/strict";
import { localizedPublicHref, splitPublicLocale, isLocalizablePublicPath, publicRouteLocale } from "./public-locale.ts";

test("English keeps existing URLs; Marathi and Hindi use prefixes", () => {
  for (const locale of ["en", "mr", "hi"]) {
    assert.equal(localizedPublicHref("/", locale), locale === "en" ? "/" : "/" + locale);
    assert.equal(localizedPublicHref("/jobs/example", locale), locale === "en" ? "/jobs/example" : "/" + locale + "/jobs/example");
    assert.deepEqual(splitPublicLocale("/" + locale + "/jobs/example"), { locale, path: "/jobs/example" });
  }
});
test("switching languages replaces the prefix and preserves query and fragment", () => {
  assert.equal(localizedPublicHref("/mr/jobs/example?ref=share#fees", "hi"), "/hi/jobs/example?ref=share#fees");
  assert.equal(localizedPublicHref("/en/", "mr"), "/mr");
  assert.equal(localizedPublicHref("/mr/jobs/example?ref=share#fees", "en"), "/jobs/example?ref=share#fees");
  assert.equal(localizedPublicHref("/en/jobs/example", "en"), "/jobs/example");
});
test("private routes, assets, feeds and external URLs remain untouched", () => {
  for (const path of ["/admin", "/staff/editor", "/api/v1/jobs", "/ledger", "/saved", "/unsubscribe", "/rss.xml", "/jobs/rss.xml", "/sitemap.xml", "/images/logo.webp", "/video-thumbnails/test", "https://example.org/jobs", "//example.org", "/jobs/../admin", "/mr/admin", "/jobs/%2e%2e", "/fr/jobs"]) {
    assert.equal(localizedPublicHref(path, "hi"), path);
  }
  assert.equal(splitPublicLocale("/mr/admin"), null);
});
test("only known public route shapes are accepted", () => {
  assert.equal(isLocalizablePublicPath("/jobs/related/department/example"), true);
  assert.equal(isLocalizablePublicPath("/jobs/example/unknown"), false);
  assert.equal(isLocalizablePublicPath("/tags/example"), true);
  assert.equal(isLocalizablePublicPath("/about/example"), false);
});

test("public request language is independent of preferences", () => {
  assert.equal(publicRouteLocale("/"), "en");
  assert.equal(publicRouteLocale("/jobs/example"), "en");
  assert.equal(publicRouteLocale("/mr/jobs/example"), "mr");
  assert.equal(publicRouteLocale("/hi"), "hi");
  assert.equal(publicRouteLocale("/admin"), null);
  assert.equal(publicRouteLocale("/staff/editor"), null);
  assert.equal(publicRouteLocale("/mr/admin"), null);
  assert.equal(publicRouteLocale("/jobs/rss.xml"), null);
});

test("inactive navigation preserves links exactly", async () => {
  const { publicNavigationHref } = await import("./public-locale.ts");
  assert.equal(publicNavigationHref("/jobs/example?x=1#fees", "mr", false), "/jobs/example?x=1#fees");
  assert.equal(publicNavigationHref("/jobs/example?x=1#fees", "mr", true), "/mr/jobs/example?x=1#fees");
  assert.equal(publicNavigationHref("/staff/editor", "hi", true), "/staff/editor");
});
test("localized preview sharing preserves the stable English permalink", async () => {
  const { publicShareHref } = await import("./public-locale.ts");
  const url = "https://www.shivanyams.com/mr/jobs/example?ref=share#fees";
  assert.equal(publicShareHref(url,false), "https://www.shivanyams.com/jobs/example?ref=share#fees");
  assert.equal(publicShareHref(url,true),url);
  assert.equal(publicShareHref("https://www.shivanyams.com/jobs/example",false),"https://www.shivanyams.com/jobs/example");
});
