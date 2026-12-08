/* File Location: shivanyams/src/lib/post-presentation.test.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2).
 * Repository Commit: efc9dd86f429151288cfad39ea863e18c592901c
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Regression tests for date and URL policies. UI/SDK/custom/CSS: 0.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { formatPublicPostDate, getPublicPostHref } from "./post-presentation";

test("preserves all public post category routes with explicit slugs", () => {
  for (const [type, route] of [["job","jobs"],["scheme","schemes"],["admit","admit-cards"],["result","results"],["guide","guides"],["video","videos"],["tool","tools"]]) {
    const item = { type, slug: "existing", title: "Title", id: "42" };
    assert.equal(getPublicPostHref(item, "updates"), `/${route}/existing`);
    assert.equal(getPublicPostHref(item, "saved"), `/${route}/existing`);
  }
});
test("retains exam aliases, slug fallback and unknown-type behavior", () => {
  for (const type of ["exam", "examination"]) {
    const item = { type, title: "Exam Notice", id: "42" };
    assert.equal(getPublicPostHref(item, "updates"), "/exams/exam-notice");
    assert.equal(getPublicPostHref(item, "saved"), "/examination/42");
  }
  const item = { type: "unknown", title: "Title", id: "42" };
  assert.equal(getPublicPostHref(item, "updates"), "#");
  assert.equal(getPublicPostHref(item, "saved"), "/");
});
test("retains short and long localized date output", () => {
  for (const [language, locale] of [["en","en-IN"],["mr","mr-IN"],["hi","hi-IN"]] as const) {
    for (const month of ["short","long"] as const) {
      const expected = new Date("2026-12-08T12:00:00").toLocaleDateString(locale, { day: "numeric", month, year: "numeric" });
      assert.equal(formatPublicPostDate("2026-12-08T23:59:00Z", language, month), expected);
    }
  }
});
test("preserves empty and invalid date fallbacks", () => {
  for (const value of ["", "invalid"]) {
    assert.equal(formatPublicPostDate(value, "en", "long"), "");
    assert.equal(formatPublicPostDate(value, "mr", "short", "नवीन"), "नवीन");
  }
});
