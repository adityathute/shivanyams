import { test } from "node:test";
import assert from "node:assert/strict";
import { localizedListingText } from "./localized-listing-seo.ts";
test("all nine public listings have distinct Marathi and Hindi metadata", () => {
  for (const key of ["home","jobs","schemes","exams","admit-cards","results","guides","videos","tools"]) {
    const mr = localizedListingText(key,"mr");
    const hi = localizedListingText(key,"hi");
    assert.ok(mr.title && mr.description && hi.title && hi.description);
    assert.notEqual(mr.title, hi.title);
  }
});
test("English and inactive requests retain existing metadata", () => {
  assert.equal(localizedListingText("home","en"),null);
  assert.equal(localizedListingText("jobs",null),null);
});
