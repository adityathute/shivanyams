import { test } from "node:test";
import assert from "node:assert/strict";
import { localizedPublicHref, splitPublicLocale, isLocalizablePublicPath } from "./public-locale.ts";

test("all three public languages use explicit prefixes", () => {
  for (const locale of ["en", "mr", "hi"]) {
    assert.equal(localizedPublicHref("/", locale), "/" + locale);
    assert.equal(localizedPublicHref("/jobs/example", locale), "/" + locale + "/jobs/example");
    assert.deepEqual(splitPublicLocale("/" + locale + "/jobs/example"), { locale, path: "/jobs/example" });
  }
});
test("switching languages replaces the prefix and preserves query and fragment", () => {
  assert.equal(localizedPublicHref("/mr/jobs/example?ref=share#fees", "hi"), "/hi/jobs/example?ref=share#fees");
  assert.equal(localizedPublicHref("/en/", "mr"), "/mr");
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
